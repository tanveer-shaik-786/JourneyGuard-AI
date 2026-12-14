export type RiskLevel =
  | "Low"
  | "Medium"
  | "High"
  | "Critical";

export type NavigationTab =
  | "Overview"
  | "Risk Analysis"
  | "Recovery"
  | "Reports";

export type Theme = "dark" | "light";

export interface Customer {
  id: string;
  cartValue: number;
  paymentFailures: number;
  deliveryCharge: number;
  checkoutAttempts: number;
  productComparisons: number;
  riskScore: number;
  riskLevel: RiskLevel;
  friction: string;
  explanation: string;
  recovery: string;
}

export interface RiskDistribution {
  name: RiskLevel;
  value: number;
  color: string;
}

export interface FrictionPoint {
  name: string;
  count: number;
}

export interface AnalysisResult {
  totalCustomers: number;
  averageRisk: number;
  highRiskCustomers: number;
  recoveryCandidates: number;
  riskDistribution: RiskDistribution[];
  frictionPoints: FrictionPoint[];
  customers: Customer[];
  summary: string;
  recommendations: string[];
}
