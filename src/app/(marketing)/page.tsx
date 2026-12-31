import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  FileSpreadsheet,
  Lock,
  PiggyBank,
  ReceiptText,
  SlidersHorizontal,
  TrendingUp,
} from "lucide-react";
import { FadeIn } from "@/components/animations/MotionPrimitives";
import { FaqAccordion } from "@/components/marketing/FaqAccordion";
import { ProductPreview } from "@/components/marketing/ProductPreview";
import { Badge, Button } from "@/components/ui";

const featureCards = [
  {
    title: "Smart Transaction Tracking",
    description:
      "Record income, expenses, and internal transfers cleanly across manual accounts with instant search and filtering.",
    icon: ReceiptText,
  },
  {
    title: "Income Management",
    description:
      "Categorize salary, freelance, business, and investment inflows to see monthly and yearly earning clarity.",
    icon: TrendingUp,
  },
  {
    title: "Expense Analytics",
    description:
      "Spot spending patterns by category, week, or month without floating-point rounding drift.",
    icon: BarChart3,
  },
  {
    title: "Budget Planning",
    description:
      "Set weekly, monthly, or category budgets with clear progress indicators when spending approaches your limit.",
    icon: SlidersHorizontal,
  },
  {
    title: "Savings Goals",
    description:
      "Track emergency funds, travel, education, or major purchases against target amounts and dates.",
    icon: PiggyBank,
  },
  {
    title: "CSV & Excel Import",
    description:
      "Upload spreadsheets, map columns, preview rows, catch duplicates, and confirm before anything is saved.",
    icon: FileSpreadsheet,
  },
];

const steps = [
  {
    num: "01",
    title: "Create your account",
    description: "Start your private workspace with Firebase authentication and INR defaults.",
  },
  {
    num: "02",
    title: "Add or import transactions",
    description: "Log entries manually or bring existing records in via CSV and Excel mapping.",
  },
  {
    num: "03",
    title: "Monitor your cash flow",
    description: "See balances, category breakdowns, and net savings update from real ledger entries.",
  },
  {
    num: "04",
    title: "Set budgets & limits",
    description: "Allocate monthly spending targets and catch category overruns early.",
  },
  {
    num: "05",
    title: "Track long-term goals",
    description: "Measure steady progress toward emergency funds and future milestones.",
  },
];

export default function MarketingHomePage() {
  return (
    <main>
      {/* Hero */}
      <section className="mx-auto w-full max-w-6xl px-5 pt-20 pb-16 sm:px-6 sm:pt-28 sm:pb-20">
        <div className="mx-auto max-w-3xl text-center">
          <Badge variant="muted" className="mb-5">
            Personal Finance · Free &amp; Private Workspace
          </Badge>
          <h1 className="text-4xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-6xl leading-[1.08]">
            Take Control of Your Money. Build a Better Financial Future.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Track your income, manage expenses, plan your savings, and
            understand your financial life in one calm, thoughtfully designed
            space.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/register">
              <Button size="lg">
                Get Started
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
            <Link href="/features">
              <Button size="lg" variant="outline">
                Explore Features
              </Button>
            </Link>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Completely free · Default INR formatting · Exact integer ledger
          </p>
        </div>

        {/* Product Preview */}
        <FadeIn delay={0.12} className="mt-14 sm:mt-16">
          <ProductPreview />
        </FadeIn>
      </section>

      {/* Features */}
      <section className="border-t border-border bg-surface/40">
        <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-6">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
              Capabilities
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
              Everything you need for daily financial clarity
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Designed without clutter, gimmicks, or confusing spreadsheets.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featureCards.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="rounded-xl border border-border bg-surface p-6 transition-colors hover:border-muted-foreground/30"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface-muted text-foreground">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-foreground">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="border-t border-border">
        <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-6">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
              How It Works
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
              A structured workflow from first entry to clear reports
            </h2>
          </div>

          <ol className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {steps.map((step) => (
              <li
                key={step.num}
                className="rounded-xl border border-border bg-surface p-5"
              >
                <span className="font-mono text-xs text-income">{step.num}</span>
                <h3 className="mt-3 text-sm font-semibold text-foreground">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Benefits / Privacy */}
      <section className="border-t border-border bg-surface/40">
        <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-8 px-5 py-20 sm:px-6 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
              Accuracy &amp; Privacy
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
              Built like a real ledger, isolated for your peace of mind
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              XpenserPro stores amounts as exact integer paise so ₹100.50 never
              turns into rounding drift. Internal account transfers stay
              separate from income and expenses, and Firestore Security Rules
              keep every user&apos;s workspace strictly private.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/about">
                <Button variant="outline" size="sm">
                  Learn about our approach
                </Button>
              </Link>
              <Link href="/register">
                <Button size="sm">Create free account</Button>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-border bg-surface p-5">
              <Lock className="h-4 w-4 text-income" aria-hidden="true" />
              <h3 className="mt-3 text-sm font-semibold">User Isolation</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Deny-by-default rules restrict reads and writes to your authenticated UID.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-5">
              <BarChart3 className="h-4 w-4 text-info" aria-hidden="true" />
              <h3 className="mt-3 text-sm font-semibold">No Double Counting</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Income, expenses, and internal transfers are tracked separately in summaries.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-5 sm:col-span-2">
              <ReceiptText className="h-4 w-4 text-gold" aria-hidden="true" />
              <h3 className="mt-3 text-sm font-semibold">Indian Rupee Ready</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Native ₹ formatting using <span className="font-mono text-foreground">en-IN</span> grouping across every KPI, table, and export.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-border">
        <div className="mx-auto w-full max-w-3xl px-5 py-20 sm:px-6">
          <div className="mb-8 text-center">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
              FAQ
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
              Frequently asked questions
            </h2>
          </div>
          <FaqAccordion />
          <div className="mt-6 text-center">
            <Link href="/faq" className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors">
              View full FAQ page &rarr;
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
