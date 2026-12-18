import {
  executeClientContextTool,
  type LocalWorkspaceContext,
} from "@/lib/context-builder";
import { validateToolCall } from "@/lib/max-tools";
import type {
  ChatRequestBody,
  ChatStreamEvent,
  ChatToolTrace,
  ChatTurnPayload,
  ContextHeader,
  MaxMode,
  ToolFunctionResponsePayload,
} from "@/types/chat";

export interface SendMaxMessageParams {
  messages: ChatTurnPayload[];
  mode: MaxMode;
  contextHeader: ContextHeader;
  workspaceContext: LocalWorkspaceContext;
  signal?: AbortSignal;
  onDelta: (chunkText: string) => void;
  onToolTrace?: (trace: ChatToolTrace) => void;
}

const MAX_TOOL_ROUNDS = 3;

function summarizeToolResult(
  name: string,
  result: Record<string, unknown>
): string {
  if (result.available === false || result.found === false) {
    return typeof result.message === "string"
      ? result.message
      : "No matching data available.";
  }
  switch (name) {
    case "getAnalysisSummary":
      return `Loaded summary (${String(result.totalSessions ?? 0)} sessions)`;
    case "getCustomerDetails":
    case "getCustomerRisk":
      return `Retrieved ${String(result.matchCount ?? 1)} matching record(s)`;
    case "getHighRiskCustomers":
      return `Retrieved ${String(result.returnedCount ?? 0)} high-risk session(s)`;
    case "getFrictionAnalytics":
      return "Retrieved friction analytics breakdown";
    case "getRecoveryRecommendations":
      return `Retrieved ${String(result.returnedCount ?? 0)} recovery candidate(s)`;
    case "getModelPerformance":
      return "Loaded Random Forest ONNX evaluation metrics";
    case "getFinancialRisk":
      return "Calculated probability-weighted cart exposure";
    case "compareAnalyses":
      return "Compared IndexedDB historical snapshots";
    default:
      return "Retrieved application context";
  }
}

export async function sendMaxChatMessage({
  messages,
  mode,
  contextHeader,
  workspaceContext,
  signal,
  onDelta,
  onToolTrace,
}: SendMaxMessageParams): Promise<{ fullText: string; traces: ChatToolTrace[] }> {
  const toolRounds: NonNullable<ChatRequestBody["toolRounds"]> = [];
  const traces: ChatToolTrace[] = [];
  let fullText = "";

  for (let round = 0; round <= MAX_TOOL_ROUNDS; round += 1) {
    const body: ChatRequestBody = {
      messages,
      mode,
      contextHeader,
      ...(toolRounds.length > 0 ? { toolRounds } : {}),
    };

    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });

    if (!response.ok) {
      let errorText = `Chat request failed (${response.status}).`;
      try {
        const errJson = (await response.json()) as { error?: string };
        if (errJson.error) errorText = errJson.error;
      } catch {
        // Keep fallback error text
      }
      throw new Error(errorText);
    }

    if (!response.body) {
      throw new Error("Streaming response body is unavailable.");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let pendingToolCalls:
      | {
          calls: Array<{
            id?: string;
            name: string;
            args: Record<string, unknown>;
          }>;
          modelParts: Array<Record<string, unknown>>;
        }
      | null = null;
    let streamDone = false;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;

        let event: ChatStreamEvent;
        try {
          event = JSON.parse(trimmed) as ChatStreamEvent;
        } catch {
          continue;
        }

        if (event.type === "delta") {
          fullText += event.text;
          onDelta(event.text);
        } else if (event.type === "tool_status") {
          const trace: ChatToolTrace = {
            name: event.name,
            status: "completed",
            summary: event.summary,
          };
          traces.push(trace);
          onToolTrace?.(trace);
        } else if (event.type === "tool_calls") {
          pendingToolCalls = {
            calls: event.calls,
            modelParts: event.modelParts,
          };
        } else if (event.type === "error") {
          throw new Error(event.message);
        } else if (event.type === "done") {
          streamDone = true;
        }
      }
    }

    if (pendingToolCalls) {
      const functionResponses: ToolFunctionResponsePayload[] = [];

      for (const call of pendingToolCalls.calls) {
        const preResolved = call.args?.__serverResult as
          | Record<string, unknown>
          | undefined;

        if (preResolved) {
          const trace: ChatToolTrace = {
            name: call.name as ChatToolTrace["name"],
            status: "completed",
            summary: summarizeToolResult(call.name, preResolved),
          };
          traces.push(trace);
          onToolTrace?.(trace);
          functionResponses.push({
            id: call.id,
            name: call.name as ChatToolTrace["name"],
            response: preResolved,
          });
          continue;
        }

        const validation = validateToolCall(call.name, call.args);
        if (!validation.ok) {
          const errResult = { available: false, message: validation.error };
          const trace: ChatToolTrace = {
            name: call.name as ChatToolTrace["name"],
            status: "error",
            summary: validation.error,
          };
          traces.push(trace);
          onToolTrace?.(trace);
          functionResponses.push({
            id: call.id,
            name: call.name as ChatToolTrace["name"],
            response: errResult,
          });
          continue;
        }

        const result = await executeClientContextTool(
          validation.name,
          validation.args,
          workspaceContext
        );
        const trace: ChatToolTrace = {
          name: validation.name,
          status: "completed",
          summary: summarizeToolResult(validation.name, result),
        };
        traces.push(trace);
        onToolTrace?.(trace);
        functionResponses.push({
          id: call.id,
          name: validation.name,
          response: result,
        });
      }

      toolRounds.push({
        modelParts: pendingToolCalls.modelParts,
        functionResponses,
      });
      continue;
    }

    if (streamDone || fullText.length > 0) {
      return { fullText, traces };
    }
  }

  return { fullText, traces };
}
