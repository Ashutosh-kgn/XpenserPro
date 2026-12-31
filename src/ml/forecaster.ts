import * as tf from "@tensorflow/tfjs";
import type { Transaction } from "@/types/finance";
import {
  buildMonthlyExpenseSeries,
  fitMinMax,
  inverseMinMax,
  mean,
  nextMonthKey,
  std,
  transformMinMax,
} from "./preprocessing";
import type {
  CategoryForecast,
  ForecastPoint,
  ForecastResult,
  RegressionMetrics,
} from "./types";

const MODEL_VERSION = "XpenserPro-tfjs-v1.0.0";
const MIN_MONTHS_FORECAST = 4;
const MIN_MONTHS_DENSE = 6;
const MIN_MONTHS_LSTM = 12;

function calcMetrics(
  modelName: string,
  yTrue: number[],
  yPred: number[],
  trainMonths: number,
): RegressionMetrics {
  const n = yTrue.length;
  let absErr = 0;
  let sqErr = 0;
  let apeSum = 0;
  let apeCount = 0;

  for (let i = 0; i < n; i++) {
    const err = Math.abs(yTrue[i] - yPred[i]);
    absErr += err;
    sqErr += err * err;
    if (yTrue[i] > 0) {
      apeSum += err / yTrue[i];
      apeCount += 1;
    }
  }

  return {
    modelName,
    maePaise: Math.round(absErr / n),
    rmsePaise: Math.round(Math.sqrt(sqErr / n)),
    mapePercent:
      apeCount > 0 ? Math.round((apeSum / apeCount) * 10000) / 100 : null,
    trainMonths,
    testMonths: n,
  };
}

function fitLinearRegression(
  xs: number[],
  ys: number[],
): (x: number) => number {
  const xMean = mean(xs);
  const yMean = mean(ys);
  let num = 0;
  let den = 0;
  for (let i = 0; i < xs.length; i++) {
    num += (xs[i] - xMean) * (ys[i] - yMean);
    den += (xs[i] - xMean) ** 2;
  }
  const slope = den === 0 ? 0 : num / den;
  const intercept = yMean - slope * xMean;
  return (x: number) => Math.max(0, slope * x + intercept);
}

async function runDenseForecast(
  trainX: number[],
  trainY: number[],
  evalX: number[],
): Promise<number[]> {
  const maxX = Math.max(...trainX, ...evalX, 1);
  const scaler = fitMinMax(trainY);
  const nxTrain = trainX.map((x) => x / maxX);
  const nyTrain = transformMinMax(trainY, scaler);
  const nxEval = evalX.map((x) => x / maxX);

  const model = tf.sequential({
    layers: [
      tf.layers.dense({ inputShape: [1], units: 16, activation: "relu" }),
      tf.layers.dense({ units: 8, activation: "relu" }),
      tf.layers.dense({ units: 1 }),
    ],
  });
  model.compile({
    optimizer: tf.train.adam(0.03),
    loss: "meanSquaredError",
  });

  const xTensor = tf.tensor2d(nxTrain, [nxTrain.length, 1]);
  const yTensor = tf.tensor2d(nyTrain, [nyTrain.length, 1]);
  await model.fit(xTensor, yTensor, { epochs: 70, verbose: 0 });

  const evalTensor = tf.tensor2d(nxEval, [nxEval.length, 1]);
  const predTensor = model.predict(evalTensor) as tf.Tensor;
  const rawPreds = Array.from(await predTensor.data());

  xTensor.dispose();
  yTensor.dispose();
  evalTensor.dispose();
  predTensor.dispose();
  model.dispose();

  return inverseMinMax(rawPreds, scaler).map((v) => Math.max(0, v));
}

async function runLstmForecast(
  series: number[],
  split: number,
  horizon: number,
): Promise<number[]> {
  const windowSize = 3;
  const trainSlice = series.slice(0, split);
  const scaler = fitMinMax(trainSlice);
  const norm = transformMinMax(series, scaler);

  const xs: number[][][] = [];
  const ys: number[] = [];
  for (let i = windowSize; i < split; i++) {
    xs.push(norm.slice(i - windowSize, i).map((v) => [v]));
    ys.push(norm[i]);
  }

  const model = tf.sequential({
    layers: [
      tf.layers.lstm({
        inputShape: [windowSize, 1],
        units: 12,
        returnSequences: false,
      }),
      tf.layers.dense({ units: 1 }),
    ],
  });
  model.compile({ optimizer: tf.train.adam(0.03), loss: "meanSquaredError" });

  const xTensor = tf.tensor3d(xs);
  const yTensor = tf.tensor2d(ys, [ys.length, 1]);
  await model.fit(xTensor, yTensor, { epochs: 60, verbose: 0 });

  const rolling = norm.slice(0, split);
  const normPreds: number[] = [];
  for (let step = 0; step < horizon; step++) {
    const win = rolling.slice(-windowSize).map((v) => [v]);
    const input = tf.tensor3d([win]);
    const out = model.predict(input) as tf.Tensor;
    const val = (await out.data())[0];
    input.dispose();
    out.dispose();
    normPreds.push(val);
    rolling.push(val);
  }

  xTensor.dispose();
  yTensor.dispose();
  model.dispose();

  return inverseMinMax(normPreds, scaler).map((v) => Math.max(0, v));
}

