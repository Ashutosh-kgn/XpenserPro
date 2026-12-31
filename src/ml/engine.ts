import type { Transaction } from "@/types/finance";
import { detectAnomalies } from "./anomalyDetector";
import { runExpenseForecast } from "./forecaster";
import { mean } from "./preprocessing";
import type {
  InsightItem,
  IntelligenceReport,
  SavingsForecast,
} from "./types";

export { categorizeWithTfjs } from "./categorizer";

export async function runBrowserIntelligence(
  transactions: Transaction[],
  horizonMonths = 3,
): Promise<IntelligenceReport> {
  const forecast = await runExpenseForecast(transactions, horizonMonths);
  const anomalies = await detectAnomalies(transactions);

  const incomeByMonth = new Map<string, number>();
  for (const tx of transactions) {
    if (tx.type === "income") {
      const m = tx.date.slice(0, 7);
      incomeByMonth.set(m, (incomeByMonth.get(m) ?? 0) + tx.amountPaise);
    }
  }

  const insights: InsightItem[] = [];
  let savingsForecast: SavingsForecast;

  if (
    forecast.status !== "ok" ||
    forecast.forecasts.length === 0 ||
    incomeByMonth.size === 0
  ) {
    savingsForecast = {
      status: "insufficient_data",
      averageMonthlyIncomePaise: 0,
      predictedMonthlyExpensePaise: 0,
      projectedMonthlySavingsPaise: 0,
      note: "Record at least 4 months of expenses and income to project future monthly savings.",
    };
  } else {
    const sortedIncomes = Array.from(incomeByMonth.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, v]) => v);
    const avgIncome = Math.round(mean(sortedIncomes.slice(-3)));
    const nextExpense = forecast.forecasts[0].predictedPaise;
    const projectedSavings = avgIncome - nextExpense;

    savingsForecast = {
      status: "ok",
      averageMonthlyIncomePaise: avgIncome,
      predictedMonthlyExpensePaise: nextExpense,
      projectedMonthlySavingsPaise: projectedSavings,
      note: "Calculated locally from recent average income minus predicted next-month expenses.",
    };

    insights.push({
      id: "savings_projection",
      title:
        projectedSavings >= 0
          ? "Positive projected monthly savings"
          : "Projected spending exceeds recent average income",
      detail:
        projectedSavings >= 0
          ? `Estimated surplus of ₹${(projectedSavings / 100).toLocaleString("en-IN")} next month (not guaranteed).`
          : `Estimated shortfall of ₹${(Math.abs(projectedSavings) / 100).toLocaleString("en-IN")}. Review top predicted categories.`,
      tone: projectedSavings >= 0 ? "positive" : "warning",
      isPrediction: true,
    });
  }

  if (forecast.selectedModel) {
    insights.push({
      id: "selected_model",
      title: `Best holdout model: ${forecast.selectedModel}`,
      detail:
        "Evaluated on a chronological train/test split directly in your browser using TensorFlow.js.",
      tone: "info",
      isPrediction: true,
    });
  }

  if (forecast.categoryForecasts.length > 0) {
    const top = forecast.categoryForecasts[0];
    insights.push({
      id: "top_category",
      title: `Top predicted category: ${top.categoryName}`,
      detail: `Estimated next-month spend of ₹${(top.predictedNextMonthPaise / 100).toLocaleString("en-IN")}.`,
      tone: "info",
      isPrediction: true,
    });
  }

  if (anomalies.flags.length > 0) {
    insights.push({
      id: "anomalies_alert",
      title: `${anomalies.flags.length} unusual expense(s) flagged`,
      detail: "Inspect flagged entries manually to confirm whether they are expected.",
      tone: "warning",
      isPrediction: true,
    });
  }

  return {
    modelVersion: forecast.modelVersion,
    executionMode: "on-device-tfjs",
    forecast,
    savingsForecast,
    anomalies,
    insights,
    disclaimer:
      "All TensorFlow.js models execute 100% locally in your browser. Forecasts and anomaly flags are statistical estimates, not guaranteed financial outcomes.",
  };
}
