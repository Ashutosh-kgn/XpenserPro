"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowDownRight,
  ArrowUpRight,
  PiggyBank,
  Plus,
  ReceiptText,
  SlidersHorizontal,
  Sparkles,
  Target,
  Wallet,
} from "lucide-react";
import { CashFlowChart } from "@/components/charts/CashFlowChart";
import { CategoryDonutChart } from "@/components/charts/CategoryDonutChart";
import { SpendingTrendChart } from "@/components/charts/SpendingTrendChart";
import { MonthNavigator } from "@/components/dashboard/MonthNavigator";
import { useAuth } from "@/components/providers/AuthProvider";
import { useDateTime } from "@/components/providers/DateTimeProvider";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Skeleton,
  StatCard,
} from "@/components/ui";
import {
  fetchWorkspaceSnapshot,
  type WorkspaceSnapshot,
} from "@/services/financeService";
import {
  computeExpenseBreakdown,
  computeFinancialSummary,
  computeMonthlyCashFlow,
  getCurrentMonthKey,
} from "@/utils/analytics";
import { formatINR, safePercentage } from "@/utils/currency";
import { cn } from "@/utils/cn";

function getPreviousMonthKey(year: number, monthIndex: number): string {
  if (monthIndex === 0) return `${year - 1}-12`;
  return `${year}-${String(monthIndex).padStart(2, "0")}`;
}

function formatComparison(currentPaise: number, prevPaise: number): string {
  if (prevPaise === 0) {
    return currentPaise === 0 ? "No change vs prev month" : "No prev month baseline";
  }
  const diffPct = Math.round(((currentPaise - prevPaise) / prevPaise) * 1000) / 10;
  const sign = diffPct > 0 ? "+" : "";
  return `${sign}${diffPct}% vs prev month`;
}

