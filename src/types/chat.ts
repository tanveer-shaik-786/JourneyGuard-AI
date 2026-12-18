import { z } from "zod";

export type MaxMode = "general" | "intelligence";

export type ChatRole = "user" | "assistant";

export interface ApprovedRouteLink {
  label: string;
  href:
    | "/"
    | "/upload"
    | "/journeys"
    | "/friction"
    | "/insights"
    | "/recovery"
    | "/model"
    | "/history"
    | "/reports";
}

export const APPROVED_APP_ROUTES: ApprovedRouteLink[] = [
  { label: "Overview Dashboard", href: "/" },
  { label: "Upload & Analyze", href: "/upload" },
  { label: "Customer Journeys", href: "/journeys" },
  { label: "Friction Analytics", href: "/friction" },
  { label: "AI Insights", href: "/insights" },
  { label: "Recovery Center", href: "/recovery" },
  { label: "ML Model Performance", href: "/model" },
  { label: "Analysis History", href: "/history" },
  { label: "Reports", href: "/reports" },
];

export const maxChartSpecSchema = z.object({
  type: z.enum(["bar", "line"]),
  title: z.string().min(1).max(120),
  subtitle: z.string().max(200).optional(),
  unit: z.enum(["count", "percent", "score", "currency"]).optional(),
  series: z
    .array(
      z.object({
        key: z.enum(["value", "secondaryValue"]),
        name: z.string().min(1).max(60),
        color: z.string().max(30).optional(),
      })
    )
    .min(1)
    .max(2),
  data: z
    .array(
      z.object({
        label: z.string().min(1).max(60),
        value: z.number().finite(),
        secondaryValue: z.number().finite().optional(),
      })
    )
    .min(1)
    .max(20),
});

export type MaxChartSpec = z.infer<typeof maxChartSpecSchema>;

export interface ChatToolTrace {
  name: MaxToolName;
  status: "completed" | "error";
  summary: string;
}

export interface ChatMessageItem {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: string;
  mode: MaxMode;
  toolTraces?: ChatToolTrace[];
  isStreaming?: boolean;
  isError?: boolean;
}

export interface ChatConversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  mode: MaxMode;
  datasetContextId: string | null;
  datasetName: string | null;
  messages: ChatMessageItem[];
}

export type MaxToolName =
  | "getAnalysisSummary"
  | "getCustomerDetails"
  | "getCustomerRisk"
  | "getHighRiskCustomers"
  | "getFrictionAnalytics"
  | "getRecoveryRecommendations"
  | "getModelPerformance"
  | "getFinancialRisk"
  | "compareAnalyses";

export interface ContextHeader {
  currentPage: string;
  currentPageTitle: string;
  hasActiveDataset: boolean;
  hasActiveAnalysis: boolean;
  datasetName: string | null;
  sessionCount: number;
  isDemonstrationData: boolean;
  mlModelVersion: string | null;
  analysisId: string | null;
  historyCount: number;
}

export interface PendingToolCall {
  id?: string;
  name: MaxToolName;
  args: Record<string, unknown>;
}

export interface ToolFunctionResponsePayload {
  id?: string;
  name: MaxToolName;
  response: Record<string, unknown>;
}

export interface ChatTurnPayload {
  role: ChatRole;
  content: string;
}

export interface ChatRequestBody {
  messages: ChatTurnPayload[];
  mode: MaxMode;
  contextHeader: ContextHeader;
  toolRounds?: Array<{
    modelParts: Array<Record<string, unknown>>;
    functionResponses: ToolFunctionResponsePayload[];
  }>;
}

export type ChatStreamEvent =
  | { type: "delta"; text: string }
  | { type: "tool_status"; name: MaxToolName; summary: string }
  | {
      type: "tool_calls";
      calls: PendingToolCall[];
      modelParts: Array<Record<string, unknown>>;
    }
  | { type: "done" }
  | { type: "error"; message: string; code?: string };
