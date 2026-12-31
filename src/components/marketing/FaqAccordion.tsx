"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/utils/cn";

export interface FaqItem {
  question: string;
  answer: string;
}

export const defaultFaqItems: FaqItem[] = [
  {
    question: "Is XpenserPro free to use?",
    answer:
      "Yes. XpenserPro is completely free with no subscription tiers, hidden paywalls, or advertising.",
  },
  {
    question: "How is my financial data kept private?",
    answer:
      "Every registered user receives an isolated workspace under their own Firebase user ID. Deny-by-default Firestore Security Rules prevent any account from reading or modifying another user's records.",
  },
  {
    question: "Does XpenserPro connect directly to my bank account?",
    answer:
      "No. Accounts in XpenserPro are manual ledgers designed for clarity and privacy. You record transactions manually or import CSV/XLSX statements when convenient.",
  },
  {
    question: "What currency and number formatting does XpenserPro support?",
    answer:
      "XpenserPro defaults to Indian Rupees (INR) using exact integer paise storage and en-IN number formatting (for example, ₹1,50,000.00) to avoid floating-point rounding drift.",
  },
  {
    question: "Can I import transactions from CSV or Excel?",
    answer:
      "Yes. XpenserPro includes a guided CSV/XLSX import workflow with column mapping, validation, duplicate detection, and a preview step before anything is saved.",
  },
  {
    question: "How do budgets and financial reports work?",
    answer:
      "You can define weekly, monthly, or category-specific budgets and track real-time consumption against actual logged expenses. Reports are generated directly from your ledger and can be exported to CSV or printed.",
  },
];

export function FaqAccordion({ items = defaultFaqItems }: { items?: FaqItem[] }) {
  const [openIndex, setOpenIndex] = React.useState<number | null>(0);

  return (
    <div className="divide-y divide-border rounded-xl border border-border bg-surface">
      {items.map((item, index) => {
        const isOpen = openIndex === index;
        return (
          <div key={item.question}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIndex(isOpen ? null : index)}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-foreground transition-colors hover:bg-surface-muted/50 cursor-pointer"
            >
              <span>{item.question}</span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150",
                  isOpen && "rotate-180",
                )}
                aria-hidden="true"
              />
            </button>
            {isOpen ? (
              <div className="px-5 pb-4 text-sm leading-relaxed text-muted-foreground">
                {item.answer}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
