"use client";

import * as React from "react";
import {
  Banknote,
  CreditCard,
  Info,
  Landmark,
  Pencil,
  PiggyBank,
  Plus,
  Trash2,
  Wallet,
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
  Textarea,
  useToast,
} from "@/components/ui";
import {
  createAccount,
  deleteAccount,
  listAccounts,
  updateAccount,
} from "@/services/accountService";
import type { AccountType, FinancialAccount } from "@/types/finance";
import { formatINR, paiseToRupees, rupeesToPaise } from "@/utils/currency";
import { cn } from "@/utils/cn";

const ACCOUNT_TYPES: { label: string; value: AccountType }[] = [
  { label: "Bank Account", value: "bank" },
  { label: "Savings Account", value: "savings" },
  { label: "Cash", value: "cash" },
  { label: "Credit Card", value: "credit_card" },
  { label: "Other", value: "other" },
];

function accountIcon(type: AccountType) {
  switch (type) {
    case "bank":
      return <Landmark className="h-4 w-4 text-info" aria-hidden="true" />;
    case "savings":
      return <PiggyBank className="h-4 w-4 text-gold" aria-hidden="true" />;
    case "cash":
      return <Banknote className="h-4 w-4 text-income" aria-hidden="true" />;
    case "credit_card":
      return <CreditCard className="h-4 w-4 text-expense" aria-hidden="true" />;
    default:
      return <Wallet className="h-4 w-4 text-muted-foreground" aria-hidden="true" />;
  }
}

