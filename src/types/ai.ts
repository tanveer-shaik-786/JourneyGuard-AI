import type { FrictionPoint, RiskDistribution, RiskLevel } from "@/types/analysis";
import type {
  DataSufficiency,
  DetectedFrictionPoint,
  FrictionCategory,
} from "@/types/friction";

export { FRICTION_CATEGORIES, type FrictionCategory } from "@/types/friction";

export type RiskClassification = RiskLevel | "Insufficient Data";

export interface SanitizedSessionInput {
  session_id: string;
  session_duration: number | null;
  products_viewed: number | null;
  search_count: number | null;
  cart_value: number | null;
  cart_items: number | null;
  payment_failures: number | null;
  delivery_charge: number | null;
  checkout_attempts: number | null;
  product_comparisons: number | null;
  delivery_page_views: number | null;
  checkout_duration: number | null;
  customer_feedback: string | null;
}

export interface AISessionAnalysis {
  sessionId: string;
  riskScore: number;
  riskClassification: RiskClassification;
  primaryFriction: FrictionCategory;
  frictionPoints: FrictionCategory[];
  frictionDetails: DetectedFrictionPoint[];
  evidence: string[];
  rootCause: string;
  explanation: string;
  dataSufficiency: DataSufficiency;
  recoverySuggestions: string[];
  recoveryPriority: RiskLevel;
}

export interface BatchReconciliation {
  expectedCount: number;
  receivedCount: number;
  matchedCount: number;
  missingSessions: string[];
  duplicateSessions: string[];
  unexpectedSessions: string[];
}

export interface AnalyzeBatchResponse {
  results: AISessionAnalysis[];
  reconciliation: BatchReconciliation;
  model: string;
}

export interface AggregatedStatistics {
  totalCustomers: number;
  averageRisk: number;
  highRiskCustomers: number;
  recoveryCandidates: number;
  riskDistribution: RiskDistribution[];
  frictionPoints: FrictionPoint[];
  isIncomplete: boolean;
  processedRecords: number;
  expectedRecords: number;
  isDemonstrationData: boolean;
}

export interface AISummaryResponse {
  summary: string;
  keyFindings: string[];
  rootCauses: string[];
  recommendations: string[];
  businessImprovements: string[];
  shortTermActions?: string[];
  longTermImprovements?: string[];
  operationalRecommendations?: string[];
}

export type AnalysisStatus =
  | "idle"
  | "analyzing"
  | "summarizing"
  | "completed"
  | "incomplete"
  | "cancelled"
  | "error";

export interface AnalysisProgressState {
  totalRecords: number;
  processedRecords: number;
  completedBatches: number;
  totalBatches: number;
  failedBatches: number;
  currentBatch: number;
  percentage: number;
  missingSessions: string[];
  duplicateSessions: string[];
  unexpectedSessions: string[];
}

export interface HealthStatus {
  status: "ok" | "degraded";
  serverOnline: boolean;
  apiKeyConfigured: boolean;
  modelConfigured: boolean;
  geminiVerified: boolean;
  geminiConfigured: boolean;
  geminiCached?: boolean;
  mlModelAvailable: boolean;
  mlProvisioningConfigured?: boolean;
  mlModelVersion?: string;
  model: string;
  batchSize: number;
  message: string;
  geminiError?: string;
  lastCheckedAt: string;
}
