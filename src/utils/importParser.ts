import Papa from "papaparse";
import { readSheet } from "read-excel-file/browser";
import type { Category, Transaction, TransactionType } from "@/types/finance";
import { rupeesToPaise } from "./currency";
import type { TransactionWriteInput } from "@/services/transactionService";

const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
const MAX_IMPORT_ROWS = 5000;
const ALLOWED_EXTENSIONS = [".csv", ".xlsx"];
const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function safeHeader(header: string): boolean {
  return header.length > 0 && !UNSAFE_KEYS.has(header.toLowerCase());
}

export interface ParsedSpreadsheet {
  headers: string[];
  rows: Record<string, string>[];
}

export interface ColumnMapping {
  title: string;
  amount: string;
  date: string;
  type: string;
  category: string;
  description: string;
}

export interface ValidatedImportRow {
  rowIndex: number;
  status: "valid" | "duplicate" | "invalid";
  reason?: string;
  payload?: TransactionWriteInput;
  rawTitle: string;
  rawAmount: string;
  rawDate: string;
}

function cellToString(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).trim();
}

export async function parseSpreadsheetFile(
  file: File,
): Promise<ParsedSpreadsheet> {
  const lower = file.name.toLowerCase();
  if (!ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
    throw new Error("Only .csv or .xlsx files are supported.");
  }
  if (file.size === 0) {
    throw new Error("The selected file is empty.");
  }
  if (file.size > MAX_IMPORT_BYTES) {
    throw new Error("Import file must be 5 MB or smaller.");
  }

  if (lower.endsWith(".csv")) {
    const text = await file.text();
    const result = Papa.parse<Record<string, unknown>>(text, {
      header: true,
      skipEmptyLines: true,
    });
    if (result.errors.length > 0 && result.data.length === 0) {
      throw new Error(result.errors[0].message || "Failed to parse CSV file.");
    }
    const headers = (result.meta.fields ?? []).filter(safeHeader);
    if (headers.length === 0 || result.data.length === 0) {
      throw new Error("No data rows found in the CSV file.");
    }
    if (result.data.length > MAX_IMPORT_ROWS) {
      throw new Error(`Import exceeds the maximum of ${MAX_IMPORT_ROWS} rows per file.`);
    }
    const rows = result.data.map((obj) => {
      const normalized: Record<string, string> = {};
      for (const h of headers) {
        normalized[h] = cellToString(obj[h]);
      }
      return normalized;
    });
    return { headers, rows };
  }

  const sheetData = await readSheet(file);
  if (sheetData.length < 2) {
    throw new Error("No data rows found in the Excel worksheet.");
  }
  const rawHeaders = sheetData[0].map((cell) => cellToString(cell));
  const dataRows = sheetData
    .slice(1)
    .filter((row) => row.some((cell) => cellToString(cell) !== ""));
  if (dataRows.length > MAX_IMPORT_ROWS) {
    throw new Error(`Import exceeds the maximum of ${MAX_IMPORT_ROWS} rows per file.`);
  }
  const rows = dataRows.map((row) => {
    const normalized: Record<string, string> = {};
    rawHeaders.forEach((h, idx) => {
      if (safeHeader(h)) {
        normalized[h] = cellToString(row[idx]);
      }
    });
    return normalized;
  });

  if (rows.length === 0) {
    throw new Error("No data rows found in the Excel worksheet.");
  }

  return { headers: rawHeaders.filter(safeHeader), rows };
}

export function guessColumnMapping(headers: string[]): ColumnMapping {
  const find = (patterns: string[]) =>
    headers.find((h) => patterns.some((p) => h.toLowerCase().includes(p))) ?? "";

  return {
    title: find(["title", "name", "merchant", "narration", "memo", "particular"]),
    amount: find(["amount", "inr", "value", "debit", "price", "total"]),
    date: find(["date", "day", "time"]),
    type: find(["type", "dr/cr", "direction", "kind"]),
    category: find(["category", "group", "tag"]),
    description: find(["desc", "note", "remark", "detail"]),
  };
}

