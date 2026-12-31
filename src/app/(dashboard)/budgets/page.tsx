import * as React from "react";
import { BudgetsWorkspace } from "@/components/budgets/BudgetsWorkspace";
import { Skeleton } from "@/components/ui";

export default function BudgetsPage() {
  return (
    <React.Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <BudgetsWorkspace />
    </React.Suspense>
  );
}
