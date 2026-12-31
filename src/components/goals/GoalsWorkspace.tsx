"use client";

import * as React from "react";
import {
  CheckCircle2,
  Pencil,
  PiggyBank,
  Plus,
  Target,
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
  Skeleton,
  StatCard,
  Textarea,
  useToast,
} from "@/components/ui";
import {
  addGoalContribution,
  createGoal,
  deleteGoal,
  listGoals,
  updateGoal,
} from "@/services/goalService";
import type { SavingsGoal } from "@/types/finance";
import { formatINR, paiseToRupees, rupeesToPaise, safePercentage } from "@/utils/currency";
import { cn } from "@/utils/cn";

type FilterTab = "active" | "completed" | "all";

export function GoalsWorkspace() {
  const { user } = useAuth();
  const { notify } = useToast();

  const [goals, setGoals] = React.useState<SavingsGoal[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [tab, setTab] = React.useState<FilterTab>("active");

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<SavingsGoal | null>(null);
  const [contributing, setContributing] = React.useState<SavingsGoal | null>(null);
  const [deleting, setDeleting] = React.useState<SavingsGoal | null>(null);
  const [busy, setBusy] = React.useState(false);

  // Create/Edit form
  const [name, setName] = React.useState("");
  const [targetRupees, setTargetRupees] = React.useState("");
  const [savedRupees, setSavedRupees] = React.useState("0");
  const [targetDate, setTargetDate] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(null);

  // Contribution form
  const [addRupees, setAddRupees] = React.useState("");
  const [addError, setAddError] = React.useState<string | null>(null);

  const reload = React.useCallback(async () => {
    if (!user) return;
    const list = await listGoals(user.uid);
    setGoals(list);
  }, [user]);

  React.useEffect(() => {
    if (!user) return;
    let active = true;
    listGoals(user.uid)
      .then((list) => {
        if (active) setGoals(list);
      })
      .catch(() => {
        if (active) notify({ title: "Could not load goals", variant: "error" });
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
    setTargetRupees("");
    setSavedRupees("0");
    setTargetDate("");
    setDescription("");
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (goal: SavingsGoal) => {
    setEditing(goal);
    setName(goal.name);
    setTargetRupees(String(paiseToRupees(goal.targetPaise)));
    setSavedRupees(String(paiseToRupees(goal.savedPaise)));
    setTargetDate(goal.targetDate ?? "");
    setDescription(goal.description ?? "");
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user) return;
    setFormError(null);

    if (!name.trim()) {
      setFormError("Enter a goal name.");
      return;
    }

    let targetPaise: number;
    let savedPaise: number;
    try {
      targetPaise = rupeesToPaise(targetRupees);
      if (targetPaise <= 0) throw new Error();
      savedPaise = rupeesToPaise(savedRupees || "0");
    } catch {
      setFormError("Enter valid non-negative rupee amounts (target > ₹0).");
      return;
    }

    setBusy(true);
    try {
      const payload = {
        name: name.trim(),
        targetPaise,
        savedPaise,
        targetDate: targetDate || undefined,
        description: description.trim() || undefined,
      };
      if (editing) {
        await updateGoal(user.uid, editing, payload);
        notify({ title: "Goal updated", variant: "success" });
      } else {
        await createGoal(user.uid, payload);
        notify({ title: "Savings goal created", variant: "success" });
      }
      setModalOpen(false);
      await reload();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save goal.");
    } finally {
      setBusy(false);
    }
  };

  const handleContribute = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || !contributing) return;
    setAddError(null);

    let addPaise: number;
    try {
      addPaise = rupeesToPaise(addRupees);
      if (addPaise <= 0) throw new Error();
    } catch {
      setAddError("Enter a contribution greater than ₹0.");
      return;
    }

    setBusy(true);
    try {
      const updated = await addGoalContribution(user.uid, contributing, addPaise);
      notify({
        title: updated.isCompleted ? "Goal completed" : "Savings added",
        description: `${formatINR(addPaise)} added to ${contributing.name}.`,
        variant: "success",
      });
      setContributing(null);
      setAddRupees("");
      await reload();
    } catch {
      setAddError("Failed to record contribution.");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!user || !deleting) return;
    setBusy(true);
    try {
      await deleteGoal(user.uid, deleting.id);
      notify({ title: "Goal deleted", variant: "info" });
      setDeleting(null);
      await reload();
    } catch {
      notify({ title: "Could not delete goal", variant: "error" });
    } finally {
      setBusy(false);
    }
  };

  const totals = React.useMemo(() => {
    const target = goals.reduce((s, g) => s + g.targetPaise, 0);
    const saved = goals.reduce((s, g) => s + g.savedPaise, 0);
    const completed = goals.filter((g) => g.isCompleted).length;
    return { target, saved, completed, pct: safePercentage(saved, target) };
  }, [goals]);

  const visibleGoals = React.useMemo(() => {
    if (tab === "active") return goals.filter((g) => !g.isCompleted);
    if (tab === "completed") return goals.filter((g) => g.isCompleted);
    return goals;
  }, [goals, tab]);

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
            Savings Goals
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track emergency funds, travel, education, and long-term milestones.
          </p>
        </div>
        <Button size="sm" variant="income" onClick={openCreate}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Goal
        </Button>
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Saved"
          value={formatINR(totals.saved)}
          tone="gold"
          delta={`${totals.pct}% of combined targets`}
          icon={<PiggyBank className="h-4 w-4" />}
        />
        <StatCard
          label="Combined Target"
          value={formatINR(totals.target)}
          delta={`${goals.length} goal(s)`}
          icon={<Target className="h-4 w-4" />}
        />
        <StatCard
          label="Completed"
          value={String(totals.completed)}
          tone="income"
          delta={`${goals.length - totals.completed} in progress`}
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
      </section>

      <div className="inline-flex rounded-lg border border-border bg-surface p-0.5">
        {(["active", "completed", "all"] as FilterTab[]).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={cn(
              "rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors cursor-pointer",
              tab === item
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {item}
          </button>
        ))}
      </div>

      {visibleGoals.length === 0 ? (
        <EmptyState
          icon={<Target className="h-5 w-5" aria-hidden="true" />}
          title={`No ${tab === "all" ? "" : tab + " "}savings goals`}
          description="Set a target amount and optional target date to track your savings progress."
          action={
            <Button size="sm" variant="income" onClick={openCreate}>
              Create Goal
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visibleGoals.map((goal) => {
            const pct = safePercentage(goal.savedPaise, goal.targetPaise);
            const remaining = Math.max(goal.targetPaise - goal.savedPaise, 0);
            return (
              <Card key={goal.id}>
                <CardHeader className="flex-row items-start justify-between gap-2 pb-2">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      {goal.name}
                      {goal.isCompleted ? (
                        <Badge variant="income">Completed</Badge>
                      ) : (
                        <Badge variant="gold">{pct}%</Badge>
                      )}
                    </CardTitle>
                    <CardDescription>
                      {goal.targetDate ? `Target: ${goal.targetDate}` : "No target date"}
                      {goal.description ? ` · ${goal.description}` : ""}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      aria-label={`Edit ${goal.name}`}
                      onClick={() => openEdit(goal)}
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-expense"
                      aria-label={`Delete ${goal.name}`}
                      onClick={() => setDeleting(goal)}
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
                        goal.isCompleted ? "bg-income" : "bg-gold",
                      )}
                      style={{ width: `${Math.min(pct, 100)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono tabular-nums text-foreground">
                      {formatINR(goal.savedPaise, { showDecimals: false })} /{" "}
                      {formatINR(goal.targetPaise, { showDecimals: false })}
                    </span>
                    <span className="font-mono tabular-nums text-muted-foreground">
                      {goal.isCompleted
                        ? "Target reached"
                        : `${formatINR(remaining, { showDecimals: false })} left`}
                    </span>
                  </div>
                  {!goal.isCompleted ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full"
                      onClick={() => {
                        setContributing(goal);
                        setAddRupees("");
                        setAddError(null);
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add Savings
                    </Button>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit savings goal" : "Create savings goal"}
        description="Store targets and current progress in exact INR."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="goal-name">Goal name</Label>
            <Input
              id="goal-name"
              placeholder="e.g. Emergency Fund"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="goal-target">Target (₹)</Label>
              <Input
                id="goal-target"
                type="number"
                min="1"
                step="1"
                placeholder="100000"
                value={targetRupees}
                onChange={(e) => setTargetRupees(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="goal-saved">Saved so far (₹)</Label>
              <Input
                id="goal-saved"
                type="number"
                min="0"
                step="1"
                value={savedRupees}
                onChange={(e) => setSavedRupees(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="goal-date">Target date (optional)</Label>
            <Input
              id="goal-date"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="goal-desc">Description (optional)</Label>
            <Textarea
              id="goal-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-[68px]"
            />
          </div>
          <FieldError message={formError ?? undefined} />
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" isLoading={busy}>
              {editing ? "Save Changes" : "Create Goal"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(contributing)}
        onClose={() => setContributing(null)}
        title={contributing ? `Add savings to ${contributing.name}` : "Add savings"}
        description="Increase the saved amount tracked toward this goal."
      >
        <form onSubmit={handleContribute} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="contrib-amount">Amount to add (₹)</Label>
            <Input
              id="contrib-amount"
              type="number"
              min="1"
              step="1"
              placeholder="5000"
              value={addRupees}
              onChange={(e) => setAddRupees(e.target.value)}
            />
          </div>
          <FieldError message={addError ?? undefined} />
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button variant="outline" onClick={() => setContributing(null)} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" variant="income" isLoading={busy}>
              Add Savings
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        isLoading={busy}
        title="Delete goal?"
        description={deleting ? `"${deleting.name}" will be permanently removed.` : ""}
        confirmLabel="Delete"
      />
    </div>
  );
}
