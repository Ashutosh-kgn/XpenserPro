import type { Metadata } from "next";
import Link from "next/link";
import { FaqAccordion } from "@/components/marketing/FaqAccordion";
import { Badge, Button } from "@/components/ui";

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "Answers to common questions about XpenserPro accounts, privacy, imports, INR formatting, budgets, and reports.",
};

export default function FaqPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-16 sm:px-6 sm:py-20">
      <div className="mb-10">
        <Badge variant="muted" className="mb-4">
          FAQ
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Frequently asked questions
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
          Clear answers on how XpenserPro handles accounts, privacy, currency
          formatting, imports, and reporting.
        </p>
      </div>

      <FaqAccordion />

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface p-6">
        <div>
          <h2 className="text-sm font-semibold text-foreground">
            Ready to organize your finances?
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Create your free private workspace in seconds.
          </p>
        </div>
        <Link href="/register">
          <Button size="sm">Get Started</Button>
        </Link>
      </div>
    </main>
  );
}