export function DashboardOverview() {
  const { user, profile } = useAuth();
  const { currentMonthKey: liveMonthKey, synced: clockSynced } = useDateTime();
  const shouldReduceMotion = useReducedMotion();
  const initialMonthKey = React.useMemo(() => getCurrentMonthKey(), []);
  const currentMonthKey = clockSynced ? liveMonthKey : initialMonthKey;
  const [selectedYear, setSelectedYear] = React.useState<number>(() =>
    Number(initialMonthKey.slice(0, 4)),
  );
  const [selectedMonthIndex, setSelectedMonthIndex] = React.useState<number>(
    () => Number(initialMonthKey.slice(5, 7)) - 1,
  );
  const [snapshot, setSnapshot] = React.useState<WorkspaceSnapshot | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const selectedMonthKey = `${selectedYear}-${String(selectedMonthIndex + 1).padStart(2, "0")}`;
  const prevMonthKey = getPreviousMonthKey(selectedYear, selectedMonthIndex);
  const isFutureMonth = selectedMonthKey > currentMonthKey;

  React.useEffect(() => {
    if (!user) return;
    let active = true;

    fetchWorkspaceSnapshot(user.uid)
      .then((data) => {
        if (active) {
          setSnapshot(data);
          setError(null);
        }
      })
      .catch(() => {
        if (active) {
          setError("Could not load your financial data from Firestore.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  const monthTransactions = React.useMemo(
    () =>
      (snapshot?.transactions ?? []).filter((tx) =>
        tx.date.startsWith(selectedMonthKey),
      ),
    [snapshot, selectedMonthKey],
  );

  const prevMonthTransactions = React.useMemo(
    () =>
      (snapshot?.transactions ?? []).filter((tx) =>
        tx.date.startsWith(prevMonthKey),
      ),
    [snapshot, prevMonthKey],
  );

  const yearTransactions = React.useMemo(
    () =>
      (snapshot?.transactions ?? []).filter((tx) =>
        tx.date.startsWith(String(selectedYear)),
      ),
    [snapshot, selectedYear],
  );

  const summary = React.useMemo(
    () =>
      computeFinancialSummary({
        transactions: monthTransactions,
        accounts: snapshot?.accounts ?? [],
        budgets: snapshot?.budgets ?? [],
        goals: snapshot?.goals ?? [],
        monthKey: selectedMonthKey,
      }),
    [monthTransactions, snapshot, selectedMonthKey],
  );

  const prevSummary = React.useMemo(
    () =>
      computeFinancialSummary({
        transactions: prevMonthTransactions,
        accounts: [],
        budgets: [],
        goals: [],
        monthKey: prevMonthKey,
      }),
    [prevMonthTransactions, prevMonthKey],
  );

  const cashFlow = React.useMemo(
    () => computeMonthlyCashFlow(yearTransactions),
    [yearTransactions],
  );

  const expenseBreakdown = React.useMemo(
    () => computeExpenseBreakdown(monthTransactions),
    [monthTransactions],
  );

  const monthlyBudgets = React.useMemo(
    () =>
      (snapshot?.budgets ?? []).filter(
        (b) => b.period === "monthly" && b.monthKey === selectedMonthKey,
      ),
    [snapshot, selectedMonthKey],
  );

  const greetingName =
    profile?.displayName?.split(" ")[0] ||
    user?.displayName?.split(" ")[0] ||
    "there";

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-28 w-full rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Welcome back, {greetingName}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Showing actual records for{" "}
            <span className="font-mono text-foreground">{selectedMonthKey}</span>{" "}
            (INR).
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Link href="/intelligence">
              <Button size="sm" variant="outline">
                XpenserPro Intelligence
              </Button>
            </Link>
            <Link href="/transactions?new=1">
              <Button size="sm" variant="income">
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Transaction
              </Button>
            </Link>
          </div>
          <MonthNavigator
            year={selectedYear}
            monthIndex={selectedMonthIndex}
            currentMonthKey={currentMonthKey}
            onChange={(nextYear, nextMonthIndex) => {
              setSelectedYear(nextYear);
              setSelectedMonthIndex(nextMonthIndex);
            }}
          />
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-expense/30 bg-expense/10 px-4 py-3 text-xs text-expense"
        >
          {error}
        </div>
      ) : null}

      {/* 6 Core KPI Cards */}
      <motion.section
        key={selectedMonthKey}
        initial={shouldReduceMotion ? false : { opacity: 0.65, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        aria-label="Financial summary"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        <StatCard
          label="Total Balance"
          value={formatINR(summary.totalBalancePaise)}
          delta={
            (snapshot?.accounts.length ?? 0) > 0
              ? `Across ${snapshot?.accounts.length} account(s)`
              : "Derived from selected month cash flow"
          }
          icon={<Wallet className="h-4 w-4" />}
        />
        <StatCard
          label={`Income (${selectedMonthKey})`}
          value={formatINR(summary.totalIncomePaise)}
          delta={formatComparison(summary.totalIncomePaise, prevSummary.totalIncomePaise)}
          tone="income"
          icon={<ArrowUpRight className="h-4 w-4" />}
        />
        <StatCard
          label={`Expenses (${selectedMonthKey})`}
          value={formatINR(summary.totalExpensesPaise)}
          delta={formatComparison(summary.totalExpensesPaise, prevSummary.totalExpensesPaise)}
          tone="expense"
          icon={<ArrowDownRight className="h-4 w-4" />}
        />
        <StatCard
          label="Net Savings"
          value={formatINR(summary.totalSavingsPaise)}
          tone={summary.totalSavingsPaise >= 0 ? "info" : "expense"}
          delta={formatComparison(summary.totalSavingsPaise, prevSummary.totalSavingsPaise)}
          icon={<PiggyBank className="h-4 w-4" />}
        />
        <StatCard
          label="Monthly Budget"
          value={
            summary.monthlyBudgetAllocatedPaise > 0
              ? `${summary.monthlyBudgetPercent}% used`
              : "Not set"
          }
          tone={summary.monthlyBudgetPercent > 100 ? "expense" : "neutral"}
          delta={
            summary.monthlyBudgetAllocatedPaise > 0
              ? `${formatINR(summary.monthlyBudgetSpentPaise, { showDecimals: false })} / ${formatINR(summary.monthlyBudgetAllocatedPaise, { showDecimals: false })}`
              : `No budget set for ${selectedMonthKey}`
          }
          icon={<SlidersHorizontal className="h-4 w-4" />}
        />
        <StatCard
          label="Financial Goals"
          value={
            summary.totalGoalTargetPaise > 0
              ? `${summary.totalGoalPercent}% funded`
              : "No goals"
          }
          tone="gold"
          delta={
            summary.totalGoalTargetPaise > 0
              ? `${formatINR(summary.totalGoalSavedPaise, { showDecimals: false })} / ${formatINR(summary.totalGoalTargetPaise, { showDecimals: false })}`
              : "Create goals in Savings Goals"
          }
          icon={<Target className="h-4 w-4" />}
        />
      </motion.section>

      {/* Primary Charts */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Income vs Expenses ({selectedYear})</CardTitle>
            <CardDescription>
              Yearly monthly cash flow computed from exact integer paise sums.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CashFlowChart data={cashFlow} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Spending &amp; Net Savings Trend ({selectedYear})</CardTitle>
            <CardDescription>
              Compare monthly expenditure against net retained cash.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SpendingTrendChart data={cashFlow} />
          </CardContent>
        </Card>
      </section>

      {/* Category Breakdown & Budget Progress */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Expense Breakdown ({selectedMonthKey})</CardTitle>
            <CardDescription>
              Category spending for the selected month.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CategoryDonutChart data={expenseBreakdown} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Budget Consumption ({selectedMonthKey})</CardTitle>
            <CardDescription>
              {isFutureMonth
                ? "Plan future allocations without inventing transactions."
                : "Track active monthly allocations in real time."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {monthlyBudgets.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No monthly budgets for {selectedMonthKey}.{" "}
                <Link href="/budgets" className="text-foreground underline">
                  Plan one
                </Link>
                .
              </p>
            ) : (
              monthlyBudgets.slice(0, 4).map((b) => {
                const spentPaise = monthTransactions
                  .filter(
                    (tx) =>
                      tx.type === "expense" &&
                      (!b.categoryId || tx.categoryId === b.categoryId),
                  )
                  .reduce((sum, tx) => sum + tx.amountPaise, 0);
                const pct = safePercentage(spentPaise, b.allocatedPaise);
                const over = pct > 100;
                return (
                  <div key={b.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-foreground">{b.name}</span>
                      <span
                        className={cn(
                          "font-mono tabular-nums",
                          over ? "text-expense" : "text-muted-foreground",
                        )}
                      >
                        {formatINR(spentPaise, { showDecimals: false })} /{" "}
                        {formatINR(b.allocatedPaise, { showDecimals: false })}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                      <div
                        className={cn(
                          "h-full rounded-full",
                          over ? "bg-expense" : "bg-income",
                        )}
                        style={{ width: `${Math.min(pct, 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </section>

      {/* Selected Month Transactions */}
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle>Transactions ({selectedMonthKey})</CardTitle>
            <CardDescription>
              {monthTransactions.length} actual record(s) in this month.
            </CardDescription>
          </div>
          <Link href="/transactions">
            <Button variant="ghost" size="sm">
              View all
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {monthTransactions.length === 0 ? (
            <EmptyState
              icon={<ReceiptText className="h-5 w-5" aria-hidden="true" />}
              title={
                isFutureMonth
                  ? `Planning mode for ${selectedMonthKey}`
                  : `No transactions in ${selectedMonthKey}`
              }
              description={
                isFutureMonth
                  ? "Future months do not invent transactions. Create budgets in Budgets or explore forecasts in XpenserPro Intelligence."
                  : "Record income, expenses, or transfers for this month to populate live summaries."
              }
              action={
                isFutureMonth ? (
                  <Link href="/budgets">
                    <Button size="sm" variant="outline">
                      Plan Budgets
                    </Button>
                  </Link>
                ) : (
                  <Link href="/transactions?new=1">
                    <Button size="sm" variant="income">
                      Add Transaction
                    </Button>
                  </Link>
                )
              }
            />
          ) : (
            <div className="divide-y divide-border rounded-lg border border-border">
              {monthTransactions.slice(0, 8).map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{tx.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {tx.categoryName} · {tx.date}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 font-mono text-xs font-medium tabular-nums",
                      tx.type === "income"
                        ? "text-income"
                        : tx.type === "expense"
                          ? "text-expense"
                          : "text-info",
                    )}
                  >
                    {tx.type === "income" ? "+" : tx.type === "expense" ? "−" : "⇄"}
                    {formatINR(tx.amountPaise)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* XpenserPro Intelligence insights strip */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-muted text-gold">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                XpenserPro Intelligence
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Run on-device TensorFlow.js expense forecasts, anomaly detection,
                and neural categorization right in your browser.
              </p>
            </div>
          </div>
          <Link href="/intelligence">
            <Button variant="outline" size="sm">
              Open Intelligence
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
