import fs from "node:fs";
import path from "node:path";
import type { Content, Part } from "@google/genai";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  executeGeminiRequest,
  getGeminiClient,
  getGeminiConfig,
  parseGeminiApiError,
} from "@/lib/gemini";
import {
  enforceApiRateLimit,
  enforceRequestBodyLimit,
} from "@/lib/rate-limit";
import { buildMaxSystemInstruction } from "@/lib/max-prompts";
import {
  MAX_GEMINI_FUNCTION_DECLARATIONS,
  SERVER_EXECUTED_TOOLS,
  validateToolCall,
} from "@/lib/max-tools";
import type { ChatStreamEvent, MaxToolName } from "@/types/chat";

const GEMINI_TIMEOUT_MS = 45_000;

const chatRequestSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(4000),
      })
    )
    .min(1)
    .max(24),
  mode: z.enum(["general", "intelligence"]),
  contextHeader: z.object({
    currentPage: z.string().max(100),
    currentPageTitle: z.string().max(100),
    hasActiveDataset: z.boolean(),
    hasActiveAnalysis: z.boolean(),
    datasetName: z.string().max(200).nullable(),
    sessionCount: z.number().int().min(0).max(100_000),
    isDemonstrationData: z.boolean(),
    mlModelVersion: z.string().max(80).nullable(),
    analysisId: z.string().max(120).nullable(),
    historyCount: z.number().int().min(0).max(500),
  }),
  toolRounds: z
    .array(
      z.object({
        modelParts: z.array(z.record(z.string(), z.unknown())).max(12),
        functionResponses: z
          .array(
            z.object({
              id: z.string().optional(),
              name: z.string(),
              response: z.record(z.string(), z.unknown()),
            })
          )
          .max(12),
      })
    )
    .max(4)
    .optional(),
});

function readServerModelPerformance(): Record<string, unknown> {
  const modelsDir = path.join(process.cwd(), "models");
  const metricsPath = path.join(modelsDir, "model_metrics.json");
  const importancePath = path.join(modelsDir, "feature_importance.json");
  const schemaPath = path.join(modelsDir, "feature_schema.json");

  if (!fs.existsSync(metricsPath)) {
    return {
      available: false,
      message:
        "Model evaluation file models/model_metrics.json is missing. Run ml/evaluate_model.py locally.",
    };
  }

  try {
    const metricsRaw = JSON.parse(
      fs.readFileSync(metricsPath, "utf-8")
    ) as Record<string, unknown>;
    const importanceRaw = fs.existsSync(importancePath)
      ? (JSON.parse(fs.readFileSync(importancePath, "utf-8")) as {
          features?: unknown[];
        })
      : null;
    const schemaRaw = fs.existsSync(schemaPath)
      ? (JSON.parse(
          fs.readFileSync(schemaPath, "utf-8")
        ) as Record<string, unknown>)
      : null;

    // Exclude dense curve arrays so tool output remains compact and token-efficient
    const {
      rocCurve: _roc,
      precisionRecallCurve: _pr,
      ...summaryEvaluation
    } = metricsRaw;
    void _roc;
    void _pr;

    return {
      available: true,
      evaluation: summaryEvaluation,
      featureImportance: importanceRaw?.features ?? [],
      schema: schemaRaw,
    };
  } catch {
    return {
      available: false,
      message: "Failed to parse persisted model evaluation JSON files.",
    };
  }
}

function buildGeminiContents(
  parsed: z.infer<typeof chatRequestSchema>
): Content[] {
  const contents: Content[] = parsed.messages.map((msg) => ({
    role: msg.role === "assistant" ? "model" : "user",
    parts: [{ text: msg.content }],
  }));

  for (const round of parsed.toolRounds ?? []) {
    contents.push({
      role: "model",
      parts: round.modelParts as Part[],
    });
    contents.push({
      role: "user",
      parts: round.functionResponses.map((fr) => ({
        functionResponse: {
          id: fr.id,
          name: fr.name,
          response: fr.response,
        },
      })),
    });
  }

  return contents;
}

function encodeEvent(event: ChatStreamEvent): Uint8Array {
  return new TextEncoder().encode(`${JSON.stringify(event)}\n`);
}

