import { describe, expect, it } from "vitest";
import type { Transaction } from "@/types/finance";
import {
  buildMonthlyExpenseSeries,
  fitMinMax,
  inverseMinMax,
  nextMonthKey,
  transformMinMax,
} from "@/ml/preprocessing";

describe("XpenserPro TF.js ML preprocessing", () => {
  it("excludes internal transfers and invalid entries from expense series", () => {
    const txs: Transaction[] = [
      {
        id: "1",
        title: "Rent",
        amountPaise: 2500000,
        type: "expense",
        categoryId: "rent",
        categoryName: "Rent",
        date: "2026-10-01",
        paymentMethod: "upi",
        accountId: "a1",
        createdAt: "",
        updatedAt: "",
      },
      {
        id: "2",
        title: "Savings transfer",
        amountPaise: 5000000,
        type: "transfer",
        categoryId: "savings",
        categoryName: "Savings",
        date: "2026-10-02",
        paymentMethod: "bank_transfer",
        accountId: "a1",
        toAccountId: "a2",
        createdAt: "",
        updatedAt: "",
      },
      {
        id: "3",
        title: "Salary",
        amountPaise: 10000000,
        type: "income",
        categoryId: "salary",
        categoryName: "Salary",
        date: "2026-10-01",
        paymentMethod: "bank_transfer",
        accountId: "a1",
        createdAt: "",
        updatedAt: "",
      },
    ];

    const series = buildMonthlyExpenseSeries(txs);
    expect(series.monthKeys).toEqual(["2026-10"]);
    expect(series.totalsPaise).toEqual([2500000]);
  });

  it("normalizes and inverts cleanly without zero-division", () => {
    const scaler = fitMinMax([100, 100]);
    const norm = transformMinMax([100, 100], scaler);
    expect(norm).toEqual([0, 0]);
    expect(inverseMinMax(norm, scaler)).toEqual([100, 100]);
  });

  it("wraps month keys cleanly across year boundaries", () => {
    expect(nextMonthKey("2026-12", 1)).toBe("2027-01");
    expect(nextMonthKey("2026-11", 3)).toBe("2027-02");
  });
});
