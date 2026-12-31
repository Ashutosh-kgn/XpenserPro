import { describe, expect, it } from "vitest";
import type { Budget, FinancialAccount, SavingsGoal, Transaction } from "@/types/finance";
import {
  computeExpenseBreakdown,
  computeFinancialSummary,
  computeMonthlyCashFlow,
} from "@/utils/analytics";

const baseTx: Transaction[] = [
  {
    id: "1",
    title: "Salary",
    amountPaise: 10000000,
    type: "income",
    categoryId: "salary",
    categoryName: "Salary",
    date: "2026-12-01",
    paymentMethod: "bank_transfer",
    accountId: "acc1",
    createdAt: "",
    updatedAt: "",
  },
  {
    id: "2",
    title: "Rent",
    amountPaise: 2500000,
    type: "expense",
    categoryId: "rent",
    categoryName: "Rent",
    date: "2026-12-02",
    paymentMethod: "upi",
    accountId: "acc1",
    createdAt: "",
    updatedAt: "",
  },
  {
    id: "3",
    title: "Move to Savings",
    amountPaise: 3000000,
    type: "transfer",
    categoryId: "savings",
    categoryName: "Savings",
    date: "2026-12-03",
    paymentMethod: "bank_transfer",
    accountId: "acc1",
    toAccountId: "acc2",
    createdAt: "",
    updatedAt: "",
  },
];

describe("XpenserPro financial analytics engine", () => {
  it("excludes internal transfers from income and expense totals", () => {
    const accounts: FinancialAccount[] = [
      {
        id: "acc1",
        name: "Checking",
        type: "bank",
        openingBalancePaise: 0,
        currentBalancePaise: 4500000,
        createdAt: "",
        updatedAt: "",
      },
      {
        id: "acc2",
        name: "Savings",
        type: "savings",
        openingBalancePaise: 0,
        currentBalancePaise: 3000000,
        createdAt: "",
        updatedAt: "",
      },
    ];
    const budgets: Budget[] = [
      {
        id: "b1",
        name: "Monthly Overall",
        period: "monthly",
        monthKey: "2026-12",
        allocatedPaise: 5000000,
        createdAt: "",
        updatedAt: "",
      },
    ];
    const goals: SavingsGoal[] = [
      {
        id: "g1",
        name: "Emergency",
        targetPaise: 10000000,
        savedPaise: 3000000,
        isCompleted: false,
        createdAt: "",
        updatedAt: "",
      },
    ];

    const summary = computeFinancialSummary({
      transactions: baseTx,
      accounts,
      budgets,
      goals,
      monthKey: "2026-12",
    });

    expect(summary.totalIncomePaise).toBe(10000000);
    expect(summary.totalExpensesPaise).toBe(2500000);
    expect(summary.totalSavingsPaise).toBe(7500000);
    expect(summary.totalBalancePaise).toBe(7500000);
    expect(summary.monthlyBudgetPercent).toBe(50);
    expect(summary.totalGoalPercent).toBe(30);
  });

  it("computes monthly cash flow and expense breakdown cleanly", () => {
    const flow = computeMonthlyCashFlow(baseTx);
    expect(flow).toHaveLength(1);
    expect(flow[0].incomePaise).toBe(10000000);
    expect(flow[0].expensePaise).toBe(2500000);

    const breakdown = computeExpenseBreakdown(baseTx);
    expect(breakdown).toHaveLength(1);
    expect(breakdown[0].categoryId).toBe("rent");
    expect(breakdown[0].percentage).toBe(100);
  });
});
