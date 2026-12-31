"use client";

import * as React from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Inbox,
  PiggyBank,
  Wallet,
} from "lucide-react";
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
  XpenserProLogo,
  Input,
  Label,
  Modal,
  Select,
  Skeleton,
  StatCard,
  ThemeToggle,
  useToast,
} from "@/components/ui";
import { formatINR } from "@/utils/currency";

export function DesignSystemShowcase() {
  const { notify } = useToast();
  const [modalOpen, setModalOpen] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [category, setCategory] = React.useState("groceries");

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-12 space-y-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-1.5">
          <XpenserProLogo />
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
            Stage 02 · Design System &amp; Reusable Components
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="gold">Demo Values</Badge>
          <ThemeToggle />
        </div>
      </header>

      <section aria-label="Financial KPI primitives" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Balance"
          value={formatINR(48500000, { showDecimals: false })}
          delta="Demo ledger snapshot"
          icon={<Wallet className="h-4 w-4" />}
        />
        <StatCard
          label="Monthly Income"
          value={formatINR(15000000, { showDecimals: false })}
          delta="Salary + freelance"
          tone="income"
          icon={<ArrowUpRight className="h-4 w-4" />}
        />
        <StatCard
          label="Monthly Expenses"
          value={formatINR(6245050)}
          delta="Tracked categories"
          tone="expense"
          icon={<ArrowDownRight className="h-4 w-4" />}
        />
        <StatCard
          label="Savings Goal"
          value={formatINR(21000000, { showDecimals: false })}
          delta="Emergency fund"
          tone="gold"
          icon={<PiggyBank className="h-4 w-4" />}
        />
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Actions &amp; Semantic Badges</CardTitle>
            <CardDescription>
              Consistent button hierarchy and financial status tokens.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex flex-wrap gap-2">
              <Button>Primary</Button>
              <Button variant="income">Add Income</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="danger">Delete</Button>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge>Default</Badge>
              <Badge variant="income">+₹25,000</Badge>
              <Badge variant="expense">−₹1,250</Badge>
              <Badge variant="info">Transfer</Badge>
              <Badge variant="gold">Goal</Badge>
              <Badge variant="muted">Draft</Badge>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button size="sm" variant="outline" onClick={() => setModalOpen(true)}>
                Open Modal
              </Button>
              <Button size="sm" variant="outline" onClick={() => setConfirmOpen(true)}>
                Open Confirm Dialog
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  notify({
                    title: "Transaction recorded",
                    description: "Example toast notification using glass surface.",
                    variant: "success",
                  })
                }
              >
                Trigger Toast
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card glass>
          <CardHeader>
            <CardTitle>Form Primitives (Selective Glass Surface)</CardTitle>
            <CardDescription>
              Accessible inputs, native select, labels, and inline validation errors.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="demo-amount">Amount (INR)</Label>
              <Input id="demo-amount" type="text" placeholder="₹1,500.00" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="demo-category">Category</Label>
              <Select
                id="demo-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                options={[
                  { label: "Groceries", value: "groceries" },
                  { label: "Salary", value: "salary" },
                  { label: "Rent", value: "rent" },
                  { label: "Investments", value: "investments" },
                ]}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="demo-error">Validation example</Label>
              <Input id="demo-error" defaultValue="-250" error="Amount must be positive." readOnly />
              <FieldError message="Amount must be positive." />
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <EmptyState
          icon={<Inbox className="h-5 w-5" />}
          title="No transactions yet"
          description="Your financial ledger is empty. Add your first income or expense entry to see real-time analytics."
          action={<Button size="sm">Add Transaction</Button>}
        />
        <Card>
          <CardHeader>
            <CardTitle>Loading Skeletons</CardTitle>
            <CardDescription>Subtle placeholders for asynchronous Firestore reads.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-8 w-3/5" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </CardContent>
        </Card>
      </section>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Example Transaction Modal"
        description="Press Escape or click outside to close."
      >
        <p className="text-xs leading-relaxed text-muted-foreground">
          This reusable modal locks background scroll, uses accessible ARIA
          attributes, and renders with the selective glass surface utility.
        </p>
        <div className="mt-5 flex justify-end">
          <Button size="sm" onClick={() => setModalOpen(false)}>
            Done
          </Button>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          notify({
            title: "Action confirmed",
            description: "Demo confirmation callback fired.",
            variant: "info",
          });
        }}
        title="Delete this entry?"
        description="This action cannot be undone in a live ledger."
        confirmLabel="Delete"
      />
    </main>
  );
}
