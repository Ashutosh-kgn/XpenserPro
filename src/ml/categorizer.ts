import * as tf from "@tensorflow/tfjs";
import type { Transaction } from "@/types/finance";
import type { CategorizeResult } from "./types";

const SEED_CORPUS: [string, string][] = [
  ["monthly salary payroll", "Salary"],
  ["freelance design invoice", "Freelance"],
  ["grocery supermarket vegetables milk", "Groceries"],
  ["swiggy zomato dinner restaurant lunch", "Restaurants"],
  ["starbucks cafe coffee latte espresso", "Coffee"],
  ["apartment house rent lease landlord", "Rent"],
  ["electricity power bill bescom", "Electricity"],
  ["wifi broadband internet airtel jio", "Internet"],
  ["uber ola metro cab fuel petrol", "Transportation"],
  ["amazon flipkart shopping clothes shoes", "Shopping"],
  ["netflix spotify movie cinema ticket", "Entertainment"],
  ["flight hotel booking vacation travel", "Travel"],
  ["pharmacy doctor hospital medicine clinic", "Healthcare"],
  ["tuition course book university education", "Education"],
];

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2);
}

export async function categorizeWithTfjs(
  title: string,
  description: string,
  history: Transaction[],
): Promise<CategorizeResult> {
  const uniqueUserCats = new Set(history.map((h) => h.categoryName));
  const useUserData = history.length >= 12 && uniqueUserCats.size >= 2;

  const docs = useUserData
    ? history.map((h) => `${h.title} ${h.description ?? ""}`.trim())
    : SEED_CORPUS.map(([text]) => text);
  const labels = useUserData
    ? history.map((h) => h.categoryName)
    : SEED_CORPUS.map(([, cat]) => cat);

  const vocabList = Array.from(new Set(docs.flatMap(tokenize)));
  const vocabIndex = new Map(vocabList.map((w, i) => [w, i]));
  const classes = Array.from(new Set(labels));
  const classIndex = new Map(classes.map((c, i) => [c, i]));

  const encode = (text: string): number[] => {
    const vec = new Array<number>(vocabList.length).fill(0);
    for (const tok of tokenize(text)) {
      const idx = vocabIndex.get(tok);
      if (idx !== undefined) vec[idx] = 1;
    }
    return vec;
  };

  const X = docs.map(encode);
  const yOneHot = labels.map((lbl) => {
    const row = new Array<number>(classes.length).fill(0);
    const idx = classIndex.get(lbl) ?? 0;
    row[idx] = 1;
    return row;
  });

  const model = tf.sequential({
    layers: [
      tf.layers.dense({
        inputShape: [vocabList.length],
        units: Math.max(8, Math.min(24, classes.length * 2)),
        activation: "relu",
      }),
      tf.layers.dense({ units: classes.length, activation: "softmax" }),
    ],
  });
  model.compile({
    optimizer: tf.train.adam(0.05),
    loss: "categoricalCrossentropy",
  });

  const xTensor = tf.tensor2d(X);
  const yTensor = tf.tensor2d(yOneHot);
  await model.fit(xTensor, yTensor, { epochs: 45, verbose: 0 });

  const qVec = encode(`${title} ${description}`);
  const qTensor = tf.tensor2d([qVec]);
  const predTensor = model.predict(qTensor) as tf.Tensor;
  const probs = Array.from(await predTensor.data());

  xTensor.dispose();
  yTensor.dispose();
  qTensor.dispose();
  predTensor.dispose();
  model.dispose();

  let bestIdx = 0;
  for (let i = 1; i < probs.length; i++) {
    if (probs[i] > probs[bestIdx]) bestIdx = i;
  }

  return {
    predictedCategory: classes[bestIdx] ?? "Other",
    confidence: Math.round(probs[bestIdx] * 1000) / 1000,
    modelUsed: useUserData ? "tfjs_nn_user_history" : "tfjs_nn_seed_corpus",
  };
}
