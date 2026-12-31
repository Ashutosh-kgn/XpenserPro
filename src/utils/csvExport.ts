import type { Transaction } from "@/types/finance";
import { paiseToRupees } from "./currency";

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

function neutralizeFormulaInjection(value: string): string {
  if (FORMULA_PREFIX.test(value)) {
    return `'${value}`;
  }
  return value;
}

function escapeCsvCell(value: string): string {
  const safe = neutralizeFormulaInjection(value);
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replaceAll('"', '""')}"`;
  }
  return safe;
}

export function buildTransactionsCsv(transactions: Transaction[]): string {
  const header = [
    "Date",
    "Title",
    "Type",
    "Category",
    "Amount (INR)",
    "Payment Method",
    "Account ID",
    "Description",
  ].join(",");

  const rows = transactions.map((tx) =>
    [
      tx.date,
      tx.title,
      tx.type,
      tx.categoryName,
      paiseToRupees(tx.amountPaise).toFixed(2),
      tx.paymentMethod,
      tx.accountId,
      tx.description ?? "",
    ]
      .map((cell) => escapeCsvCell(String(cell)))
      .join(","),
  );

  return [header, ...rows].join("\r\n");
}

export function downloadCsvFile(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