function normalizeDate(raw: string): string | null {
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;

  // Handle DD/MM/YYYY or DD-MM-YYYY common in Indian bank statements
  const dmy = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    const [, day, month, year] = dmy;
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return null;
}

function normalizeType(raw: string): TransactionType {
  const lower = raw.toLowerCase();
  if (lower.includes("inc") || lower.includes("cr") || lower.includes("salary")) {
    return "income";
  }
  if (lower.includes("trans")) {
    return "transfer";
  }
  return "expense";
}

function fingerprint(date: string, amountPaise: number, title: string): string {
  return `${date}|${amountPaise}|${title.trim().toLowerCase()}`;
}

export function validateMappedRows(input: {
  rows: Record<string, string>[];
  mapping: ColumnMapping;
  existingTransactions: Transaction[];
  categories: Category[];
  defaultAccountId: string;
}): ValidatedImportRow[] {
  const seen = new Set(
    input.existingTransactions.map((tx) =>
      fingerprint(tx.date, tx.amountPaise, tx.title),
    ),
  );

  return input.rows.map((row, idx) => {
    const rawTitle = input.mapping.title ? row[input.mapping.title] ?? "" : "";
    const rawAmount = input.mapping.amount ? row[input.mapping.amount] ?? "" : "";
    const rawDate = input.mapping.date ? row[input.mapping.date] ?? "" : "";
    const rawType = input.mapping.type ? row[input.mapping.type] ?? "" : "";
    const rawCategory = input.mapping.category ? row[input.mapping.category] ?? "" : "";
    const rawDesc = input.mapping.description ? row[input.mapping.description] ?? "" : "";

    if (!rawTitle.trim()) {
      return {
        rowIndex: idx + 2,
        status: "invalid",
        reason: "Missing title",
        rawTitle,
        rawAmount,
        rawDate,
      };
    }

    const normalizedDate = normalizeDate(rawDate);
    if (!normalizedDate) {
      return {
        rowIndex: idx + 2,
        status: "invalid",
        reason: "Invalid date format",
        rawTitle,
        rawAmount,
        rawDate,
      };
    }

    let amountPaise: number;
    try {
      const cleaned = rawAmount.replaceAll("₹", "").replaceAll(",", "").trim();
      const numeric = Number(cleaned);
      if (!Number.isFinite(numeric) || numeric === 0) throw new Error();
      amountPaise = rupeesToPaise(Math.abs(numeric));
    } catch {
      return {
        rowIndex: idx + 2,
        status: "invalid",
        reason: "Invalid or zero amount",
        rawTitle,
        rawAmount,
        rawDate,
      };
    }

    const type: TransactionType = rawType
      ? normalizeType(rawType)
      : rawAmount.trim().startsWith("-")
        ? "expense"
        : "expense";

    const key = fingerprint(normalizedDate, amountPaise, rawTitle);
    if (seen.has(key)) {
      return {
        rowIndex: idx + 2,
        status: "duplicate",
        reason: "Matches existing or earlier row (date, amount, title)",
        rawTitle,
        rawAmount,
        rawDate: normalizedDate,
      };
    }
    seen.add(key);

    const matchedCat = input.categories.find(
      (c) =>
        c.name.toLowerCase() === rawCategory.toLowerCase() ||
        c.id.toLowerCase() === rawCategory.toLowerCase(),
    );
    const fallbackCat =
      input.categories.find((c) => c.type === type) ?? input.categories[0];

    return {
      rowIndex: idx + 2,
      status: "valid",
      rawTitle,
      rawAmount,
      rawDate: normalizedDate,
      payload: {
        title: rawTitle.slice(0, 160),
        amountPaise,
        type,
        categoryId: matchedCat?.id ?? fallbackCat?.id ?? "other_expense",
        categoryName: matchedCat?.name ?? fallbackCat?.name ?? "Other",
        date: normalizedDate,
        paymentMethod: "other",
        accountId: input.defaultAccountId,
        ...(rawDesc ? { description: rawDesc.slice(0, 500) } : {}),
      },
    };
  });
}
