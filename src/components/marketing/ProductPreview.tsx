import { ArrowDownRight, ArrowUpRight, PiggyBank, Wallet } from "lucide-react";
import { Badge, StatCard } from "@/components/ui";
import { formatINR } from "@/utils/currency";

const demoMonthlyBars = [
  { month: "Jul", incomePct: 78, expensePct: 48 },
  { month: "Aug", incomePct: 82, expensePct: 54 },
  { month: "Sep", incomePct: 76, expensePct: 44 },
  { month: "Oct", incomePct: 88, expensePct: 58 },
  { month: "Nov", incomePct: 84, expensePct: 51 },
  { month: "Dec", incomePct: 92, expensePct: 46 },
];

const demoTransactions = [
  { title: "Monthly Salary", category: "Salary", date: "01 Dec", amountPaise: 12500000, type: "income" as const },
  { title: "Apartment Rent", category: "Rent", date: "03 Dec", amountPaise: 2400000, type: "expense" as const },
  { title: "Fresh Groceries", category: "Groceries", date: "07 Dec", amountPaise: 485050, type: "expense" as const },
  { title: "Design Freelance", category: "Freelance", date: "11 Dec", amountPaise: 2500000, type: "income" as const },
];

const demoBudgets = [
  { name: "Groceries", spentPaise: 820000, allocatedPaise: 1200000 },
  { name: "Utilities & Internet", spentPaise: 340000, allocatedPaise: 450000 },
  { name: "Dining & Coffee", spentPaise: 410000, allocatedPaise: 400000 },
];

export function ProductPreview() {
  return (
    <div className="glass-surface relative overflow-hidden rounded-2xl border border-white/15 bg-surface/55 shadow-2xl backdrop-blur-2xl">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.08] via-transparent to-income/[0.05]"
      />
      {/* Window chrome */}
      <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-surface-muted/40 px-5 py-3 backdrop-blur-xl">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-border" aria-hidden="true" />
          <span className="h-2.5 w-2.5 rounded-full bg-border" aria-hidden="true" />
          <span className="h-2.5 w-2.5 rounded-full bg-border" aria-hidden="true" />
          <span className="ml-2 font-mono text-[11px] text-muted-foreground">
            XpenserPro.app / dashboard
          </span>
        </div>
        <Badge
          variant="gold"
          className="backdrop-blur-md bg-gold/15 border-gold/30 shadow-sm"
        >
          Demo Data · Illustrative Only
        </Badge>
      </div>

      {/* Preview body */}
      <div className="relative space-y-5 p-5 sm:p-6">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total Balance"
            value={formatINR(48500000, { showDecimals: false })}
            delta="Across 3 manual accounts"
            icon={<Wallet className="h-4 w-4" />}
          />
          <StatCard
            label="Income"
            value={formatINR(15000000, { showDecimals: false })}
            delta="December demo ledger"
            tone="income"
            icon={<ArrowUpRight className="h-4 w-4" />}
          />
          <StatCard
            label="Expenses"
            value={formatINR(6245050)}
            delta="41.6% of monthly income"
            tone="expense"
            icon={<ArrowDownRight className="h-4 w-4" />}
          />
          <StatCard
            label="Savings"
            value={formatINR(8754950)}
            delta="Net retained this month"
            tone="gold"
            icon={<PiggyBank className="h-4 w-4" />}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
          {/* Income vs Expenses visual */}
          <div className="rounded-xl border border-border bg-surface p-5 lg:col-span-3">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  Income vs Expenses
                </h3>
                <p className="text-xs text-muted-foreground">
                  6-month sample cash flow comparison
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-sm bg-income" aria-hidden="true" />
                  Income
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-sm bg-expense/80" aria-hidden="true" />
                  Expenses
                </span>
              </div>
            </div>
            <div className="flex h-40 items-end justify-between gap-3 border-b border-border pb-2">
              {demoMonthlyBars.map((bar) => (
                <div key={bar.month} className="flex flex-1 flex-col items-center gap-2 h-full justify-end">
                  <div className="flex w-full max-w-[36px] items-end justify-center gap-1 h-full">
                    <div
                      className="w-1/2 rounded-t-sm bg-income/85"
                      style={{ height: `${bar.incomePct}%` }}
                      aria-hidden="true"
                    />
                    <div
                      className="w-1/2 rounded-t-sm bg-expense/75"
                      style={{ height: `${bar.expensePct}%` }}
                      aria-hidden="true"
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-2 flex justify-between text-[11px] font-mono text-muted-foreground">
              {demoMonthlyBars.map((bar) => (
                <span key={bar.month} className="flex-1 text-center">
                  {bar.month}
                </span>
              ))}
            </div>
          </div>

          {/* Budgets */}
          <div className="rounded-xl border border-border bg-surface p-5 lg:col-span-2">
            <h3 className="text-sm font-semibold text-foreground">
              Monthly Budgets
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Category consumption alerts
            </p>
            <div className="mt-5 space-y-4">
              {demoBudgets.map((budget) => {
                const rawPct = Math.round(
                  (budget.spentPaise / budget.allocatedPaise) * 100,
                );
                const over = rawPct > 100;
                return (
                  <div key={budget.name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-foreground">
                        {budget.name}
                      </span>
                      <span
                        className={`font-mono tabular-nums ${
                          over ? "text-expense" : "text-muted-foreground"
                        }`}
                      >
                        {formatINR(budget.spentPaise, { showDecimals: false })} /{" "}
                        {formatINR(budget.allocatedPaise, { showDecimals: false })}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                      <div
                        className={`h-full rounded-full ${
                          over ? "bg-expense" : "bg-income"
                        }`}
                        style={{ width: `${Math.min(rawPct, 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Recent transactions */}
        <div className="rounded-xl border border-border bg-surface">
          <div className="border-b border-border px-5 py-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              Recent Activity (Sample)
            </h3>
          </div>
          <div className="divide-y divide-border">
            {demoTransactions.map((tx) => (
              <div
                key={tx.title}
                className="flex items-center justify-between gap-4 px-5 py-3 text-sm"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{tx.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {tx.category} · {tx.date}
                  </p>
                </div>
                <span
                  className={`shrink-0 font-mono text-xs font-medium tabular-nums ${
                    tx.type === "income" ? "text-income" : "text-expense"
                  }`}
                >
                  {tx.type === "income" ? "+" : "−"}
                  {formatINR(tx.amountPaise)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
