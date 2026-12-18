import type {
  AnalysisResult,
  RiskClassification,
  RiskDistribution,
  RiskSegmentationItem,
} from "@/types/analysis";
import type { FrictionCategory, FrictionSeverity } from "@/types/friction";
import type {
  FeatureImportanceItem,
  FeatureSchemaMetadata,
  ModelMetricsData,
} from "@/types/model";
import type {
  RecoveryActionStatusType,
  RecoveryPriorityTier,
} from "@/types/recovery";

export type ReportType =
  | "executive_summary"
  | "customer_risk"
  | "friction_analysis"
  | "recovery_strategy"
  | "ml_evaluation"
  | "complete_intelligence";

export type ReportSectionId =
  | "executive_summary"
  | "financial_risk"
  | "risk_analysis"
  | "friction_analysis"
  | "customer_details"
  | "recovery_strategy"
  | "ml_evaluation"
  | "methodology_limitations";

export interface ReportMetadata {
  reportId: string;
  schemaVersion: string;
  title: string;
  reportType: ReportType;
  generatedAt: string;
  generatedDate: string;
  datasetName: string;
  datasetSource: string;
  isDemonstrationData: boolean;
  analysisTimestamp: string;
  analysisId: string | null;
  analysisMode: AnalysisResult["analysisMode"];
  mlModelVersion: string;
  mlStatus: AnalysisResult["mlStatus"];
  geminiStatus: AnalysisResult["geminiStatus"];
  geminiError?: string;
}

export interface ReportOptions {
  reportType: ReportType;
  customTitle: string;
  includedSections: ReportSectionId[];
  riskFilters: RiskClassification[];
  includeCustomerDetails: boolean;
  includeMlMetrics: boolean;
  includeCharts: boolean;
  includeRecoveryRecommendations: boolean;
}

export interface ReportSection {
  id: ReportSectionId;
  title: string;
  description: string;
  enabled: boolean;
}

export interface RevenueRiskSummary {
  totalCartValue: number;
  averageCartValue: number;
  highRiskCartValue: number;
  criticalRiskCartValue: number;
  highAndCriticalCartValue: number;
  probabilityWeightedExposure: number;
  recoveryCandidatesCartValue: number;
  exposureShareOfTotalPct: number;
  totalSessions: number;
  validCartValueCount: number;
  missingCartValueCount: number;
  predictedSessionCount: number;
  missingPredictionCount: number;
  predictionCoveragePct: number;
  disclaimer: string;
}

export interface ReportCustomerRow {
  sessionId: string;
  customerId: string;
  mlProbability: number | null;
  riskScore: number;
  riskClassification: RiskClassification;
  cartValue: number | null;
  primaryFriction: string;
  frictionPoints: string[];
  evidence: string[];
  recoveryRecommendation: string;
  recoveryPriority: string;
}

export interface ReportFrictionRow {
  category: FrictionCategory;
  label: string;
  affectedSessions: number;
  percentageOfSessions: number;
  severityDistribution: Record<FrictionSeverity, number>;
  associatedCartValue: number;
  averageRiskScore: number;
  evidenceExamples: string[];
  likelyRootCause: string;
  suggestedImprovement: string;
}

export interface ReportRecoveryRow {
  sessionId: string;
  customerId: string;
  riskScore: number;
  riskClassification: RiskClassification;
  cartValue: number | null;
  recoveryPriority: RecoveryPriorityTier;
  priorityScore: number;
  primaryFriction: string;
  recommendedAction: string;
  actionRationale: string;
  actionStatus: RecoveryActionStatusType;
}

export interface ReportData {
  metadata: ReportMetadata;
  options: ReportOptions;
  sections: ReportSection[];
  kpis: {
    totalSessions: number;
    uniqueCustomers: number;
    averageRiskScore: number;
    highRiskSessions: number;
    criticalRiskSessions: number;
    highAndCriticalSessions: number;
    recoveryCandidatesCount: number;
    multipleFrictionSessions: number;
    insufficientDataSessions: number;
  };
  executiveSummary: {
    aiSummary: string;
    keyFindings: string[];
    rootCauses: string[];
    recommendations: string[];
    businessImprovements: string[];
    shortTermActions: string[];
    longTermImprovements: string[];
    operationalRecommendations: string[];
    geminiStatus: AnalysisResult["geminiStatus"];
    geminiError?: string;
  };
  financialRisk: RevenueRiskSummary;
  riskDistribution: RiskDistribution[];
  riskSegmentation: RiskSegmentationItem[];
  frictionAnalysis: {
    overlapNotice: string;
    items: ReportFrictionRow[];
  };
  customerRiskRows: ReportCustomerRow[];
  totalCustomersBeforeFilter: number;
  recoveryStrategy: {
    workflowNotice: string;
    candidates: ReportRecoveryRow[];
    businessImprovements: string[];
  };
  mlEvaluation: {
    available: boolean;
    error?: string;
    evaluation: ModelMetricsData | null;
    featureImportance: FeatureImportanceItem[];
    schema: FeatureSchemaMetadata | null;
  };
  limitations: string[];
}

export interface ComparisonMetricRow {
  id: string;
  label: string;
  previousValue: number;
  currentValue: number;
  absoluteDiff: number;
  percentagePointDiff: number | null;
  relativePercentChange: number | null;
  unit: "count" | "score" | "percent" | "currency";
  note?: string;
}

export interface ComparisonChartPoint {
  metric: string;
  previous: number;
  current: number;
}

export interface ReportComparison {
  previousEntry: {
    id: string;
    datasetName: string;
    createdAt: string;
    mlModelVersion: string;
    sessionCount: number;
    uniqueCustomers: number;
  };
  currentEntry: {
    id: string;
    datasetName: string;
    createdAt: string;
    mlModelVersion: string;
    sessionCount: number;
    uniqueCustomers: number;
  };
  compatibilityWarnings: string[];
  metrics: ComparisonMetricRow[];
  chartData: ComparisonChartPoint[];
  disclaimer: string;
}
