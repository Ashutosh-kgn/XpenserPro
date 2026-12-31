import * as tf from "@tensorflow/tfjs";
import type { Transaction } from "@/types/finance";
import { buildValidExpenses, mean, std } from "./preprocessing";
import type { AnomalyFlag, AnomalyResult } from "./types";

const MIN_EXPENSES_ANOMALY = 8;
const MIN_EXPENSES_AUTOENCODER = 20;

async function autoencoderReconstructionErrors(
  features: number[][],
): Promise<number[]> {
  const col0 = features.map((f) => f[0]);
  const col1 = features.map((f) => f[1]);
  const m0 = mean(col0);
  const s0 = std(col0) || 1;
  const m1 = mean(col1);
  const s1 = std(col1) || 1;

  const scaled = features.map((f) => [(f[0] - m0) / s0, (f[1] - m1) / s1]);

  const model = tf.sequential({
    layers: [
      tf.layers.dense({ inputShape: [2], units: 4, activation: "relu" }),
      tf.layers.dense({ units: 1, activation: "relu" }),
      tf.layers.dense({ units: 4, activation: "relu" }),
      tf.layers.dense({ units: 2 }),
    ],
  });
  model.compile({ optimizer: tf.train.adam(0.05), loss: "meanSquaredError" });

  const xTensor = tf.tensor2d(scaled);
  await model.fit(xTensor, xTensor, { epochs: 50, verbose: 0 });

  const recon = model.predict(xTensor) as tf.Tensor;
  const reconData = await recon.array() as number[][];

  xTensor.dispose();
  recon.dispose();
  model.dispose();

  return scaled.map((row, idx) => {
    const r = reconData[idx];
    return ((row[0] - r[0]) ** 2 + (row[1] - r[1]) ** 2) / 2;
  });
}

export async function detectAnomalies(
  transactions: Transaction[],
): Promise<AnomalyResult> {
  const expenses = buildValidExpenses(transactions);
  if (expenses.length < MIN_EXPENSES_ANOMALY) {
    return {
      status: "insufficient_data",
      message: `At least ${MIN_EXPENSES_ANOMALY} expense entries are needed for anomaly detection (found ${expenses.length}).`,
      modelUsed: null,
      flags: [],
    };
  }

  const amounts = expenses.map((e) => e.amountPaise);
  const logAmounts = amounts.map((a) => Math.log1p(a));
  const globalMean = mean(logAmounts);
  const globalStd = std(logAmounts) || 1;

  const catMeans = new Map<string, number>();
  for (const catId of new Set(expenses.map((e) => e.categoryId))) {
    const vals = expenses
      .filter((e) => e.categoryId === catId)
      .map((e) => e.amountPaise);
    catMeans.set(catId, mean(vals));
  }

  const ratios = expenses.map(
    (e) => e.amountPaise / Math.max(catMeans.get(e.categoryId) ?? 1, 1),
  );
  const zScores = logAmounts.map((v) => Math.abs((v - globalMean) / globalStd));

  const useAutoencoder = expenses.length >= MIN_EXPENSES_AUTOENCODER;
  const features = logAmounts.map((v, i) => [v, ratios[i]]);
  const aeErrors = useAutoencoder
    ? await autoencoderReconstructionErrors(features)
    : null;
  const aeThreshold = aeErrors
    ? [...aeErrors].sort((a, b) => a - b)[Math.floor(aeErrors.length * 0.88)]
    : null;

  const modelUsed = useAutoencoder
    ? "zscore+tfjs_autoencoder"
    : "statistical_zscore";

  const flags: AnomalyFlag[] = [];
  expenses.forEach((tx, idx) => {
    const isStatOutlier = zScores[idx] >= 2.0 || ratios[idx] >= 2.5;
    const isAeOutlier =
      aeErrors !== null && aeThreshold !== null && aeErrors[idx] >= aeThreshold;

    if (isStatOutlier || isAeOutlier) {
      const score = aeErrors
        ? Math.max(zScores[idx], aeErrors[idx])
        : zScores[idx];
      flags.push({
        transactionId: tx.id,
        title: tx.title,
        categoryName: tx.categoryName,
        date: tx.date,
        amountPaise: tx.amountPaise,
        score: Math.round(score * 100) / 100,
        modelUsed,
        reason:
          ratios[idx] >= 1.5
            ? `Amount is ${ratios[idx].toFixed(1)}× higher than your average in ${tx.categoryName}.`
            : `Unusual spending amount compared to your historical pattern.`,
        requiresManualReview: true,
      });
    }
  });

  flags.sort((a, b) => b.score - a.score);
  return {
    status: "ok",
    message: `Flagged ${flags.length} expense(s) for manual review.`,
    modelUsed,
    flags: flags.slice(0, 10),
  };
}
