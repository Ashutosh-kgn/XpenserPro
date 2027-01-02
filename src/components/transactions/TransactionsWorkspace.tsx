"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  Download,
  FileText,
  Mail,
  Pencil,
  Plus,
  ReceiptText,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { ImportTransactionsModal } from "@/components/forms/ImportTransactionsModal";
import { TransactionModal } from "@/components/forms/TransactionModal";
import { buildTransactionsCsv, downloadCsvFile } from "@/utils/csvExport";
import { exportTransactionsToPdf } from "@/utils/pdfExport";
import { useAuth } from "@/components/providers/AuthProvider";
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  Select,
  Skeleton,
  useToast,
} from "@/components/ui";
import {
  createCustomCategory,
  createTransaction,
  deleteTransaction,
  listAccounts,
  listCategories,
  listTransactions,
  updateTransaction,
  type TransactionWriteInput,
} from "@/services/transactionService";
import type {
  Category,
  FinancialAccount,
  Transaction,
  TransactionType,
} from "@/types/finance";
import { formatINR } from "@/utils/currency";
import { cn } from "@/utils/cn";

type SortKey = "date_desc" | "date_asc" | "amount_desc" | "amount_asc";

export function TransactionsWorkspace() {
  const { user } = useAuth();
  const { notify } = useToast();
  const searchParams = useSearchParams();

  const [transactions, setTransactions] = React.useState<Transaction[]>([]);
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [accounts, setAccounts] = React.useState<FinancialAccount[]>([]);
  const [loading, setLoading] = React.useState(true);

  const [queryText, setQueryText] = React.useState(searchParams.get("q") ?? "");
  const [typeFilter, setTypeFilter] = React.useState<"all" | TransactionType>("all");
  const [categoryFilter, setCategoryFilter] = React.useState("all");
  const [sortBy, setSortBy] = React.useState<SortKey>("date_desc");

  const [modalOpen, setModalOpen] = React.useState(searchParams.get("new") === "1");
  const [importOpen, setImportOpen] = React.useState(false);
  const [editingTx, setEditingTx] = React.useState<Transaction | null>(null);
  const [viewingTx, setViewingTx] = React.useState<Transaction | null>(null);
  const [deletingTx, setDeletingTx] = React.useState<Transaction | null>(null);
  const [deletingBusy, setDeletingBusy] = React.useState(false);

  const reload = React.useCallback(async () => {
    if (!user) return;
    try {
      const [txList, catList, accList] = await Promise.all([
        listTransactions(user.uid),
        listCategories(user.uid),
        listAccounts(user.uid),
      ]);
      setTransactions(txList);
      setCategories(catList);
      setAccounts(accList);
    } catch {
      notify({
        title: "Failed to load transactions",
        description: "Check your Firestore connection and rules.",
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [user, notify]);

  React.useEffect(() => {
    if (!user) return;
    let active = true;

    Promise.all([
      listTransactions(user.uid),
      listCategories(user.uid),
      listAccounts(user.uid),
    ])
      .then(([txList, catList, accList]) => {
        if (!active) return;
        setTransactions(txList);
        setCategories(catList);
        setAccounts(accList);
      })
      .catch(() => {
        if (!active) return;
        notify({
          title: "Failed to load transactions",
          description: "Check your Firestore connection and rules.",
          variant: "error",
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user, notify]);

  const filtered = React.useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const list = transactions.filter((tx) => {
      if (typeFilter !== "all" && tx.type !== typeFilter) return false;
      if (categoryFilter !== "all" && tx.categoryId !== categoryFilter) return false;
      if (q) {
        const hay = `${tx.title} ${tx.categoryName} ${tx.description ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case "date_asc":
          return a.date.localeCompare(b.date);
        case "amount_desc":
          return b.amountPaise - a.amountPaise;
        case "amount_asc":
          return a.amountPaise - b.amountPaise;
        default:
          return b.date.localeCompare(a.date);
      }
    });
  }, [transactions, queryText, typeFilter, categoryFilter, sortBy]);

  const totals = React.useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of filtered) {
      if (tx.type === "income") income += tx.amountPaise;
      if (tx.type === "expense") expense += tx.amountPaise;
    }
    return { income, expense };
  }, [filtered]);

  const handleSave = async (input: TransactionWriteInput, existing?: Transaction) => {
    if (!user) return;
    if (existing) {
      await updateTransaction(user.uid, existing, input);
      notify({ title: "Transaction updated", variant: "success" });
    } else {
      await createTransaction(user.uid, input);
      notify({ title: "Transaction added", variant: "success" });
    }
    await reload();
  };

  const handleCreateCategory = async (input: {
    name: string;
    type: TransactionType;
  }): Promise<Category> => {
    if (!user) throw new Error("Sign in required.");
    const created = await createCustomCategory(user.uid, input);
    setCategories((prev) => [...prev, created]);
    notify({ title: `Category "${created.name}" created`, variant: "success" });
    return created;
  };

  const handleConfirmDelete = async () => {
    if (!user || !deletingTx) return;
    setDeletingBusy(true);
    try {
      await deleteTransaction(user.uid, deletingTx);
      notify({ title: "Transaction deleted", variant: "info" });
      setDeletingTx(null);
      await reload();
    } catch {
      notify({ title: "Could not delete transaction", variant: "error" });
    } finally {
      setDeletingBusy(false);
    }
  };

  const handleExportPdf = () => {
    const ok = exportTransactionsToPdf(filtered, {
      userEmail: user?.email ?? undefined,
      title: "XpenserPro Transaction Statement",
    });
    if (ok) {
      notify({
        title: "Print / Save as PDF window opened",
        description: 'Choose "Save as PDF" as your destination.',
        variant: "success",
      });
    } else {
      notify({
        title: "Pop-up blocked",
        description: "Allow pop-ups for this site to export a PDF statement.",
        variant: "error",
      });
    }
  };

  const handleExportEmail = async () => {
    if (!user?.email) {
      notify({
        title: "No registered email found",
        description: "Sign in with an account that has a verified email address.",
        variant: "error",
      });
      return;
    }

    const csvContent = buildTransactionsCsv(filtered);
    let incomePaise = 0;
    let expensePaise = 0;
    for (const tx of filtered) {
      if (tx.type === "income") incomePaise += tx.amountPaise;
      if (tx.type === "expense") expensePaise += tx.amountPaise;
    }
    const summaryText = [
      `XpenserPro Transaction Export`,
      `Account: ${user.email}`,
      `Total records: ${filtered.length}`,
      `Total Income: ${formatINR(incomePaise)}`,
      `Total Expenses: ${formatINR(expensePaise)}`,
      `Net Cash Flow: ${formatINR(incomePaise - expensePaise)}`,
    ].join("\n");

    try {
      const response = await fetch("/api/export-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: user.email,
          subject: "Your XpenserPro Transaction Export",
          csvContent,
          summaryText,
          filename: "XpenserPro-transactions.csv",
        }),
      });
      const data = (await response.json()) as { sent?: boolean; reason?: string };
      if (response.ok && data.sent) {
        notify({
          title: `Export emailed to ${user.email}`,
          variant: "success",
        });
        return;
      }

      // Honest fallback when RESEND_API_KEY is not configured on the server
      downloadCsvFile("XpenserPro-transactions.csv", csvContent);
      const mailto = `mailto:${encodeURIComponent(user.email)}?subject=${encodeURIComponent("XpenserPro Transaction Export")}&body=${encodeURIComponent(`${summaryText}\n\nNote: Attach the downloaded XpenserPro-transactions.csv file.`)}`;
      window.location.href = mailto;
      notify({
        title: "Email draft prepared & CSV downloaded",
        description:
          "Server email sending needs RESEND_API_KEY configured; attach the downloaded CSV to the opened email draft.",
        variant: "info",
      });
    } catch {
      notify({
        title: "Could not send export email",
        description: "Try exporting CSV or PDF directly.",
        variant: "error",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Transactions
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Full ledger of income, expenses, and internal transfers.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setImportOpen(true)}
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Import
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={filtered.length === 0}
            onClick={() => {
              downloadCsvFile("XpenserPro-transactions.csv", buildTransactionsCsv(filtered));
              notify({ title: "Transactions exported to CSV", variant: "success" });
            }}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={filtered.length === 0}
            onClick={handleExportPdf}
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Export PDF
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={filtered.length === 0}
            onClick={handleExportEmail}
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            Email Export
          </Button>
          <Button
            variant="income"
            size="sm"
            onClick={() => {
              setEditingTx(null);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Transaction
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            aria-label="Filter transactions by text"
            placeholder="Search title, category..."
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            className="pl-8"
          />
        </div>

        <Select
          aria-label="Filter by type"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as "all" | TransactionType)}
          options={[
            { label: "All Types", value: "all" },
            { label: "Income", value: "income" },
            { label: "Expense", value: "expense" },
            { label: "Transfer", value: "transfer" },
          ]}
        />

        <Select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          options={[
            { label: "All Categories", value: "all" },
            ...categories.map((c) => ({ label: c.name, value: c.id })),
          ]}
        />

        <Select
          aria-label="Sort transactions"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortKey)}
          options={[
            { label: "Newest first", value: "date_desc" },
            { label: "Oldest first", value: "date_asc" },
            { label: "Highest amount", value: "amount_desc" },
            { label: "Lowest amount", value: "amount_asc" },
          ]}
        />
      </div>

      {/* Summary ribbon */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-xs">
        <span className="font-mono text-muted-foreground">
          Showing {filtered.length} record{filtered.length === 1 ? "" : "s"}
        </span>
        <span className="text-border">|</span>
        <span className="font-mono tabular-nums text-income">
          Income: {formatINR(totals.income)}
        </span>
        <span className="font-mono tabular-nums text-expense">
          Expenses: {formatINR(totals.expense)}
        </span>
      </div>

      {/* List / Table */}
      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-14 w-full rounded-lg" />
          <Skeleton className="h-14 w-full rounded-lg" />
          <Skeleton className="h-14 w-full rounded-lg" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<ReceiptText className="h-5 w-5" aria-hidden="true" />}
          title="No matching transactions"
          description={
            transactions.length === 0
              ? "Start your ledger by adding your first income, expense, or transfer."
              : "Adjust your search or filters to see more results."
          }
          action={
            transactions.length === 0 ? (
              <Button
                size="sm"
                variant="income"
                onClick={() => {
                  setEditingTx(null);
                  setModalOpen(true);
                }}
              >
                Add First Transaction
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-muted/50 text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-3">Transaction</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((tx) => (
                <tr key={tx.id} className="hover:bg-surface-muted/40 transition-colors">
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => setViewingTx(tx)}
                      className="text-left font-medium text-foreground hover:underline cursor-pointer"
                    >
                      {tx.title}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={
                        tx.type === "income"
                          ? "income"
                          : tx.type === "expense"
                            ? "expense"
                            : "info"
                      }
                    >
                      {tx.categoryName}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                    {tx.date}
                  </td>
                  <td className="px-4 py-3 text-xs capitalize text-muted-foreground">
                    {tx.paymentMethod.replace("_", " ")}
                  </td>
                  <td
                    className={cn(
                      "px-4 py-3 text-right font-mono text-xs font-medium tabular-nums",
                      tx.type === "income"
                        ? "text-income"
                        : tx.type === "expense"
                          ? "text-expense"
                          : "text-info",
                    )}
                  >
                    {tx.type === "income" ? "+" : tx.type === "expense" ? "−" : "⇄"}
                    {formatINR(tx.amountPaise)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        aria-label={`Edit ${tx.title}`}
                        onClick={() => {
                          setEditingTx(tx);
                          setModalOpen(true);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-expense"
                        aria-label={`Delete ${tx.title}`}
                        onClick={() => setDeletingTx(tx)}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <TransactionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSave}
        onCreateCategory={handleCreateCategory}
        categories={categories}
        accounts={accounts}
        initialTransaction={editingTx}
      />

      <ImportTransactionsModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        existingTransactions={transactions}
        categories={categories}
        accounts={accounts}
        onImportOne={async (input) => {
          if (!user) throw new Error("Sign in required.");
          await createTransaction(user.uid, input);
        }}
        onComplete={reload}
      />

      <Modal
        open={Boolean(viewingTx)}
        onClose={() => setViewingTx(null)}
        title={viewingTx?.title ?? "Transaction details"}
        description={viewingTx ? `${viewingTx.type.toUpperCase()} · ${viewingTx.date}` : undefined}
      >
        {viewingTx ? (
          <dl className="space-y-2.5 text-xs">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Amount</dt>
              <dd className="font-mono font-semibold tabular-nums text-foreground">
                {formatINR(viewingTx.amountPaise)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Category</dt>
              <dd className="text-foreground">{viewingTx.categoryName}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Payment Method</dt>
              <dd className="capitalize text-foreground">
                {viewingTx.paymentMethod.replace("_", " ")}
              </dd>
            </div>
            {viewingTx.description ? (
              <div className="border-t border-border pt-2.5">
                <dt className="mb-1 text-muted-foreground">Notes</dt>
                <dd className="text-foreground leading-relaxed">
                  {viewingTx.description}
                </dd>
              </div>
            ) : null}
          </dl>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingTx)}
        onClose={() => setDeletingTx(null)}
        onConfirm={handleConfirmDelete}
        isLoading={deletingBusy}
        title="Delete transaction?"
        description={
          deletingTx
            ? `"${deletingTx.title}" (${formatINR(deletingTx.amountPaise)}) will be permanently removed and any linked account balance will be reverted.`
            : ""
        }
        confirmLabel="Delete"
      />
    </div>
  );
}