export async function POST(request: Request) {
  const rateLimitResponse = enforceApiRateLimit(request, "chat");
  if (rateLimitResponse) return rateLimitResponse;

  const config = getGeminiConfig();
  if (!config.isConfigured) {
    return NextResponse.json(
      {
        error:
          "Gemini AI is not configured on the server. Set GEMINI_API_KEY and GEMINI_MODEL in .env.local and restart the server.",
        code: "CONFIG_ERROR",
      },
      { status: 503 }
    );
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json(
      { error: "Unable to read request body." },
      { status: 400 }
    );
  }

  const sizeLimitResponse = enforceRequestBodyLimit(rawBody, 256 * 1024);
  if (sizeLimitResponse) return sizeLimitResponse;

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = chatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Invalid chat request payload.",
      },
      { status: 400 }
    );
  }

  try {
    getGeminiClient();
  } catch (error) {
    const parsedErr = parseGeminiApiError(
      error,
      config.model,
      "models.generateContentStream"
    );
    return NextResponse.json(
      {
        error: parsedErr.message,
        ...(parsedErr.code ? { code: parsedErr.code } : {}),
        details: parsedErr.details,
      },
      { status: parsedErr.status }
    );
  }
  const systemInstruction = buildMaxSystemInstruction(
    parsed.data.mode,
    parsed.data.contextHeader
  );

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const timeoutController = new AbortController();
      const timer = setTimeout(
        () => timeoutController.abort(),
        GEMINI_TIMEOUT_MS
      );

      const onClientAbort = () => timeoutController.abort();
      request.signal.addEventListener("abort", onClientAbort, { once: true });

      try {
        const contents = buildGeminiContents(parsed.data);

        // Allow up to 2 server-only tool loops (e.g. getModelPerformance) per HTTP hop
        for (let serverHop = 0; serverHop < 2; serverHop += 1) {
          const responseStream = await executeGeminiRequest(
            ({ client, config: activeConfig, signal: reqSignal }) =>
              client.models.generateContentStream({
                model: activeConfig.model,
                contents,
                config: {
                  systemInstruction,
                  temperature: 0.35,
                  tools: [
                    { functionDeclarations: MAX_GEMINI_FUNCTION_DECLARATIONS },
                  ],
                  abortSignal: reqSignal,
                },
              }),
            {
              timeoutMs: GEMINI_TIMEOUT_MS,
              maxRetries: 3,
              signal: timeoutController.signal,
              apiMethod: "models.generateContentStream",
            }
          );

          const collectedParts: Part[] = [];
          const collectedCalls: Array<{
            id?: string;
            name: string;
            args?: Record<string, unknown>;
          }> = [];

          for await (const chunk of responseStream) {
            if (timeoutController.signal.aborted) {
              break;
            }

            const candidateParts = chunk.candidates?.[0]?.content?.parts;
            if (candidateParts?.length) {
              for (const part of candidateParts) {
                if (part.functionCall) {
                  collectedParts.push(part);
                }
              }
            }

            if (chunk.functionCalls?.length) {
              for (const fc of chunk.functionCalls) {
                if (fc.name) {
                  collectedCalls.push({
                    id: fc.id,
                    name: fc.name,
                    args: fc.args,
                  });
                }
              }
            }

            if (chunk.text) {
              controller.enqueue(
                encodeEvent({ type: "delta", text: chunk.text })
              );
            }
          }

          if (collectedCalls.length === 0) {
            controller.enqueue(encodeEvent({ type: "done" }));
            return;
          }

          // Validate every function call against the allowlist & Zod schemas
          const validatedCalls: Array<{
            id?: string;
            name: MaxToolName;
            args: Record<string, unknown>;
          }> = [];

          for (const rawCall of collectedCalls) {
            const check = validateToolCall(rawCall.name, rawCall.args);
            if (!check.ok) {
              controller.enqueue(
                encodeEvent({
                  type: "error",
                  message: check.error,
                  code: "TOOL_VALIDATION_ERROR",
                })
              );
              return;
            }
            validatedCalls.push({
              id: rawCall.id,
              name: check.name,
              args: check.args,
            });
          }

          const modelPartsToKeep =
            collectedParts.length > 0
              ? (collectedParts as Array<Record<string, unknown>>)
              : validatedCalls.map((c) => ({
                  functionCall: {
                    id: c.id,
                    name: c.name,
                    args: c.args,
                  },
                }));

          // Check if all requested tools can run directly on the server
          const allServerTools = validatedCalls.every((c) =>
            SERVER_EXECUTED_TOOLS.has(c.name)
          );

          if (allServerTools) {
            contents.push({
              role: "model",
              parts: modelPartsToKeep as Part[],
            });

            const responseParts: Part[] = validatedCalls.map((call) => {
              controller.enqueue(
                encodeEvent({
                  type: "tool_status",
                  name: call.name,
                  summary: "Loaded server ML evaluation metrics",
                })
              );
              return {
                functionResponse: {
                  id: call.id,
                  name: call.name,
                  response: readServerModelPerformance(),
                },
              };
            });

            contents.push({
              role: "user",
              parts: responseParts,
            });
            continue;
          }

          // Otherwise delegate client-context tools (and mix in any server tool result)
          const serverPreResolved = new Map<string, Record<string, unknown>>();
          for (const call of validatedCalls) {
            if (SERVER_EXECUTED_TOOLS.has(call.name)) {
              serverPreResolved.set(
                call.id ?? call.name,
                readServerModelPerformance()
              );
            }
          }

          controller.enqueue(
            encodeEvent({
              type: "tool_calls",
              calls: validatedCalls.map((c) => ({
                id: c.id,
                name: c.name,
                args:
                  c.name === "getModelPerformance"
                    ? {
                        ...c.args,
                        __serverResult: serverPreResolved.get(
                          c.id ?? c.name
                        ),
                      }
                    : c.args,
              })),
              modelParts: modelPartsToKeep,
            })
          );
          return;
        }

        controller.enqueue(encodeEvent({ type: "done" }));
      } catch (error) {
        if (!request.signal.aborted) {
          const parsedErr = parseGeminiApiError(
            error,
            config.model,
            "models.generateContentStream"
          );
          controller.enqueue(
            encodeEvent({
              type: "error",
              message: parsedErr.message,
              code: parsedErr.code,
            })
          );
        }
      } finally {
        clearTimeout(timer);
        request.signal.removeEventListener("abort", onClientAbort);
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
    },
  });
}
