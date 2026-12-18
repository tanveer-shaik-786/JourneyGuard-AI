import type { RiskClassification } from "@/types/analysis";
import type {
  ReportOptions,
  ReportSection,
  ReportSectionId,
  ReportType,
} from "@/types/report";

export interface ReportTemplateDefinition {
  type: ReportType;
  label: string;
  shortLabel: string;
  description: string;
  defaultTitle: string;
  defaultSections: ReportSectionId[];
  defaultIncludeCustomerDetails: boolean;
  defaultIncludeMlMetrics: boolean;
  defaultIncludeCharts: boolean;
  defaultIncludeRecoveryRecommendations: boolean;
}

export const ALL_RISK_FILTERS: RiskClassification[] = [
  "Critical",
  "High",
  "Medium",
  "Low",
  "Insufficient Data",
];

export const REPORT_SECTION_DEFINITIONS: Record<
  ReportSectionId,
  { title: string; description: string }
> = {
  executive_summary: {
    title: "Executive Summary",
    description:
      "Key KPIs, AI executive narrative, leading friction points, and business recommendations.",
  },
  financial_risk: {
    title: "Financial Risk Exposure",
    description:
      "Total cart value, high-risk exposure, and probability-weighted cart value at risk.",
  },
  risk_analysis: {
    title: "Risk Distribution & Segmentation",
    description:
      "Session breakdown across Critical, High, Medium, Low, and Insufficient Data bands.",
  },
  friction_analysis: {
    title: "Friction Analysis",
    description:
      "Overlapping friction categories, severity distributions, behavioral evidence, and root causes.",
  },
  customer_details: {
    title: "Customer Session Risk Table",
    description:
      "Session-level ML abandonment probabilities, risk scores, cart values, and evidence.",
  },
  recovery_strategy: {
    title: "Recovery Strategy & Candidates",
    description:
      "Prioritized recovery candidates, action rationales, workflow statuses, and improvements.",
  },
  ml_evaluation: {
    title: "ML Model Evaluation",
    description:
      "Held-out synthetic test metrics, confusion matrix, ROC/PR curves, feature importance, and schema.",
  },
  methodology_limitations: {
    title: "Methodology & Limitations",
    description:
      "Evaluation methodology, synthetic data notices, and prototype calibration caveats.",
  },
};

export const REPORT_TEMPLATES: Record<
  ReportType,
  ReportTemplateDefinition
