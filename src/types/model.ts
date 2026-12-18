export interface CurvePoint {
  x: number;
  y: number;
}

export interface FeatureImportanceItem {
  feature: string;
  importance: number;
  percentage: number;
}

export interface ModelMetricsData {
  modelVersion: string;
  algorithm: string;
  preprocessing: string[];
  evaluatedAt: string;
  syntheticNotice: string;
  metrics: {
    accuracy: number;
    baselineAccuracy: number;
    precision: number;
    recall: number;
    f1Score: number;
    rocAuc: number;
  };
  confusionMatrix: {
    trueNegative: number;
    falsePositive: number;
    falseNegative: number;
    truePositive: number;
  };
  rocCurve: CurvePoint[];
  precisionRecallCurve: CurvePoint[];
  split: {
    strategy: string;
    totalSessions: number;
    trainSessions: number;
    testSessions: number;
    uniqueCustomersTotal: number;
    uniqueCustomersTrain: number;
    uniqueCustomersTest: number;
    trainAbandonmentRate: number;
    testAbandonmentRate: number;
  };
  hyperparameters: Record<string, number | string>;
}

export interface FeatureSchemaMetadata {
  modelVersion: string;
  inputName: string;
  featureOrder: string[];
  excludedColumns: string[];
  targetColumn: string;
  groupColumn: string;
  missingValueHandling: string;
}

export interface ModelMetricsResponse {
  evaluation: ModelMetricsData;
  featureImportance: FeatureImportanceItem[];
}

export interface ModelMetadataResponse {
  schema: FeatureSchemaMetadata;
  onnxAvailable: boolean;
  runtime: string;
  calibrationNotice: string;
}
