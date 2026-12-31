import * as React from "react";
import { Skeleton } from "@/components/ui";
import { TransactionsWorkspace } from "@/components/transactions/TransactionsWorkspace";

export default function TransactionsPage() {
  return (
    <React.Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <TransactionsWorkspace />
    </React.Suspense>
  );
}
