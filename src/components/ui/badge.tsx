import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/utils/cn";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[11px] font-medium tracking-tight border",
  {
    variants: {
      variant: {
        default: "border-border bg-surface-muted text-foreground",
        income: "border-income/25 bg-income/10 text-income",
        expense: "border-expense/25 bg-expense/10 text-expense",
        info: "border-info/25 bg-info/10 text-info",
        gold: "border-gold/25 bg-gold/10 text-gold",
        muted: "border-border bg-transparent text-muted-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
