import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  FileSpreadsheet,
  PiggyBank,
  ReceiptText,
  SlidersHorizontal,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Badge, Button } from "@/components/ui";

export const metadata: Metadata = {
  title: "Features",
  description:
    "Explore transaction tracking, income and expense analytics, budgets, savings goals, accounts, and CSV/Excel imports in XpenserPro.",
};

const sections = [
  {
    icon: ReceiptText,
    title: "Transaction Ledger & Categories",
    body: "Log income, expenses, and internal account transfers with payment methods, dates, accounts, descriptions, and default or custom categories.",
  },
  {
    icon: TrendingUp,
    title: "Dedicated Income Tracking",
    body: "Monitor salary, freelance, business, investment, and rental income across monthly and yearly summaries.",
  },
  {
    icon: BarChart3,
    title: "Expense Breakdown & Analytics",
    body: "Analyze daily, weekly, monthly, and yearly spending habits with clear category distributions and trend comparisons.",
  },
  {
    icon: SlidersHorizontal,
    title: "Flexible Budget Planning",
    body: "Set weekly, monthly, or category-level budgets and see exact allocated, spent, remaining, and percentage consumed values.",
  },
  {
    icon: PiggyBank,
    title: "Savings & Financial Goals",
    body: "Create goals for emergency funds, education, travel, or major purchases, record contributions, and celebrate completed targets.",
  },
  {
    icon: Wallet,
    title: "Manual Multi-Account Organization",
    body: "Organize cash, bank, savings, and credit card accounts cleanly without linking live bank credentials.",
  },
  {
    icon: FileSpreadsheet,
    title: "Guided CSV & XLSX Import",
    body: "Upload statements, map columns, validate rows, detect potential duplicates, preview results, and confirm before importing.",
  },
];

export default function FeaturesPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-16 sm:px-6 sm:py-20">
      <div className="max-w-2xl">
        <Badge variant="muted" className="mb-4">
          Features
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Focused tools for organizing your entire financial life
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
          Every module in XpenserPro reads from the same exact integer-paise ledger
          so balances, budgets, and reports stay consistent.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {sections.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="rounded-xl border border-border bg-surface p-6"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface-muted text-foreground">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-base font-semibold tracking-tight">
                {item.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {item.body}
              </p>
            </div>
          );
        })}
      </div>

      <div className="mt-12 flex flex-wrap items-center gap-3 border-t border-border pt-8">
        <Link href="/register">
          <Button>
            Get Started Free
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </Link>
        <Link href="/faq">
          <Button variant="outline">Read FAQ</Button>
        </Link>
      </div>
    </main>
  );
}
