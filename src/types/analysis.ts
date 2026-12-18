import type {
  DataSufficiency,
  DetectedFrictionPoint,
  FrictionBreakdownItem,
  FrictionCategory,
} from "@/types/friction";

export type RiskLevel =
  | "Low"
  | "Medium"
  | "High"
  | "Critical";

export type RiskClassification = RiskLevel | "Insufficient Data";

export type NavigationTab =
  | "Overview"
  | "Risk Analysis"
  | "Recovery"
  | "Reports";

export type Theme = "dark" | "light";

export interface Customer {
  id: string;
  sessionId?: string;
  sessionDuration?: number | null;
  productsViewed?: number | null;
  searchCount?: number | null;
  cartValue: number | null;
  cartItems?: number | null;
  paymentFailures: number | null;
  deliveryCharge: number | null;
  checkoutAttempts: number | null;
  productComparisons: number | null;
  deliveryPageViews?: number | null;
  checkoutDuration?: number | null;
  customerFeedback?: string | null;
  riskScore: number;
  riskLevel: RiskLevel;
  riskClassification?: RiskClassification;
  mlPredictedClass?: 0 | 1;
  mlProbability?: number;
  mlModelVersion?: string;
  friction: string;
  primaryFriction?: FrictionCategory;
  frictionPoints?: FrictionCategory[];
  frictionDetails?: DetectedFrictionPoint[];
  evidence?: string[];
  rootCause?: string;
  dataSufficiency?: DataSufficiency;
  explanation: string;
  recovery: string;
  recoverySuggestions?: string[];
  recoveryPriority?: RiskLevel;
}

export interface RiskDistribution {
  name: RiskClassification;
  value: number;
  color: string;
}

export interface FrictionPoint {
  name: string;
  count: number;
}

export interface RiskSegmentationItem {
  classification: RiskClassification;
  sessions: number;
  percentage: number;
  associatedCartValue: number;
}

export interface DataSufficiencyDistributionItem {
  level: DataSufficiency;
  sessions: number;
  percentage: number;
}

export interface AnalysisResult {
  totalCustomers: number;
  uniqueCustomers?: number;
  averageRisk: number;
  highRiskCustomers: number;
  criticalRiskCustomers?: number;
  recoveryCandidates: number;
  insufficientDataSessions?: number;
  multipleFrictionSessions?: number;
  highRiskCartValue?: number;
  riskDistribution: RiskDistribution[];
  frictionPoints: FrictionPoint[];
  frictionBreakdown?: FrictionBreakdownItem[];
  riskSegmentation?: RiskSegmentationItem[];
  dataSufficiencyDistribution?: DataSufficiencyDistributionItem[];
  customers: Customer[];
  summary: string;
  recommendations: string[];
  keyFindings?: string[];
  rootCauses?: string[];
  businessImprovements?: string[];
  shortTermActions?: string[];
  longTermImprovements?: string[];
  operationalRecommendations?: string[];
  isIncomplete?: boolean;
  processedRecords?: number;
  expectedRecords?: number;
  missingSessions?: string[];
  failedSessionIds?: string[];
  failedBatchesCount?: number;
  totalBatchesCount?: number;
  summaryError?: string;
  mlModelVersion?: string;
  mlStatus?: "completed" | "failed";
  geminiStatus?: "completed" | "partial" | "unavailable";
  geminiError?: string;
  analysisMode?: "synthetic-demo" | "behavioral-preview" | "ai" | "hybrid-ml-ai";
}
