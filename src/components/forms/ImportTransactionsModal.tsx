"use client";

import * as React from "react";
import { CheckCircle2, FileSpreadsheet, Upload } from "lucide-react";
import {
  Badge,
  Button,
  FieldError,
  Label,
  Modal,
  Select,
} from "@/components/ui";
import type { Category, FinancialAccount, Transaction } from "@/types/finance";
import { formatINR } from "@/utils/currency";
import {
  guessColumnMapping,
  parseSpreadsheetFile,
  validateMappedRows,
  type ColumnMapping,
  type ParsedSpreadsheet,
  type ValidatedImportRow,
} from "@/utils/importParser";
import type { TransactionWriteInput } from "@/services/transactionService";

type Step = "upload" | "map" | "preview" | "summary";

export interface ImportTransactionsModalProps {
  open: boolean;
  onClose: () => void;
  existingTransactions: Transaction[];
  categories: Category[];
  accounts: FinancialAccount[];
  onImportOne: (input: TransactionWriteInput) => Promise<void>;
  onComplete: () => Promise<void>;
}

export function ImportTransactionsModal({
  open,
  onClose,
  existingTransactions,
  categories,
  accounts,
  onImportOne,
  onComplete,
}: ImportTransactionsModalProps) {
  const [step, setStep] = React.useState<Step>("upload");
  const [fileName, setFileName] = React.useState("");
  const [parsed, setParsed] = React.useState<ParsedSpreadsheet | null>(null);
  const [mapping, setMapping] = React.useState<ColumnMapping>({
    title: "",
    amount: "",
    date: "",
    type: "",
    category: "",
    description: "",
  });
  const [accountId, setAccountId] = React.useState(accounts[0]?.id ?? "general");
  const [validated, setValidated] = React.useState<ValidatedImportRow[]>([]);
  const [error, setError] = React.useState<string | null>(null);
  const [importing, setImporting] = React.useState(false);
  const [summary, setSummary] = React.useState<{
    imported: number;
    skippedDuplicates: number;
    invalid: number;
    failedSaves: string[];
  } | null>(null);

  const reset = () => {
    setStep("upload");
    setFileName("");
    setParsed(null);
    setValidated([]);
    setError(null);
    setSummary(null);
    setAccountId(accounts[0]?.id ?? "general");
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const result = await parseSpreadsheetFile(file);
      setFileName(file.name);
      setParsed(result);
      setMapping(guessColumnMapping(result.headers));
      setStep("map");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read file.");
    }
  };

  const handlePreview = () => {
    if (!parsed) return;
    if (!mapping.title || !mapping.amount || !mapping.date) {
      setError("Title, Amount, and Date columns are required.");
      return;
    }
    setError(null);
    const rows = validateMappedRows({
      rows: parsed.rows,
      mapping,
      existingTransactions,
      categories,
      defaultAccountId: accountId,
    });
    setValidated(rows);
    setStep("preview");
  };

  const handleConfirmImport = async () => {
    const validRows = validated.filter((r) => r.status === "valid" && r.payload);
    const duplicateCount = validated.filter((r) => r.status === "duplicate").length;
    const invalidCount = validated.filter((r) => r.status === "invalid").length;

    setImporting(true);
    let imported = 0;
    const failedSaves: string[] = [];

    for (const row of validRows) {
      if (!row.payload) continue;
      try {
        await onImportOne(row.payload);
        imported += 1;
      } catch (err) {
        failedSaves.push(
          `Row ${row.rowIndex}: ${err instanceof Error ? err.message : "Save failed"}`,
        );
      }
    }

    setSummary({
      imported,
      skippedDuplicates: duplicateCount,
      invalid: invalidCount,
      failedSaves,
    });
    setImporting(false);
    setStep("summary");
    await onComplete();
  };

  const validCount = validated.filter((r) => r.status === "valid").length;
  const dupCount = validated.filter((r) => r.status === "duplicate").length;
  const invCount = validated.filter((r) => r.status === "invalid").length;

  const headerOptions = [
    { label: "— Not mapped —", value: "" },
    ...(parsed?.headers.map((h) => ({ label: h, value: h })) ?? []),
  ];

  const accountOptions =
    accounts.length > 0
      ? accounts.map((a) => ({ label: a.name, value: a.id }))
      : [{ label: "General Ledger (Default)", value: "general" }];

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Import CSV / Excel"
      description="Upload, map columns, preview validation & duplicates, then confirm."
      className="max-w-2xl"
    >
      {step === "upload" ? (
        <div className="space-y-4">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface-muted/40 px-6 py-10 text-center hover:border-muted-foreground/40 transition-colors">
            <FileSpreadsheet className="h-8 w-8 text-income" aria-hidden="true" />
            <span className="mt-3 text-sm font-medium text-foreground">
              Choose a .csv or .xlsx file
            </span>
            <span className="mt-1 text-xs text-muted-foreground">
              Maximum size 5 MB · First worksheet is read automatically
            </span>
            <input
              type="file"
              accept=".csv,.xlsx"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>
          <FieldError message={error ?? undefined} />
          <div className="flex justify-end">
            <Button variant="outline" size="sm" onClick={handleClose}>
              Cancel
            </Button>
          </div>
        </div>
      ) : null}

      {step === "map" && parsed ? (
        <div className="space-y-4">
          <p className="text-xs text-muted-foreground">
            Loaded <span className="font-mono text-foreground">{fileName}</span> (
            {parsed.rows.length} rows). Match columns to XpenserPro fields:
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(
              [
                ["title", "Title *"],
                ["amount", "Amount (INR) *"],
                ["date", "Date *"],
                ["type", "Type (income/expense)"],
                ["category", "Category"],
                ["description", "Description / Notes"],
              ] as [keyof ColumnMapping, string][]
            ).map(([key, label]) => (
              <div key={key} className="space-y-1">
                <Label htmlFor={`map-${key}`}>{label}</Label>
                <Select
                  id={`map-${key}`}
                  value={mapping[key]}
                  onChange={(e) =>
                    setMapping((prev) => ({ ...prev, [key]: e.target.value }))
                  }
                  options={headerOptions}
                />
              </div>
            ))}
          </div>

          <div className="space-y-1">
            <Label htmlFor="map-account">Default Account</Label>
            <Select
              id="map-account"
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              options={accountOptions}
            />
          </div>

          <FieldError message={error ?? undefined} />

          <div className="flex justify-between border-t border-border pt-4">
            <Button variant="outline" size="sm" onClick={reset}>
              Back
            </Button>
            <Button size="sm" onClick={handlePreview}>
              Validate &amp; Preview
            </Button>
          </div>
        </div>
      ) : null}

      {step === "preview" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Badge variant="income">{validCount} Valid</Badge>
            <Badge variant="gold">{dupCount} Duplicate (skipped)</Badge>
            <Badge variant="expense">{invCount} Invalid (skipped)</Badge>
          </div>

          <div className="max-h-64 overflow-y-auto rounded-lg border border-border">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-surface-muted font-mono text-[11px] text-muted-foreground">
                <tr>
                  <th className="px-3 py-2">Row</th>
                  <th className="px-3 py-2">Title</th>
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2 text-right">Amount</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {validated.slice(0, 50).map((row) => (
                  <tr key={row.rowIndex}>
                    <td className="px-3 py-2 font-mono text-muted-foreground">
                      {row.rowIndex}
                    </td>
                    <td className="px-3 py-2 max-w-[160px] truncate text-foreground">
                      {row.rawTitle || "—"}
                    </td>
                    <td className="px-3 py-2 font-mono text-muted-foreground">
                      {row.rawDate || "—"}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      {row.payload
                        ? formatINR(row.payload.amountPaise)
                        : row.rawAmount || "—"}
                    </td>
                    <td className="px-3 py-2">
                      {row.status === "valid" ? (
                        <Badge variant="income">Valid</Badge>
                      ) : row.status === "duplicate" ? (
                        <Badge variant="gold" title={row.reason}>
                          Duplicate
                        </Badge>
                      ) : (
                        <Badge variant="expense" title={row.reason}>
                          {row.reason || "Invalid"}
                        </Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-between border-t border-border pt-4">
            <Button variant="outline" size="sm" onClick={() => setStep("map")} disabled={importing}>
              Back to Mapping
            </Button>
            <Button
              size="sm"
              variant="income"
              isLoading={importing}
              disabled={validCount === 0}
              onClick={handleConfirmImport}
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Import {validCount} Valid Record{validCount === 1 ? "" : "s"}
            </Button>
          </div>
        </div>
      ) : null}

      {step === "summary" && summary ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-income/30 bg-income/10 p-4">
            <CheckCircle2 className="mt-0.5 h-5 w-5 text-income" aria-hidden="true" />
            <div className="text-xs leading-relaxed">
              <p className="font-semibold text-foreground">Import complete</p>
              <p className="mt-1 text-muted-foreground">
                Imported: <strong className="text-foreground">{summary.imported}</strong> ·
                Skipped duplicates: <strong className="text-foreground">{summary.skippedDuplicates}</strong> ·
                Invalid rows: <strong className="text-foreground">{summary.invalid}</strong>
              </p>
            </div>
          </div>

          {summary.failedSaves.length > 0 ? (
            <div className="rounded-lg border border-expense/30 bg-expense/10 p-3 text-xs text-expense space-y-1">
              <p className="font-semibold">Some rows failed to save:</p>
              <ul className="list-disc pl-4 space-y-0.5">
                {summary.failedSaves.map((msg) => (
                  <li key={msg}>{msg}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="flex justify-end border-t border-border pt-4">
            <Button size="sm" onClick={handleClose}>
              Done
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
