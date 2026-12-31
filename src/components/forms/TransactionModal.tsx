"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import {
  Button,
  FieldError,
  Input,
  Label,
  Modal,
  Select,
  Textarea,
} from "@/components/ui";
import type {
  Category,
  FinancialAccount,
  PaymentMethod,
  Transaction,
  TransactionType,
} from "@/types/finance";
import { paiseToRupees, rupeesToPaise } from "@/utils/currency";
import { getLocalTodayISO } from "@/utils/dateTime";
import { transactionFormSchema } from "@/utils/transactionValidation";
import { cn } from "@/utils/cn";
import type { TransactionWriteInput } from "@/services/transactionService";

const PAYMENT_OPTIONS: { label: string; value: PaymentMethod }[] = [
  { label: "UPI", value: "upi" },
  { label: "Card", value: "card" },
  { label: "Bank Transfer", value: "bank_transfer" },
  { label: "Cash", value: "cash" },
  { label: "Net Banking", value: "net_banking" },
  { label: "Other", value: "other" },
];

export interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (input: TransactionWriteInput, existing?: Transaction) => Promise<void>;
  onCreateCategory?: (input: { name: string; type: TransactionType }) => Promise<Category>;
  categories: Category[];
  accounts: FinancialAccount[];
  initialTransaction?: Transaction | null;
  defaultType?: TransactionType;
}