export async function runExpenseForecast(
  transactions: Transaction[],
  horizonMonths = 3,
): Promise<ForecastResult> {
  const { monthKeys, totalsPaise, categoryMonthly } =
    buildMonthlyExpenseSeries(transactions);

  if (monthKeys.length < MIN_MONTHS_FORECAST) {
    return {
      status: "insufficient_data",
      message: `At least ${MIN_MONTHS_FORECAST} distinct months of expense data are required for forecasting (found ${monthKeys.length}).`,
      selectedModel: null,
      modelVersion: MODEL_VERSION,
      candidates: [],
      forecasts: [],
      categoryForecasts: [],
      deepLearningNote: null,
    };
  }

  const allX = monthKeys.map((_, idx) => idx);
  const testSize = Math.max(1, Math.min(3, Math.floor(monthKeys.length / 4)));
  const split = monthKeys.length - testSize;
  const trainX = allX.slice(0, split);
  const trainY = totalsPaise.slice(0, split);
  const testX = allX.slice(split);
  const testY = totalsPaise.slice(split);

  const candidates: RegressionMetrics[] = [];
  const holdoutPreds = new Map<string, number[]>();

  // 1. Moving-average baseline
  const maWindow = trainY.slice(-Math.min(3, trainY.length));
  const maVal = Math.max(0, mean(maWindow));
  const maPreds = testY.map(() => maVal);
  holdoutPreds.set("moving_average_baseline", maPreds);
  candidates.push(calcMetrics("moving_average_baseline", testY, maPreds, split));

  // 2. Linear regression baseline
  const linFn = fitLinearRegression(trainX, trainY);
  const linPreds = testX.map((x) => linFn(x));
  holdoutPreds.set("linear_regression", linPreds);
  candidates.push(calcMetrics("linear_regression", testY, linPreds, split));

  // 3. TF.js Dense Neural Network
  let deepLearningNote: string | null = null;
  if (monthKeys.length >= MIN_MONTHS_DENSE) {
    const densePreds = await runDenseForecast(trainX, trainY, testX);
    holdoutPreds.set("tfjs_dense_nn", densePreds);
    candidates.push(calcMetrics("tfjs_dense_nn", testY, densePreds, split));
  } else {
    deepLearningNote = `Dense NN skipped: needs ≥${MIN_MONTHS_DENSE} months (found ${monthKeys.length}).`;
  }

  // 4. TF.js LSTM
  if (monthKeys.length >= MIN_MONTHS_LSTM) {
    const lstmPreds = await runLstmForecast(totalsPaise, split, testSize);
    holdoutPreds.set("tfjs_lstm", lstmPreds);
    candidates.push(calcMetrics("tfjs_lstm", testY, lstmPreds, split));
    deepLearningNote = "TF.js Dense NN and LSTM evaluated chronologically on holdout months.";
  } else if (!deepLearningNote) {
    deepLearningNote = `LSTM skipped: needs ≥${MIN_MONTHS_LSTM} months (found ${monthKeys.length}).`;
  }

  // Select best model strictly by lowest holdout MAE.
  const best = candidates.reduce((a, b) => (b.maePaise < a.maePaise ? b : a));
  const bestPreds = holdoutPreds.get(best.modelName) ?? maPreds;
  const residuals = testY.map((val, i) => Math.abs(val - bestPreds[i]));
  const spread = Math.max(std(residuals), best.maePaise, mean(totalsPaise) * 0.1);

  // Forward predictions from winning model fitted on full history
  const futureX = Array.from(
    { length: horizonMonths },
    (_, i) => monthKeys.length + i,
  );
  let futurePreds: number[];
  if (best.modelName === "linear_regression") {
    const fullLin = fitLinearRegression(allX, totalsPaise);
    futurePreds = futureX.map((x) => fullLin(x));
  } else if (best.modelName === "tfjs_dense_nn") {
    futurePreds = await runDenseForecast(allX, totalsPaise, futureX);
  } else if (best.modelName === "tfjs_lstm") {
    futurePreds = await runLstmForecast(totalsPaise, totalsPaise.length, horizonMonths);
  } else {
    const fullMa = mean(totalsPaise.slice(-Math.min(3, totalsPaise.length)));
    futurePreds = futureX.map(() => fullMa);
  }

  const lastMonth = monthKeys[monthKeys.length - 1];
  const forecasts: ForecastPoint[] = futurePreds.map((val, idx) => {
    const predPaise = Math.round(val);
    const margin = Math.round(spread * (1 + 0.12 * idx));
    return {
      monthKey: nextMonthKey(lastMonth, idx + 1),
      predictedPaise: predPaise,
      lowerPaise: Math.max(0, predPaise - margin),
      upperPaise: predPaise + margin,
      kind: "predicted",
    };
  });

  const categoryForecasts: CategoryForecast[] = Array.from(
    categoryMonthly.entries(),
  )
    .map(([categoryId, data]) => {
      const vals = monthKeys.map((k) => data.byMonth.get(k) ?? 0);
      return {
        categoryId,
        categoryName: data.name,
        averageMonthlyPaise: Math.round(mean(vals)),
        predictedNextMonthPaise: Math.round(
          mean(vals.slice(-Math.min(3, vals.length))),
        ),
      };
    })
    .sort((a, b) => b.predictedNextMonthPaise - a.predictedNextMonthPaise)
    .slice(0, 8);

  return {
    status: "ok",
    message: `Selected ${best.modelName} by lowest chronological holdout MAE.`,
    selectedModel: best.modelName,
    modelVersion: MODEL_VERSION,
    candidates,
    forecasts,
    categoryForecasts,
    deepLearningNote,
  };
}