> = {
  executive_summary: {
    type: "executive_summary",
    label: "Executive Summary Report",
    shortLabel: "Executive summary",
    description:
      "Business overview, KPI metrics, leading friction points, AI summary, and key limitations.",
    defaultTitle: "JourneyGuard AI — Executive Summary Report",
    defaultSections: [
      "executive_summary",
      "financial_risk",
      "risk_analysis",
      "methodology_limitations",
    ],
    defaultIncludeCustomerDetails: false,
    defaultIncludeMlMetrics: false,
    defaultIncludeCharts: true,
    defaultIncludeRecoveryRecommendations: true,
  },
  customer_risk: {
    type: "customer_risk",
    label: "Customer Risk Assessment Report",
    shortLabel: "Customer risk assessment",
    description:
      "Session-level ML abandonment probabilities, risk scores, cart values, and behavioral evidence.",
    defaultTitle: "JourneyGuard AI — Customer Risk Assessment Report",
    defaultSections: [
      "risk_analysis",
      "financial_risk",
      "customer_details",
      "methodology_limitations",
    ],
    defaultIncludeCustomerDetails: true,
    defaultIncludeMlMetrics: false,
    defaultIncludeCharts: true,
    defaultIncludeRecoveryRecommendations: true,
  },
  friction_analysis: {
    type: "friction_analysis",
    label: "Friction Analysis Report",
    shortLabel: "Friction analysis",
    description:
      "Overlapping friction points, severity counts, associated cart value, and root-cause improvements.",
    defaultTitle: "JourneyGuard AI — Friction Analysis Report",
    defaultSections: [
      "friction_analysis",
      "financial_risk",
      "methodology_limitations",
    ],
    defaultIncludeCustomerDetails: false,
    defaultIncludeMlMetrics: false,
    defaultIncludeCharts: true,
    defaultIncludeRecoveryRecommendations: false,
  },
  recovery_strategy: {
    type: "recovery_strategy",
    label: "Recovery Strategy Report",
    shortLabel: "Recovery strategy",
    description:
      "Prioritized recovery candidates, action rationales, workflow statuses, and business playbooks.",
    defaultTitle: "JourneyGuard AI — Recovery Strategy Report",
    defaultSections: [
      "recovery_strategy",
      "financial_risk",
      "methodology_limitations",
    ],
    defaultIncludeCustomerDetails: false,
    defaultIncludeMlMetrics: false,
    defaultIncludeCharts: true,
    defaultIncludeRecoveryRecommendations: true,
  },
  ml_evaluation: {
    type: "ml_evaluation",
    label: "ML Model Evaluation Report",
    shortLabel: "ML model evaluation",
    description:
      "Random Forest & ONNX metrics, confusion matrix, ROC/PR curves, hyperparameters, and limitations.",
    defaultTitle: "JourneyGuard AI — ML Model Evaluation Report",
    defaultSections: ["ml_evaluation", "methodology_limitations"],
    defaultIncludeCustomerDetails: false,
    defaultIncludeMlMetrics: true,
    defaultIncludeCharts: true,
    defaultIncludeRecoveryRecommendations: false,
  },
  complete_intelligence: {
    type: "complete_intelligence",
    label: "Complete Customer Intelligence Report",
    shortLabel: "Complete intelligence report",
    description:
      "Comprehensive multi-section report combining executive, risk, friction, financial, recovery, and ML evaluation.",
    defaultTitle:
      "JourneyGuard AI — Complete Customer Intelligence Report",
    defaultSections: [
      "executive_summary",
      "financial_risk",
      "risk_analysis",
      "friction_analysis",
      "customer_details",
      "recovery_strategy",
      "ml_evaluation",
      "methodology_limitations",
    ],
    defaultIncludeCustomerDetails: true,
    defaultIncludeMlMetrics: true,
    defaultIncludeCharts: true,
    defaultIncludeRecoveryRecommendations: true,
  },
};

export function createDefaultReportOptions(
  reportType: ReportType = "executive_summary"
): ReportOptions {
  const template = REPORT_TEMPLATES[reportType];
  return {
    reportType,
    customTitle: template.defaultTitle,
    includedSections: [...template.defaultSections],
    riskFilters: [...ALL_RISK_FILTERS],
    includeCustomerDetails: template.defaultIncludeCustomerDetails,
    includeMlMetrics: template.defaultIncludeMlMetrics,
    includeCharts: template.defaultIncludeCharts,
    includeRecoveryRecommendations:
      template.defaultIncludeRecoveryRecommendations,
  };
}

export function buildReportSectionsList(
  options: ReportOptions
): ReportSection[] {
  const allOrder: ReportSectionId[] = [
    "executive_summary",
    "financial_risk",
    "risk_analysis",
    "friction_analysis",
    "customer_details",
    "recovery_strategy",
    "ml_evaluation",
    "methodology_limitations",
  ];

  return allOrder.map((id) => {
    const def = REPORT_SECTION_DEFINITIONS[id];
    let enabled = options.includedSections.includes(id);

    if (id === "customer_details" && !options.includeCustomerDetails) {
      enabled = false;
    }
    if (id === "ml_evaluation" && !options.includeMlMetrics) {
      enabled = false;
    }
    if (
      id === "recovery_strategy" &&
      !options.includeRecoveryRecommendations
    ) {
      enabled = false;
    }

    return {
      id,
      title: def.title,
      description: def.description,
      enabled,
    };
  });
}
