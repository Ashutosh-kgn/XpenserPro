import * as React from "react";
import { IntelligenceWorkspace } from "@/components/intelligence/IntelligenceWorkspace";
import { Skeleton } from "@/components/ui";

export default function IntelligencePage() {
  return (
    <React.Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <IntelligenceWorkspace />
    </React.Suspense>
  );
}
