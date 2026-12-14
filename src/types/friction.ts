export const FRICTION_CATEGORIES = [
  "PAYMENT_FAILURE",
  "HIGH_DELIVERY_CHARGES",
  "DELIVERY_UNCERTAINTY",
  "PRODUCT_CONFUSION",
  "CHECKOUT_DIFFICULTY",
  "POOR_RECOMMENDATIONS",
  "NAVIGATION_DIFFICULTY",
  "OTHER",
  "NO_MAJOR_FRICTION",
] as const;

export type FrictionCategory = (typeof FRICTION_CATEGORIES)[number];

export const FRICTION_SEVERITIES = [
  "Low",
  "Medium",
  "High",
  "Critical",
] as const;

export type FrictionSeverity = (typeof FRICTION_SEVERITIES)[number];

export const DATA_SUFFICIENCY_LEVELS = [
  "Sufficient",
  "Partial",
  "Insufficient",
] as const;

export type DataSufficiency = (typeof DATA_SUFFICIENCY_LEVELS)[number];

export interface DetectedFrictionPoint {
  category: FrictionCategory;
  severity: FrictionSeverity;
}

export interface FrictionBreakdownItem {
  category: FrictionCategory;
  label: string;
  affectedSessions: number;
  percentageOfSessions: number;
  averageRiskScore: number;
  highRiskSessions: number;
  suggestedImprovement: string;
}
