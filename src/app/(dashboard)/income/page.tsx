import * as React from "react";
import { LedgerKindWorkspace } from "@/components/transactions/LedgerKindWorkspace";
import { Skeleton } from "@/components/ui";

export default function IncomePage() {
  return (
    <React.Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <LedgerKindWorkspace mode="income" />
    </React.Suspense>
  );
}
