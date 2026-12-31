import { describe, expect, it } from "vitest";
import { DEFAULT_CATEGORIES } from "@/utils/defaultCategories";
import { buildTransactionsCsv } from "@/utils/csvExport";
import { guessColumnMapping, validateMappedRows } from "@/utils/importParser";
import type { Transaction } from "@/types/finance";

describe("CSV export & spreadsheet import validation", () => {
  it("escapes commas and quotes cleanly in RFC-4180 CSV export", () => {
    const tx: Transaction = {
      id: "1",
      title: 'Coffee, "Latte"',
      amountPaise: 25050,
      type: "expense",
      categoryId: "coffee",
      categoryName: "Coffee",
      date: "2026-12-05",
      paymentMethod: "upi",
      accountId: "general",
      createdAt: "",
      updatedAt: "",
    };
    const csv = buildTransactionsCsv([tx]);
    expect(csv).toContain('"Coffee, ""Latte"""');
    expect(csv).toContain("250.50");
  });

  it("auto-maps common spreadsheet headers", () => {
    const mapping = guessColumnMapping(["Date", "Narration", "Amount (INR)", "Category", "Type"]);
    expect(mapping.date).toBe("Date");
    expect(mapping.title).toBe("Narration");
    expect(mapping.amount).toBe("Amount (INR)");
    expect(mapping.category).toBe("Category");
    expect(mapping.type).toBe("Type");
  });

  it("validates rows, parses DD/MM/YYYY, detects duplicates, and rejects bad rows", () => {
    const existing: Transaction[] = [
      {
        id: "e1",
        title: "Metro Card",
        amountPaise: 50000,
        type: "expense",
        categoryId: "transportation",
        categoryName: "Transportation",
        date: "2026-12-04",
        paymentMethod: "upi",
        accountId: "general",
        createdAt: "",
        updatedAt: "",
      },
    ];

    const result = validateMappedRows({
      rows: [
        { Date: "04/12/2026", Title: "Metro Card", Amount: "500", Type: "expense", Category: "Transportation" },
        { Date: "05/12/2026", Title: "Freelance Invoice", Amount: "15000", Type: "income", Category: "Freelance" },
        { Date: "bad-date", Title: "Broken Row", Amount: "100", Type: "expense", Category: "Other" },
      ],
      mapping: {
        date: "Date",
        title: "Title",
        amount: "Amount",
        type: "Type",
        category: "Category",
        description: "",
      },
      existingTransactions: existing,
      categories: DEFAULT_CATEGORIES,
      defaultAccountId: "general",
    });

    expect(result[0].status).toBe("duplicate");
    expect(result[1].status).toBe("valid");
    expect(result[1].payload?.date).toBe("2026-12-05");
    expect(result[1].payload?.amountPaise).toBe(1500000);
    expect(result[2].status).toBe("invalid");
  });
});
