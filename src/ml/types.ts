export interface RegressionMetrics {
  modelName: string;
  maePaise: number;
  rmsePaise: number;
  mapePercent: number | null;
  trainMonths: number;
  testMonths: number;
}

export interface ForecastPoint {
  monthKey: string;
  predictedPaise: number;
  lowerPaise: number;
  upperPaise: number;
  kind: "predicted";
}

export interface CategoryForecast {
  categoryId: string;
  categoryName: string;
  averageMonthlyPaise: number;
  predictedNextMonthPaise: number;
}

export interface ForecastResult {
  status: "ok" | "insufficient_data";
  message: string;
  selectedModel: string | null;
  modelVersion: string;
  candidates: RegressionMetrics[];
  forecasts: ForecastPoint[];
  categoryForecasts: CategoryForecast[];
  deepLearningNote: string | null;
}

export interface AnomalyFlag {
  transactionId: string;
  title: string;
  categoryName: string;
  date: string;
  amountPaise: number;
  score: number;
  modelUsed: string;
  reason: string;
  requiresManualReview: boolean;
}

export interface AnomalyResult {
  status: "ok" | "insufficient_data";
  message: string;
  modelUsed: string | null;
  flags: AnomalyFlag[];
}

export interface CategorizeResult {
  predictedCategory: string;
  confidence: number;
  modelUsed: string;
}

export interface SavingsForecast {
  status: "ok" | "insufficient_data";
  averageMonthlyIncomePaise: number;
  predictedMonthlyExpensePaise: number;
  projectedMonthlySavingsPaise: number;
  note: string;
}

export interface InsightItem {
  id: string;
  title: string;
  detail: string;
  tone: "info" | "positive" | "warning";
  isPrediction: boolean;
}

export interface IntelligenceReport {
  modelVersion: string;
  executionMode: "on-device-tfjs";
  forecast: ForecastResult;
  savingsForecast: SavingsForecast;
  anomalies: AnomalyResult;
  insights: InsightItem[];
  disclaimer: string;
}
