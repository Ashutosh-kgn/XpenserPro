"use client";

import * as React from "react";
import {
  AlertTriangle,
  Pencil,
  Plus,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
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
  FieldError,
  Input,
  Label,
  Modal,
  Select,
  Skeleton,
  StatCard,
  useToast,
} from "@/components/ui";
import {
  createBudget,
  deleteBudget,
  listBudgets,
  updateBudget,
} from "@/services/budgetService";
import { listCategories, listTransactions } from "@/services/transactionService";
import type { Budget, BudgetPeriod, Category, Transaction } from "@/types/finance";
import { getCurrentMonthKey } from "@/utils/analytics";
import { formatINR, paiseToRupees, rupeesToPaise, safePercentage } from "@/utils/currency";
import { cn } from "@/utils/cn";

function computeSpentPaise(
  budget: Budget,
  transactions: Transaction[],
): number {
  const weekCutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  return transactions
    .filter((tx) => {
      if (tx.type !== "expense") return false;
      if (budget.categoryId && tx.categoryId !== budget.categoryId) return false;
      if (budget.period === "weekly") {
        return tx.date >= weekCutoff;
      }
      return tx.date.startsWith(budget.monthKey);
    })
    .reduce((sum, tx) => sum + tx.amountPaise, 0);
}

export function BudgetsWorkspace() {
  const { user } = useAuth();
  const { notify } = useToast();

  const [budgets, setBudgets] = React.useState<Budget[]>([]);
  const [transactions, setTransactions] = React.useState<Transaction[]>([]);
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [selectedMonth, setSelectedMonth] = React.useState(getCurrentMonthKey());

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Budget | null>(null);
  const [deleting, setDeleting] = React.useState<Budget | null>(null);
  const [busy, setBusy] = React.useState(false);

  // Form state
  const [name, setName] = React.useState("");
  const [period, setPeriod] = React.useState<BudgetPeriod>("monthly");
  const [monthKey, setMonthKey] = React.useState(selectedMonth);
  const [categoryId, setCategoryId] = React.useState("");
  const [allocatedRupees, setAllocatedRupees] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(null);

  const reload = React.useCallback(async () => {
    if (!user) return;
    const [bList, txList, catList] = await Promise.all([
      listBudgets(user.uid),
      listTransactions(user.uid),
      listCategories(user.uid),
    ]);
    setBudgets(bList);
    setTransactions(txList);
    setCategories(catList.filter((c) => c.type === "expense"));
  }, [user]);

  React.useEffect(() => {
    if (!user) return;
    let active = true;
    Promise.all([
      listBudgets(user.uid),
      listTransactions(user.uid),
      listCategories(user.uid),
    ])
      .then(([bList, txList, catList]) => {
        if (!active) return;
        setBudgets(bList);
        setTransactions(txList);
        setCategories(catList.filter((c) => c.type === "expense"));
      })
      .catch(() => {
        if (!active) return;
        notify({ title: "Could not load budgets", variant: "error" });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, notify]);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setPeriod("monthly");
    setMonthKey(selectedMonth);
    setCategoryId("");
    setAllocatedRupees("");
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (budget: Budget) => {
    setEditing(budget);
    setName(budget.name);
    setPeriod(budget.period);
    setMonthKey(budget.monthKey);
    setCategoryId(budget.categoryId ?? "");
    setAllocatedRupees(String(paiseToRupees(budget.allocatedPaise)));
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user) return;
    setFormError(null);

    if (!name.trim()) {
      setFormError("Enter a budget name.");
      return;
    }

    let allocatedPaise: number;
    try {
      allocatedPaise = rupeesToPaise(allocatedRupees);
      if (allocatedPaise <= 0) throw new Error();
    } catch {
      setFormError("Enter a budget amount greater than ₹0.");
      return;
    }

    setBusy(true);
    try {
      const payload = {
        name: name.trim(),
        period,
        monthKey,
        categoryId: categoryId || undefined,
        allocatedPaise,
      };
      if (editing) {
        await updateBudget(user.uid, editing, payload);
        notify({ title: "Budget updated", variant: "success" });
      } else {
        await createBudget(user.uid, payload);
        notify({ title: "Budget created", variant: "success" });
      }
      setModalOpen(false);
      await reload();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save budget.");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!user || !deleting) return;
    setBusy(true);
    try {
      await deleteBudget(user.uid, deleting.id);
      notify({ title: "Budget deleted", variant: "info" });
      setDeleting(null);
      await reload();
    } catch {
      notify({ title: "Could not delete budget", variant: "error" });
    } finally {
      setBusy(false);
    }
  };

  const activeBudgets = React.useMemo(
    () => budgets.filter((b) => b.monthKey === selectedMonth || b.period === "weekly"),
    [budgets, selectedMonth],
  );

  const historyBudgets = React.useMemo(
    () => budgets.filter((b) => b.period === "monthly" && b.monthKey !== selectedMonth),
    [budgets, selectedMonth],
  );

  const summary = React.useMemo(() => {
    let allocated = 0;
    let spent = 0;
    for (const b of activeBudgets) {
      allocated += b.allocatedPaise;
      spent += computeSpentPaise(b, transactions);
    }
    return {
      allocated,
      spent,
      remaining: allocated - spent,
    };
  }, [activeBudgets, transactions]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-56" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
        <Skeleton className="h-60 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Budgets
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Weekly, monthly, and category spending limits with real-time alerts.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Input
            type="month"
            aria-label="Filter budgets by month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="h-8 w-40 text-xs"
          />
          <Button size="sm" variant="income" onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Budget
          </Button>
        </div>
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Allocated"
          value={formatINR(summary.allocated)}
          delta={`${activeBudgets.length} active budget(s)`}
        />
        <StatCard
          label="Total Spent"
          value={formatINR(summary.spent)}
          tone={summary.spent > summary.allocated && summary.allocated > 0 ? "expense" : "neutral"}
          delta={
            summary.allocated > 0
              ? `${safePercentage(summary.spent, summary.allocated)}% consumed`
              : "No active allocation"
          }
        />
        <StatCard
          label="Remaining Balance"
          value={formatINR(summary.remaining)}
          tone={summary.remaining < 0 ? "expense" : "income"}
          delta={summary.remaining < 0 ? "Over budget" : "Available within limits"}
        />
      </section>

      {activeBudgets.length === 0 ? (
        <EmptyState
          icon={<SlidersHorizontal className="h-5 w-5" aria-hidden="true" />}
          title="No budgets for this period"
          description="Create a monthly, weekly, or category-specific budget to track spending limits."
          action={
            <Button size="sm" variant="income" onClick={openCreate}>
              Create Budget
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {activeBudgets.map((budget) => {
            const spentPaise = computeSpentPaise(budget, transactions);
            const remainingPaise = budget.allocatedPaise - spentPaise;
            const pct = safePercentage(spentPaise, budget.allocatedPaise);
            const isOver = pct > 100;
            const isNear = pct >= 80 && pct <= 100;
            const categoryLabel = budget.categoryId
              ? categories.find((c) => c.id === budget.categoryId)?.name ?? budget.categoryId
              : "All Expenses";

            return (
              <Card key={budget.id}>
                <CardHeader className="flex-row items-start justify-between gap-2 pb-2">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      {budget.name}
                      {isOver ? (
                        <Badge variant="expense">
                          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                          {pct}% · Over
                        </Badge>
                      ) : isNear ? (
                        <Badge variant="gold">{pct}% · Near limit</Badge>
                      ) : (
                        <Badge variant="income">{pct}%</Badge>
                      )}
                    </CardTitle>
                    <CardDescription className="capitalize">
                      {budget.period} · {categoryLabel}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      aria-label={`Edit ${budget.name}`}
                      onClick={() => openEdit(budget)}
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-expense"
                      aria-label={`Delete ${budget.name}`}
                      onClick={() => setDeleting(budget)}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all",
                        isOver ? "bg-expense" : isNear ? "bg-gold" : "bg-income",
                      )}
                      style={{ width: `${Math.min(pct, 100)}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <p className="text-muted-foreground">Allocated</p>
                      <p className="font-mono font-medium tabular-nums">
                        {formatINR(budget.allocatedPaise, { showDecimals: false })}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Spent</p>
                      <p className="font-mono font-medium tabular-nums">
                        {formatINR(spentPaise, { showDecimals: false })}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-muted-foreground">Remaining</p>
                      <p
                        className={cn(
                          "font-mono font-medium tabular-nums",
                          remainingPaise < 0 ? "text-expense" : "text-income",
                        )}
                      >
                        {formatINR(remainingPaise, { showDecimals: false })}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {historyBudgets.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Budget History</CardTitle>
            <CardDescription>Budgets from other months.</CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-border">
            {historyBudgets.map((b) => {
              const spent = computeSpentPaise(b, transactions);
              return (
                <div key={b.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <span className="font-medium text-foreground">{b.name}</span>{" "}
                    <span className="font-mono text-muted-foreground">({b.monthKey})</span>
                  </div>
                  <span className="font-mono tabular-nums text-muted-foreground">
                    {formatINR(spent, { showDecimals: false })} /{" "}
                    {formatINR(b.allocatedPaise, { showDecimals: false })}
                  </span>
                </div>
              );
            })}
          </CardContent>
        </Card>
      ) : null}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit budget" : "Create budget"}
        description="Set a realistic spending cap for your month, week, or category."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="budget-name">Budget name</Label>
            <Input
              id="budget-name"
              placeholder="e.g. Monthly Groceries"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="budget-period">Period</Label>
              <Select
                id="budget-period"
                value={period}
                onChange={(e) => setPeriod(e.target.value as BudgetPeriod)}
                options={[
                  { label: "Monthly", value: "monthly" },
                  { label: "Weekly", value: "weekly" },
                ]}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="budget-month">Month</Label>
              <Input
                id="budget-month"
                type="month"
                value={monthKey}
                onChange={(e) => setMonthKey(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="budget-category">Category</Label>
              <Select
                id="budget-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                options={[
                  { label: "All Expenses", value: "" },
                  ...categories.map((c) => ({ label: c.name, value: c.id })),
                ]}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="budget-amount">Limit (₹)</Label>
              <Input
                id="budget-amount"
                type="number"
                min="1"
                step="1"
                placeholder="10000"
                value={allocatedRupees}
                onChange={(e) => setAllocatedRupees(e.target.value)}
              />
            </div>
          </div>

          <FieldError message={formError ?? undefined} />

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" isLoading={busy}>
              {editing ? "Save Changes" : "Create Budget"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        isLoading={busy}
        title="Delete budget?"
        description={deleting ? `"${deleting.name}" will be permanently removed.` : ""}
        confirmLabel="Delete"
      />
    </div>
  );
}
