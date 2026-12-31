"use client";

import * as React from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Download,
  PiggyBank,
  Printer,
} from "lucide-react";
import { CashFlowChart } from "@/components/charts/CashFlowChart";
import { CategoryDonutChart } from "@/components/charts/CategoryDonutChart";
import { SpendingTrendChart } from "@/components/charts/SpendingTrendChart";
import { useAuth } from "@/components/providers/AuthProvider";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Label,
  Select,
  Skeleton,
  StatCard,
  useToast,
} from "@/components/ui";
import { listCategories, listTransactions } from "@/services/transactionService";
import type { Category, Transaction } from "@/types/finance";
import {
  computeExpenseBreakdown,
  computeMonthlyCashFlow,
} from "@/utils/analytics";
import { buildTransactionsCsv, downloadCsvFile } from "@/utils/csvExport";
import { formatINR, safePercentage } from "@/utils/currency";

export function AnalyticsWorkspace() {
  const { user } = useAuth();
  const { notify } = useToast();

  const [transactions, setTransactions] = React.useState<Transaction[]>([]);
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [loading, setLoading] = React.useState(true);

  const [fromDate, setFromDate] = React.useState("");
  const [toDate, setToDate] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState("all");

  React.useEffect(() => {
    if (!user) return;
    let active = true;
    Promise.all([listTransactions(user.uid), listCategories(user.uid)])
      .then(([txList, catList]) => {
        if (!active) return;
        setTransactions(txList);
        setCategories(catList);
      })
      .catch(() => {
        if (active) notify({ title: "Could not load analytics data", variant: "error" });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, notify]);

  const filtered = React.useMemo(
    () =>
      transactions.filter((tx) => {
        if (fromDate && tx.date < fromDate) return false;
        if (toDate && tx.date > toDate) return false;
        if (categoryFilter !== "all" && tx.categoryId !== categoryFilter) return false;
        return true;
      }),
    [transactions, fromDate, toDate, categoryFilter],
  );

  const totals = React.useMemo(() => {
    let incomePaise = 0;
    let expensePaise = 0;
    for (const tx of filtered) {
      if (tx.type === "income") incomePaise += tx.amountPaise;
      if (tx.type === "expense") expensePaise += tx.amountPaise;
    }
    const netPaise = incomePaise - expensePaise;
    const savingsRate = incomePaise > 0 ? safePercentage(netPaise, incomePaise) : 0;
    return { incomePaise, expensePaise, netPaise, savingsRate };
  }, [filtered]);

  const cashFlow = React.useMemo(() => computeMonthlyCashFlow(filtered), [filtered]);
  const breakdown = React.useMemo(() => computeExpenseBreakdown(filtered), [filtered]);

  const handleExportCsv = () => {
    const csv = buildTransactionsCsv(filtered);
    const label = `${fromDate || "all"}_${toDate || "latest"}`;
    downloadCsvFile(`XpenserPro-report-${label}.csv`, csv);
    notify({
      title: "CSV report exported",
      description: `${filtered.length} transaction(s) downloaded.`,
      variant: "success",
    });
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Analytics &amp; Reports
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Custom date-range summaries, spending distributions, and CSV exports.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" aria-hidden="true" />
            Print Report
          </Button>
          <Button
            variant="income"
            size="sm"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-surface p-4 sm:grid-cols-3 print:hidden">
        <div className="space-y-1">
          <Label htmlFor="report-from">From Date</Label>
          <Input
            id="report-from"
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="report-to">To Date</Label>
          <Input
            id="report-to"
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="report-category">Category</Label>
          <Select
            id="report-category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            options={[
              { label: "All Categories", value: "all" },
              ...categories.map((c) => ({ label: c.name, value: c.id })),
            ]}
          />
        </div>
      </div>

      {/* KPIs */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Period Income"
          value={formatINR(totals.incomePaise)}
          tone="income"
          icon={<ArrowUpRight className="h-4 w-4" />}
        />
        <StatCard
          label="Period Expenses"
          value={formatINR(totals.expensePaise)}
          tone="expense"
          icon={<ArrowDownRight className="h-4 w-4" />}
        />
        <StatCard
          label="Net Savings"
          value={formatINR(totals.netPaise)}
          tone={totals.netPaise >= 0 ? "info" : "expense"}
          icon={<PiggyBank className="h-4 w-4" />}
        />
        <StatCard
          label="Savings Rate"
          value={`${totals.savingsRate}%`}
          tone={totals.savingsRate >= 20 ? "income" : "neutral"}
          delta={`${filtered.length} matching records`}
          icon={<BarChart3 className="h-4 w-4" />}
        />
      </section>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<BarChart3 className="h-5 w-5" aria-hidden="true" />}
          title="No records in this report range"
          description="Adjust your date/category filters or add transactions to generate live analytics."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Income vs Expenses</CardTitle>
                <CardDescription>Excludes internal account transfers.</CardDescription>
              </CardHeader>
              <CardContent>
                <CashFlowChart data={cashFlow} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Savings &amp; Spending Trend</CardTitle>
                <CardDescription>Month-over-month net trajectory.</CardDescription>
              </CardHeader>
              <CardContent>
                <SpendingTrendChart data={cashFlow} />
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Expense Distribution</CardTitle>
                <CardDescription>Visual category breakdown.</CardDescription>
              </CardHeader>
              <CardContent>
                <CategoryDonutChart data={breakdown} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Category Summary Table</CardTitle>
                <CardDescription>Sorted by highest expenditure.</CardDescription>
              </CardHeader>
              <CardContent>
                {breakdown.length === 0 ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">
                    No expense entries in this range.
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-border">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-border bg-surface-muted/50 font-mono uppercase text-[11px] text-muted-foreground">
                          <th className="px-3 py-2">Category</th>
                          <th className="px-3 py-2 text-right">Amount</th>
                          <th className="px-3 py-2 text-right">Share</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {breakdown.map((row) => (
                          <tr key={row.categoryId}>
                            <td className="px-3 py-2 font-medium text-foreground">
                              {row.categoryName}
                            </td>
                            <td className="px-3 py-2 text-right font-mono tabular-nums text-foreground">
                              {formatINR(row.amountPaise)}
                            </td>
                            <td className="px-3 py-2 text-right font-mono tabular-nums text-muted-foreground">
                              {row.percentage}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
