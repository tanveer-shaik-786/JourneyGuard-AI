import { Type, type FunctionDeclaration } from "@google/genai";
import { z } from "zod";
import type { MaxToolName } from "@/types/chat";

export const MAX_TOOL_NAMES: readonly MaxToolName[] = [
  "getAnalysisSummary",
  "getCustomerDetails",
  "getCustomerRisk",
  "getHighRiskCustomers",
  "getFrictionAnalytics",
  "getRecoveryRecommendations",
  "getModelPerformance",
  "getFinancialRisk",
  "compareAnalyses",
] as const;

export const SERVER_EXECUTED_TOOLS = new Set<MaxToolName>([
  "getModelPerformance",
]);

export const MAX_TOOL_ARG_SCHEMAS: Record<MaxToolName, z.ZodTypeAny> = {
  getAnalysisSummary: z.object({}).strict(),
  getCustomerDetails: z.object({
    identifier: z.string().trim().min(1).max(64),
  }),
  getCustomerRisk: z.object({
    identifier: z.string().trim().min(1).max(64),
  }),
  getHighRiskCustomers: z.object({
    limit: z.number().int().min(1).max(25).optional(),
    classification: z.enum(["High", "Critical", "All"]).optional(),
  }),
  getFrictionAnalytics: z.object({
    category: z.string().trim().max(64).optional(),
  }),
  getRecoveryRecommendations: z.object({
    limit: z.number().int().min(1).max(25).optional(),
    priority: z.enum(["Urgent", "High", "Medium", "Low"]).optional(),
  }),
  getModelPerformance: z.object({}).strict(),
  getFinancialRisk: z.object({}).strict(),
  compareAnalyses: z.object({
    previousId: z.string().trim().max(80).optional(),
    currentId: z.string().trim().max(80).optional(),
  }),
};

export function validateToolCall(
  name: string,
  rawArgs: unknown
):
  | { ok: true; name: MaxToolName; args: Record<string, unknown> }
  | { ok: false; error: string } {
  if (!MAX_TOOL_NAMES.includes(name as MaxToolName)) {
    return { ok: false, error: `Unknown or unauthorized tool "${name}".` };
  }

  const toolName = name as MaxToolName;
  const schema = MAX_TOOL_ARG_SCHEMAS[toolName];
  const parsed = schema.safeParse(rawArgs ?? {});
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        `Invalid arguments for tool "${toolName}".`,
    };
  }

  return {
    ok: true,
    name: toolName,
    args: (parsed.data as Record<string, unknown>) ?? {},
  };
}

export const MAX_GEMINI_FUNCTION_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: "getAnalysisSummary",
    description:
      "Retrieve aggregate KPIs, risk distribution, AI executive summary, key findings, and limitations for the active analysis.",
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: "getCustomerDetails",
    description:
      "Retrieve detailed behavioral telemetry, friction points, evidence, and recovery recommendation for a single customer_id or session_id.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        identifier: {
          type: Type.STRING,
          description: "Session ID (e.g. S00012) or Customer ID (e.g. CUS-1024).",
        },
      },
      required: ["identifier"],
    },
  },
  {
    name: "getCustomerRisk",
    description:
      "Retrieve ML abandonment probability, risk score, risk classification, data sufficiency, and behavioral risk evidence for a specific session or customer.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        identifier: {
          type: Type.STRING,
          description: "Session ID or Customer ID.",
        },
      },
      required: ["identifier"],
    },
  },
  {
    name: "getHighRiskCustomers",
    description:
      "Retrieve top High or Critical risk sessions from the active analysis, sorted by risk score and cart value.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        limit: {
          type: Type.INTEGER,
          description: "Maximum sessions to return (1 to 25, default 10).",
        },
        classification: {
          type: Type.STRING,
          enum: ["High", "Critical", "All"],
          description: "Filter to High, Critical, or All high-risk bands.",
        },
      },
    },
  },
  {
    name: "getFrictionAnalytics",
    description:
      "Retrieve friction category counts, percentages, average risk scores, high-risk counts, and suggested improvements.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        category: {
          type: Type.STRING,
          description: "Optional friction category filter (e.g. PAYMENT_FAILURE).",
        },
      },
    },
  },
  {
    name: "getRecoveryRecommendations",
    description:
      "Retrieve prioritized recovery candidates, priority scores, recommended actions, rationales, and current workflow review statuses.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        limit: {
          type: Type.INTEGER,
          description: "Maximum candidates to return (1 to 25, default 10).",
        },
        priority: {
          type: Type.STRING,
          enum: ["Urgent", "High", "Medium", "Low"],
          description: "Optional recovery priority tier filter.",
        },
      },
    },
  },
  {
    name: "getModelPerformance",
    description:
      "Retrieve Random Forest ONNX model metrics (accuracy, precision, recall, F1, ROC-AUC, baseline), confusion matrix, feature importance, hyperparameters, and synthetic dataset notice.",
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: "getFinancialRisk",
    description:
      "Retrieve estimated cart value exposure metrics including total cart value, high-risk cart value, probability-weighted exposure, recovery candidate cart value, and ML prediction coverage.",
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: "compareAnalyses",
    description:
      "Compare two saved analysis snapshots from browser-local IndexedDB history, normalizing rates across dataset sizes and reporting compatibility warnings.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        previousId: {
          type: Type.STRING,
          description: "Optional IndexedDB snapshot ID for the previous dataset.",
        },
        currentId: {
          type: Type.STRING,
          description: "Optional IndexedDB snapshot ID for the current dataset.",
        },
      },
    },
  },
];
