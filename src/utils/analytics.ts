import type {
  Budget,
  FinancialAccount,
  SavingsGoal,
  Transaction,
} from "@/types/finance";
import { paiseToRupees, safePercentage } from "./currency";

export type DateRangeKey = "30d" | "90d" | "ytd" | "all";

export interface FinancialSummary {
  totalBalancePaise: number;
  totalIncomePaise: number;
  totalExpensesPaise: number;
  totalSavingsPaise: number;
  monthlyBudgetAllocatedPaise: number;
  monthlyBudgetSpentPaise: number;
  monthlyBudgetPercent: number;
  totalGoalTargetPaise: number;
  totalGoalSavedPaise: number;
  totalGoalPercent: number;
}

export interface MonthlyCashFlowPoint {
  monthKey: string; // YYYY-MM
  label: string; // e.g. Dec 26
  incomePaise: number;
  expensePaise: number;
  incomeRupees: number;
  expenseRupees: number;
  netRupees: number;
}

export interface CategoryBreakdownItem {
  categoryId: string;
  categoryName: string;
  amountPaise: number;
  amountRupees: number;
  percentage: number;
}

function getCutoffDateIso(range: DateRangeKey): string | null {
  if (range === "all") return null;
  const now = new Date();
  if (range === "ytd") {
    return `${now.getFullYear()}-01-01`;
  }
  const days = range === "30d" ? 30 : 90;
  const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  return cutoff.toISOString().slice(0, 10);
}

export function filterTransactionsByRange(
  transactions: Transaction[],
  range: DateRangeKey,
): Transaction[] {
  const cutoff = getCutoffDateIso(range);
  if (!cutoff) return transactions;
  return transactions.filter((tx) => tx.date >= cutoff);
}

export function getCurrentMonthKey(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${now.getFullYear()}-${month}`;
}

/**
 * Computes exact integer-paise summary metrics.
 * Internal transfers (`type === "transfer"`) are excluded from income and
 * expenses to prevent double-counting money moved between own accounts.
 */
export function computeFinancialSummary(input: {
  transactions: Transaction[];
  accounts: FinancialAccount[];
  budgets: Budget[];
  goals: SavingsGoal[];
  monthKey?: string;
}): FinancialSummary {
  const activeMonth = input.monthKey ?? getCurrentMonthKey();

  let totalIncomePaise = 0;
  let totalExpensesPaise = 0;
  let monthlyExpensePaise = 0;

  for (const tx of input.transactions) {
    if (tx.type === "income") {
      totalIncomePaise += tx.amountPaise;
    } else if (tx.type === "expense") {
      totalExpensesPaise += tx.amountPaise;
      if (tx.date.startsWith(activeMonth)) {
        monthlyExpensePaise += tx.amountPaise;
      }
    }
  }

  const totalBalancePaise =
    input.accounts.length > 0
      ? input.accounts.reduce((sum, acc) => sum + acc.currentBalancePaise, 0)
      : totalIncomePaise - totalExpensesPaise;

  const totalSavingsPaise = totalIncomePaise - totalExpensesPaise;

  const monthlyBudgets = input.budgets.filter(
    (b) => b.period === "monthly" && b.monthKey === activeMonth,
  );
  const monthlyBudgetAllocatedPaise = monthlyBudgets.reduce(
    (sum, b) => sum + b.allocatedPaise,
    0,
  );
  const monthlyBudgetPercent = safePercentage(
    monthlyExpensePaise,
    monthlyBudgetAllocatedPaise,
  );

  const totalGoalTargetPaise = input.goals.reduce(
    (sum, g) => sum + g.targetPaise,
    0,
  );
  const totalGoalSavedPaise = input.goals.reduce(
    (sum, g) => sum + g.savedPaise,
    0,
  );
  const totalGoalPercent = safePercentage(
    totalGoalSavedPaise,
    totalGoalTargetPaise,
  );

  return {
    totalBalancePaise,
    totalIncomePaise,
    totalExpensesPaise,
    totalSavingsPaise,
    monthlyBudgetAllocatedPaise,
    monthlyBudgetSpentPaise: monthlyExpensePaise,
    monthlyBudgetPercent,
    totalGoalTargetPaise,
    totalGoalSavedPaise,
    totalGoalPercent,
  };
}

export function computeMonthlyCashFlow(
  transactions: Transaction[],
): MonthlyCashFlowPoint[] {
  const buckets = new Map<string, { incomePaise: number; expensePaise: number }>();

  for (const tx of transactions) {
    if (tx.type === "transfer") continue;
    const monthKey = tx.date.slice(0, 7);
    const existing = buckets.get(monthKey) ?? { incomePaise: 0, expensePaise: 0 };
    if (tx.type === "income") {
      existing.incomePaise += tx.amountPaise;
    } else {
      existing.expensePaise += tx.amountPaise;
    }
    buckets.set(monthKey, existing);
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-12)
    .map(([monthKey, totals]) => {
      const [year, month] = monthKey.split("-");
      const date = new Date(Number(year), Number(month) - 1, 1);
      const label = date.toLocaleDateString("en-IN", {
        month: "short",
        year: "2-digit",
      });
      return {
        monthKey,
        label,
        incomePaise: totals.incomePaise,
        expensePaise: totals.expensePaise,
        incomeRupees: paiseToRupees(totals.incomePaise),
        expenseRupees: paiseToRupees(totals.expensePaise),
        netRupees: paiseToRupees(totals.incomePaise - totals.expensePaise),
      };
    });
}

export function computeExpenseBreakdown(
  transactions: Transaction[],
): CategoryBreakdownItem[] {
  const totals = new Map<string, { name: string; amountPaise: number }>();
  let grandTotalPaise = 0;

  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    grandTotalPaise += tx.amountPaise;
    const current = totals.get(tx.categoryId) ?? {
      name: tx.categoryName || "Other",
      amountPaise: 0,
    };
    current.amountPaise += tx.amountPaise;
    totals.set(tx.categoryId, current);
  }

  return Array.from(totals.entries())
    .map(([categoryId, data]) => ({
      categoryId,
      categoryName: data.name,
      amountPaise: data.amountPaise,
      amountRupees: paiseToRupees(data.amountPaise),
      percentage: safePercentage(data.amountPaise, grandTotalPaise),
    }))
    .sort((a, b) => b.amountPaise - a.amountPaise);
}
