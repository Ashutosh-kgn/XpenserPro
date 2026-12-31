import type { Transaction } from "@/types/finance";

export interface MonthlyExpenseSeries {
  monthKeys: string[];
  totalsPaise: number[];
  categoryMonthly: Map<string, { name: string; byMonth: Map<string, number> }>;
}

const MAX_ML_RECORDS = 5000;

/**
 * Validates raw records, removes invalid entries, bounds input volume to
 * prevent client resource exhaustion, and strictly excludes internal transfers.
 */
export function buildValidExpenses(transactions: Transaction[]): Transaction[] {
  return transactions
    .filter(
      (tx) =>
        tx.type === "expense" &&
        Number.isFinite(tx.amountPaise) &&
        tx.amountPaise > 0 &&
        /^\d{4}-\d{2}-\d{2}$/.test(tx.date),
    )
    .slice(0, MAX_ML_RECORDS);
}

export function buildMonthlyExpenseSeries(
  transactions: Transaction[],
): MonthlyExpenseSeries {
  const expenses = buildValidExpenses(transactions);
  const byMonth = new Map<string, number>();
  const categoryMonthly = new Map<
    string,
    { name: string; byMonth: Map<string, number> }
  >();

  for (const tx of expenses) {
    const monthKey = tx.date.slice(0, 7);
    byMonth.set(monthKey, (byMonth.get(monthKey) ?? 0) + tx.amountPaise);

    const catEntry = categoryMonthly.get(tx.categoryId) ?? {
      name: tx.categoryName || "Other",
      byMonth: new Map<string, number>(),
    };
    catEntry.byMonth.set(
      monthKey,
      (catEntry.byMonth.get(monthKey) ?? 0) + tx.amountPaise,
    );
    categoryMonthly.set(tx.categoryId, catEntry);
  }

  const monthKeys = Array.from(byMonth.keys()).sort((a, b) => a.localeCompare(b));
  const totalsPaise = monthKeys.map((k) => byMonth.get(k) ?? 0);

  return { monthKeys, totalsPaise, categoryMonthly };
}

export function nextMonthKey(lastMonthKey: string, step: number): string {
  const [y, m] = lastMonthKey.split("-").map(Number);
  const total = y * 12 + (m - 1) + step;
  const year = Math.floor(total / 12);
  const month = String((total % 12) + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((acc, v) => acc + v, 0) / values.length;
}

export function std(values: number[]): number {
  if (values.length <= 1) return 0;
  const m = mean(values);
  const variance =
    values.reduce((acc, v) => acc + (v - m) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

/**
 * Min-max normalizer fitted strictly on training values to prevent leakage.
 */
export function fitMinMax(trainValues: number[]): { min: number; max: number } {
  const min = Math.min(...trainValues);
  const max = Math.max(...trainValues);
  return { min, max: max === min ? min + 1 : max };
}

export function transformMinMax(
  values: number[],
  scaler: { min: number; max: number },
): number[] {
  return values.map((v) => (v - scaler.min) / (scaler.max - scaler.min));
}

export function inverseMinMax(
  values: number[],
  scaler: { min: number; max: number },
): number[] {
  return values.map((v) => v * (scaler.max - scaler.min) + scaler.min);
}
