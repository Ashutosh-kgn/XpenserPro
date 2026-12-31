import * as React from "react";
import { DashboardOverview } from "@/components/dashboard/DashboardOverview";
import { Skeleton } from "@/components/ui";

export default function DashboardPage() {
  return (
    <React.Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <DashboardOverview />
    </React.Suspense>
  );
}
