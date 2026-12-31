"use client";

import * as React from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CategoryDonutChart } from "@/components/charts/CategoryDonutChart";
import { TransactionModal } from "@/components/forms/TransactionModal";
import { useAuth } from "@/components/providers/AuthProvider";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  EmptyState,
  Skeleton,
  StatCard,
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
import { formatINR, paiseToRupees, safePercentage } from "@/utils/currency";
import { cn } from "@/utils/cn";

function compactINR(value: number): string {
  if (Math.abs(value) >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
  if (Math.abs(value) >= 1000) return `₹${(value / 1000).toFixed(0)}k`;
  return `₹${value}`;
}

export function LedgerKindWorkspace({ mode }: { mode: "income" | "expense" }) {
  const { user } = useAuth();
  const { notify } = useToast();
  const isIncome = mode === "income";

  const [transactions, setTransactions] = React.useState<Transaction[]>([]);
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [accounts, setAccounts] = React.useState<FinancialAccount[]>([]);
  const [loading, setLoading] = React.useState(true);

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingTx, setEditingTx] = React.useState<Transaction | null>(null);
  const [deletingTx, setDeletingTx] = React.useState<Transaction | null>(null);
  const [deletingBusy, setDeletingBusy] = React.useState(false);

  const refresh = React.useCallback(async () => {
    if (!user) return;
    const [txList, catList, accList] = await Promise.all([
      listTransactions(user.uid),
      listCategories(user.uid),
      listAccounts(user.uid),
    ]);
    setTransactions(txList.filter((t) => t.type === mode));
    setCategories(catList);
    setAccounts(accList);
  }, [user, mode]);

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
        setTransactions(txList.filter((t) => t.type === mode));
        setCategories(catList);
        setAccounts(accList);
      })
      .catch(() => {
        if (!active) return;
        notify({
          title: `Could not load ${mode} records`,
          variant: "error",
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user, mode, notify]);

  const metrics = React.useMemo(() => {
    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    const monthKey = today.slice(0, 7);
    const yearKey = today.slice(0, 4);
    const weekCutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    let dailyPaise = 0;
    let weeklyPaise = 0;
    let monthlyPaise = 0;
    let yearlyPaise = 0;
    let totalPaise = 0;

    const byMonth = new Map<string, number>();
    const byCategory = new Map<string, { name: string; amountPaise: number }>();

    for (const tx of transactions) {
      totalPaise += tx.amountPaise;
      if (tx.date === today) dailyPaise += tx.amountPaise;
      if (tx.date >= weekCutoff) weeklyPaise += tx.amountPaise;
      if (tx.date.startsWith(monthKey)) monthlyPaise += tx.amountPaise;
      if (tx.date.startsWith(yearKey)) yearlyPaise += tx.amountPaise;

      const mKey = tx.date.slice(0, 7);
      byMonth.set(mKey, (byMonth.get(mKey) ?? 0) + tx.amountPaise);

      const cat = byCategory.get(tx.categoryId) ?? {
        name: tx.categoryName || "Other",
        amountPaise: 0,
      };
      cat.amountPaise += tx.amountPaise;
      byCategory.set(tx.categoryId, cat);
    }

    const monthlySeries = Array.from(byMonth.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-12)
      .map(([mKey, paise]) => {
        const [y, m] = mKey.split("-");
        const label = new Date(Number(y), Number(m) - 1, 1).toLocaleDateString(
          "en-IN",
          { month: "short", year: "2-digit" },
        );
        return { label, amountRupees: paiseToRupees(paise) };
      });

    const breakdown = Array.from(byCategory.entries())
      .map(([categoryId, data]) => ({
        categoryId,
        categoryName: data.name,
        amountPaise: data.amountPaise,
        amountRupees: paiseToRupees(data.amountPaise),
        percentage: safePercentage(data.amountPaise, totalPaise),
      }))
      .sort((a, b) => b.amountPaise - a.amountPaise);

    return {
      dailyPaise,
      weeklyPaise,
      monthlyPaise,
      yearlyPaise,
      totalPaise,
      monthlySeries,
      breakdown,
    };
  }, [transactions]);

  const handleSave = async (input: TransactionWriteInput, existing?: Transaction) => {
    if (!user) return;
    if (existing) {
      await updateTransaction(user.uid, existing, input);
      notify({
        title: isIncome ? "Income updated" : "Expense updated",
        variant: "success",
      });
    } else {
      await createTransaction(user.uid, input);
      notify({
        title: isIncome ? "Income added" : "Expense added",
        variant: "success",
      });
    }
    await refresh();
  };

  const handleCreateCategory = async (input: {
    name: string;
    type: TransactionType;
  }): Promise<Category> => {
    if (!user) throw new Error("Sign in required.");
    const created = await createCustomCategory(user.uid, input);
    setCategories((prev) => [...prev, created]);
    return created;
  };

  const handleConfirmDelete = async () => {
    if (!user || !deletingTx) return;
    setDeletingBusy(true);
    try {
      await deleteTransaction(user.uid, deletingTx);
      notify({ title: "Entry deleted", variant: "info" });
      setDeletingTx(null);
      await refresh();
    } catch {
      notify({ title: "Could not delete entry", variant: "error" });
    } finally {
      setDeletingBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-56" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {isIncome ? "Income" : "Expenses"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isIncome
              ? "Track salary, freelance, business, investment, and rental income streams."
              : "Monitor daily, weekly, monthly, and category-wise spending habits."}
          </p>
        </div>
        <Button
          variant={isIncome ? "income" : "danger"}
          size="sm"
          onClick={() => {
            setEditingTx(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {isIncome ? "Add Income" : "Add Expense"}
        </Button>
      </div>

      {/* Period KPIs */}
      <section className={cn("grid grid-cols-1 gap-4 sm:grid-cols-2", isIncome ? "lg:grid-cols-3" : "lg:grid-cols-4")}>
        {!isIncome ? (
          <>
            <StatCard
              label="Today"
              value={formatINR(metrics.dailyPaise)}
              tone="expense"
              icon={<CalendarDays className="h-4 w-4" />}
            />
            <StatCard
              label="Last 7 Days"
              value={formatINR(metrics.weeklyPaise)}
              tone="expense"
              icon={<ArrowDownRight className="h-4 w-4" />}
            />
          </>
        ) : null}
        <StatCard
          label="This Month"
          value={formatINR(metrics.monthlyPaise)}
          tone={isIncome ? "income" : "expense"}
          icon={isIncome ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
        />
        <StatCard
          label="This Year"
          value={formatINR(metrics.yearlyPaise)}
          tone={isIncome ? "income" : "expense"}
          icon={<CalendarDays className="h-4 w-4" />}
        />
        {isIncome ? (
          <StatCard
            label="Total Recorded"
            value={formatINR(metrics.totalPaise)}
            delta={`${transactions.length} entries`}
            tone="income"
            icon={<ArrowUpRight className="h-4 w-4" />}
          />
        ) : null}
      </section>

      {/* Charts */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{isIncome ? "Monthly Income" : "Monthly Spending"}</CardTitle>
            <CardDescription>Computed from exact integer paise totals.</CardDescription>
          </CardHeader>
          <CardContent>
            {metrics.monthlySeries.length === 0 ? (
              <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-border text-xs text-muted-foreground">
                Add your first {mode} entry to see monthly comparisons.
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={metrics.monthlySeries} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                      axisLine={{ stroke: "var(--border)" }}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={compactINR}
                      tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: "var(--surface-muted)", opacity: 0.45 }}
                      contentStyle={{
                        backgroundColor: "var(--surface)",
                        borderColor: "var(--border)",
                        borderRadius: "10px",
                        fontSize: "12px",
                        color: "var(--foreground)",
                      }}
                      formatter={(value) => formatINR(Math.round(Number(value ?? 0) * 100))}
                    />
                    <Bar
                      dataKey="amountRupees"
                      name={isIncome ? "Income" : "Expenses"}
                      fill={isIncome ? "var(--income)" : "var(--expense)"}
                      radius={[4, 4, 0, 0]}
                      maxBarSize={36}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{isIncome ? "Income Sources" : "Category Breakdown"}</CardTitle>
            <CardDescription>
              Share of total {isIncome ? "income by source" : "expenses by category"}.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CategoryDonutChart data={metrics.breakdown} />
          </CardContent>
        </Card>
      </section>

      {/* History */}
      <Card>
        <CardHeader>
          <CardTitle>{isIncome ? "Income History" : "Spending History"}</CardTitle>
          <CardDescription>{transactions.length} recorded entries</CardDescription>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <EmptyState
              icon={isIncome ? <ArrowUpRight className="h-5 w-5" /> : <ArrowDownRight className="h-5 w-5" />}
              title={`No ${mode} entries yet`}
              description={`Add your first ${mode} transaction to populate totals and charts.`}
              action={
                <Button
                  size="sm"
                  variant={isIncome ? "income" : "danger"}
                  onClick={() => {
                    setEditingTx(null);
                    setModalOpen(true);
                  }}
                >
                  {isIncome ? "Add Income" : "Add Expense"}
                </Button>
              }
            />
          ) : (
            <div className="divide-y divide-border rounded-lg border border-border">
              {transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-medium text-foreground">
                        {tx.title}
                      </span>
                      <Badge variant={isIncome ? "income" : "expense"}>
                        {tx.categoryName}
                      </Badge>
                    </div>
                    <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                      {tx.date} · {tx.paymentMethod.replace("_", " ")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "font-mono text-xs font-medium tabular-nums",
                        isIncome ? "text-income" : "text-expense",
                      )}
                    >
                      {isIncome ? "+" : "−"}
                      {formatINR(tx.amountPaise)}
                    </span>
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
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <TransactionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSave}
        onCreateCategory={handleCreateCategory}
        categories={categories}
        accounts={accounts}
        initialTransaction={editingTx}
        defaultType={mode}
      />

      <ConfirmDialog
        open={Boolean(deletingTx)}
        onClose={() => setDeletingTx(null)}
        onConfirm={handleConfirmDelete}
        isLoading={deletingBusy}
        title={`Delete ${mode} entry?`}
        description={
          deletingTx
            ? `"${deletingTx.title}" (${formatINR(deletingTx.amountPaise)}) will be permanently removed.`
            : ""
        }
        confirmLabel="Delete"
      />
    </div>
  );
}