export function TransactionModal({
  open,
  onClose,
  onSubmit,
  onCreateCategory,
  categories,
  accounts,
  initialTransaction,
  defaultType = "expense",
}: TransactionModalProps) {
  const [type, setType] = React.useState<TransactionType>(
    initialTransaction?.type ?? defaultType,
  );
  const [title, setTitle] = React.useState(initialTransaction?.title ?? "");
  const [amountRupees, setAmountRupees] = React.useState(
    initialTransaction ? String(paiseToRupees(initialTransaction.amountPaise)) : "",
  );
  const [categoryId, setCategoryId] = React.useState(
    initialTransaction?.categoryId ?? "",
  );
  const [date, setDate] = React.useState(
    initialTransaction?.date ?? getLocalTodayISO(),
  );
  const [paymentMethod, setPaymentMethod] = React.useState<PaymentMethod>(
    initialTransaction?.paymentMethod ?? "upi",
  );
  const [accountId, setAccountId] = React.useState(
    initialTransaction?.accountId ?? accounts[0]?.id ?? "general",
  );
  const [toAccountId, setToAccountId] = React.useState(
    initialTransaction?.toAccountId ?? "",
  );
  const [description, setDescription] = React.useState(
    initialTransaction?.description ?? "",
  );

  const [addingCategory, setAddingCategory] = React.useState(false);
  const [newCategoryName, setNewCategoryName] = React.useState("");

  const [errors, setErrors] = React.useState<Record<string, string | undefined>>({});
  const [submitting, setSubmitting] = React.useState(false);

  const filteredCategories = React.useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type],
  );

  React.useEffect(() => {
    if (!open) return;
    const nextType = initialTransaction?.type ?? defaultType;
    setType(nextType);
    setTitle(initialTransaction?.title ?? "");
    setAmountRupees(
      initialTransaction ? String(paiseToRupees(initialTransaction.amountPaise)) : "",
    );
    const matchCats = categories.filter((c) => c.type === nextType);
    setCategoryId(initialTransaction?.categoryId ?? matchCats[0]?.id ?? "");
    setDate(initialTransaction?.date ?? getLocalTodayISO());
    setPaymentMethod(initialTransaction?.paymentMethod ?? "upi");
    setAccountId(initialTransaction?.accountId ?? accounts[0]?.id ?? "general");
    setToAccountId(initialTransaction?.toAccountId ?? "");
    setDescription(initialTransaction?.description ?? "");
    setAddingCategory(false);
    setNewCategoryName("");
    setErrors({});
  }, [open, initialTransaction, defaultType, categories, accounts]);

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const first = categories.find((c) => c.type === nextType);
    setCategoryId(first?.id ?? "");
  };

  const handleQuickAddCategory = async () => {
    if (!onCreateCategory || !newCategoryName.trim()) return;
    try {
      const created = await onCreateCategory({
        name: newCategoryName.trim(),
        type,
      });
      setCategoryId(created.id);
      setNewCategoryName("");
      setAddingCategory(false);
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        categoryId: err instanceof Error ? err.message : "Could not create category.",
      }));
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrors({});

    const parsed = transactionFormSchema.safeParse({
      title,
      amountRupees,
      type,
      categoryId,
      date,
      paymentMethod,
      accountId,
      toAccountId: type === "transfer" ? toAccountId || undefined : undefined,
      description: description.trim() || undefined,
    });

    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setErrors({
        title: flat.title?.[0],
        amountRupees: flat.amountRupees?.[0],
        categoryId: flat.categoryId?.[0],
        date: flat.date?.[0],
        toAccountId: flat.toAccountId?.[0],
        description: flat.description?.[0],
      });
      return;
    }

    const selectedCategory = categories.find((c) => c.id === parsed.data.categoryId);
    const payload: TransactionWriteInput = {
      title: parsed.data.title,
      amountPaise: rupeesToPaise(parsed.data.amountRupees),
      type: parsed.data.type,
      categoryId: parsed.data.categoryId,
      categoryName: selectedCategory?.name ?? "Other",
      date: parsed.data.date,
      paymentMethod: parsed.data.paymentMethod,
      accountId: parsed.data.accountId,
      ...(parsed.data.toAccountId ? { toAccountId: parsed.data.toAccountId } : {}),
      ...(parsed.data.description ? { description: parsed.data.description } : {}),
    };

    setSubmitting(true);
    try {
      await onSubmit(payload, initialTransaction ?? undefined);
      onClose();
    } catch (err) {
      setErrors({
        form: err instanceof Error ? err.message : "Failed to save transaction.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const accountOptions =
    accounts.length > 0
      ? accounts.map((a) => ({ label: a.name, value: a.id }))
      : [{ label: "General Ledger (Default)", value: "general" }];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialTransaction ? "Edit transaction" : "Add transaction"}
      description="Amounts are stored in exact integer paise for INR accuracy."
      className="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {/* Type switcher */}
        <div className="grid grid-cols-3 gap-1 rounded-lg border border-border bg-surface-muted p-1">
          {(["expense", "income", "transfer"] as TransactionType[]).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => handleTypeChange(item)}
              className={cn(
                "rounded-md py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer",
                type === item
                  ? item === "income"
                    ? "bg-income text-white dark:text-[#04140e]"
                    : item === "expense"
                      ? "bg-expense text-white"
                      : "bg-info text-white"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="tx-title">Title</Label>
            <Input
              id="tx-title"
              placeholder="e.g. Monthly Salary or Groceries"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              error={errors.title}
            />
            <FieldError message={errors.title} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tx-amount">Amount (₹)</Label>
            <Input
              id="tx-amount"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="1500.00"
              value={amountRupees}
              onChange={(e) => setAmountRupees(e.target.value)}
              error={errors.amountRupees}
            />
            <FieldError message={errors.amountRupees} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tx-date">Date</Label>
            <Input
              id="tx-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              error={errors.date}
            />
            <FieldError message={errors.date} />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="tx-category">Category</Label>
              {onCreateCategory ? (
                <button
                  type="button"
                  onClick={() => setAddingCategory((prev) => !prev)}
                  className="inline-flex items-center gap-0.5 text-[11px] font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <Plus className="h-3 w-3" aria-hidden="true" />
                  Custom
                </button>
              ) : null}
            </div>
            <Select
              id="tx-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              error={errors.categoryId}
              options={filteredCategories.map((c) => ({
                label: c.name,
                value: c.id,
              }))}
            />
            <FieldError message={errors.categoryId} />
            {addingCategory ? (
              <div className="flex gap-2 pt-1">
                <Input
                  placeholder="New category name"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  className="h-8 text-xs"
                />
                <Button size="sm" variant="secondary" onClick={handleQuickAddCategory}>
                  Add
                </Button>
              </div>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tx-method">Payment Method</Label>
            <Select
              id="tx-method"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              options={PAYMENT_OPTIONS}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tx-account">
              {type === "transfer" ? "From Account" : "Account"}
            </Label>
            <Select
              id="tx-account"
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              options={accountOptions}
            />
          </div>

          {type === "transfer" ? (
            <div className="space-y-1.5">
              <Label htmlFor="tx-to-account">To Account</Label>
              <Select
                id="tx-to-account"
                value={toAccountId}
                onChange={(e) => setToAccountId(e.target.value)}
                error={errors.toAccountId}
                options={[
                  { label: "Select destination", value: "" },
                  ...accountOptions,
                ]}
              />
              <FieldError message={errors.toAccountId} />
            </div>
          ) : null}

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="tx-description">Description (optional)</Label>
            <Textarea
              id="tx-description"
              placeholder="Notes, receipt ref, or context..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-[68px]"
            />
          </div>
        </div>

        {errors.form ? (
          <p role="alert" className="rounded-lg border border-expense/30 bg-expense/10 px-3 py-2 text-xs text-expense">
            {errors.form}
          </p>
        ) : null}

        <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" isLoading={submitting}>
            {initialTransaction ? "Save Changes" : "Save Transaction"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