export function AccountsWorkspace() {
  const { user } = useAuth();
  const { notify } = useToast();

  const [accounts, setAccounts] = React.useState<FinancialAccount[]>([]);
  const [loading, setLoading] = React.useState(true);

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<FinancialAccount | null>(null);
  const [deleting, setDeleting] = React.useState<FinancialAccount | null>(null);
  const [busy, setBusy] = React.useState(false);

  const [name, setName] = React.useState("");
  const [type, setType] = React.useState<AccountType>("bank");
  const [openingRupees, setOpeningRupees] = React.useState("0");
  const [description, setDescription] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(null);

  const reload = React.useCallback(async () => {
    if (!user) return;
    const list = await listAccounts(user.uid);
    setAccounts(list);
  }, [user]);

  React.useEffect(() => {
    if (!user) return;
    let active = true;
    listAccounts(user.uid)
      .then((list) => {
        if (active) setAccounts(list);
      })
      .catch(() => {
        if (active) notify({ title: "Could not load accounts", variant: "error" });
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
    setType("bank");
    setOpeningRupees("0");
    setDescription("");
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (account: FinancialAccount) => {
    setEditing(account);
    setName(account.name);
    setType(account.type);
    setOpeningRupees(String(paiseToRupees(account.openingBalancePaise)));
    setDescription(account.description ?? "");
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user) return;
    setFormError(null);

    if (!name.trim()) {
      setFormError("Enter an account name.");
      return;
    }

    let openingBalancePaise: number;
    try {
      openingBalancePaise = rupeesToPaise(openingRupees || "0", {
        allowNegative: true,
      });
    } catch {
      setFormError("Enter a valid numeric opening balance.");
      return;
    }

    setBusy(true);
    try {
      const payload = {
        name: name.trim(),
        type,
        openingBalancePaise,
        description: description.trim() || undefined,
      };
      if (editing) {
        await updateAccount(user.uid, editing, payload);
        notify({ title: "Account updated", variant: "success" });
      } else {
        await createAccount(user.uid, payload);
        notify({ title: "Account created", variant: "success" });
      }
      setModalOpen(false);
      await reload();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save account.");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!user || !deleting) return;
    setBusy(true);
    try {
      await deleteAccount(user.uid, deleting.id);
      notify({ title: "Account deleted", variant: "info" });
      setDeleting(null);
      await reload();
    } catch {
      notify({ title: "Could not delete account", variant: "error" });
    } finally {
      setBusy(false);
    }
  };

  const totals = React.useMemo(() => {
    let net = 0;
    let positive = 0;
    let negative = 0;
    for (const acc of accounts) {
      net += acc.currentBalancePaise;
      if (acc.currentBalancePaise >= 0) positive += acc.currentBalancePaise;
      else negative += acc.currentBalancePaise;
    }
    return { net, positive, negative };
  }, [accounts]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-56" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
            Accounts
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Organize cash, bank, savings, and credit card balances manually.
          </p>
        </div>
        <Button size="sm" variant="income" onClick={openCreate}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Account
        </Button>
      </div>

      <div className="flex gap-2.5 rounded-xl border border-border bg-surface-muted/50 px-4 py-3 text-xs text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-info" aria-hidden="true" />
        <p>
          These accounts are private manual ledgers and are{" "}
          <strong className="font-medium text-foreground">not</strong> connected
          to real banks. Linked transaction additions, edits, and deletions update
          balances automatically.
        </p>
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Net Balance"
          value={formatINR(totals.net)}
          tone={totals.net >= 0 ? "neutral" : "expense"}
          delta={`${accounts.length} account(s)`}
        />
        <StatCard
          label="Positive Balances"
          value={formatINR(totals.positive)}
          tone="income"
        />
        <StatCard
          label="Negative / Credit"
          value={formatINR(totals.negative)}
          tone={totals.negative < 0 ? "expense" : "neutral"}
        />
      </section>

      {accounts.length === 0 ? (
        <EmptyState
          icon={<Wallet className="h-5 w-5" aria-hidden="true" />}
          title="No manual accounts yet"
          description="Add a cash wallet, bank account, or savings account to keep balances synchronized with your transactions."
          action={
            <Button size="sm" variant="income" onClick={openCreate}>
              Add First Account
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {accounts.map((acc) => (
            <Card key={acc.id}>
              <CardHeader className="flex-row items-start justify-between gap-2 pb-3">
                <div className="flex items-start gap-2.5">
                  <div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface-muted">
                    {accountIcon(acc.type)}
                  </div>
                  <div>
                    <CardTitle>{acc.name}</CardTitle>
                    <CardDescription className="capitalize">
                      {acc.type.replace("_", " ")}
                    </CardDescription>
                  </div>
                </div>
                <div className="flex items-center gap-0.5">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    aria-label={`Edit ${acc.name}`}
                    onClick={() => openEdit(acc)}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-expense"
                    aria-label={`Delete ${acc.name}`}
                    onClick={() => setDeleting(acc)}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <p
                  className={cn(
                    "text-xl font-semibold tabular-nums",
                    acc.currentBalancePaise < 0 ? "text-expense" : "text-foreground",
                  )}
                >
                  {formatINR(acc.currentBalancePaise)}
                </p>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Opening: {formatINR(acc.openingBalancePaise)}</span>
                  <Badge variant="muted">Manual</Badge>
                </div>
                {acc.description ? (
                  <p className="pt-1 text-xs text-muted-foreground">
                    {acc.description}
                  </p>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit account" : "Add manual account"}
        description="Opening balance changes adjust current balance without erasing transactions."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="acc-name">Account name</Label>
            <Input
              id="acc-name"
              placeholder="e.g. HDFC Savings or Cash Wallet"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="acc-type">Account type</Label>
              <Select
                id="acc-type"
                value={type}
                onChange={(e) => setType(e.target.value as AccountType)}
                options={ACCOUNT_TYPES}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="acc-opening">Opening Balance (₹)</Label>
              <Input
                id="acc-opening"
                type="number"
                step="0.01"
                value={openingRupees}
                onChange={(e) => setOpeningRupees(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="acc-desc">Description (optional)</Label>
            <Textarea
              id="acc-desc"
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
              {editing ? "Save Changes" : "Add Account"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        isLoading={busy}
        title="Delete account?"
        description={
          deleting
            ? `"${deleting.name}" will be removed from your account list. Historical transactions remain in your ledger.`
            : ""
        }
        confirmLabel="Delete"
      />
    </div>
  );
}
