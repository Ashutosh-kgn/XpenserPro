import { describe, expect, it } from "vitest";
import type { Transaction } from "@/types/finance";
import { buildTransactionsCsv } from "@/utils/csvExport";
import { MAX_AMOUNT_PAISE, rupeesToPaise } from "@/utils/currency";
import { buildValidExpenses } from "@/ml/preprocessing";

describe("XpenserPro security regression checks", () => {
  it("neutralizes spreadsheet formula injection in exported CSV cells", () => {
    const txs: Transaction[] = [
      {
        id: "sec-1",
        title: '=HYPERLINK("https://evil.example","Click")',
        amountPaise: 10000,
        type: "expense",
        categoryId: "other_expense",
        categoryName: "Other",
        date: "2026-12-31",
        paymentMethod: "upi",
        accountId: "acc1",
        description: "+SUM(A1:A10)",
        createdAt: "",
        updatedAt: "",
      },
      {
        id: "sec-2",
        title: "@cmd|' /C calc'!A0",
        amountPaise: 5000,
        type: "expense",
        categoryId: "other_expense",
        categoryName: "Other",
        date: "2026-12-31",
        paymentMethod: "upi",
        accountId: "acc1",
        createdAt: "",
        updatedAt: "",
      },
    ];

    const csv = buildTransactionsCsv(txs);
    expect(csv).toContain(`"'=HYPERLINK(""https://evil.example"",""Click"")"`);
    expect(csv).toContain("'+SUM(A1:A10)");
    expect(csv).toContain("'@cmd|' /C calc'!A0");
  });

  it("rejects out-of-bounds monetary inputs exceeding MAX_AMOUNT_PAISE", () => {
    expect(() => rupeesToPaise(MAX_AMOUNT_PAISE / 100 + 1)).toThrow();
    expect(() => rupeesToPaise(1e15)).toThrow();
    expect(rupeesToPaise(MAX_AMOUNT_PAISE / 100)).toBe(MAX_AMOUNT_PAISE);
  });

  it("caps ML preprocessing volume to guard browser resources", () => {
    const huge: Transaction[] = Array.from({ length: 6000 }, (_, i) => ({
      id: `t-${i}`,
      title: "Expense",
      amountPaise: 1000,
      type: "expense",
      categoryId: "groceries",
      categoryName: "Groceries",
      date: "2026-12-01",
      paymentMethod: "upi",
      accountId: "acc1",
      createdAt: "",
      updatedAt: "",
    }));

    expect(buildValidExpenses(huge)).toHaveLength(5000);
  });
});
