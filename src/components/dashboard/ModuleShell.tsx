import { Badge, EmptyState } from "@/components/ui";

export function ModuleShell({
  title,
  description,
  stageLabel,
  emptyTitle,
  emptyDescription,
  icon,
}: {
  title: string;
  description: string;
  stageLabel: string;
  emptyTitle: string;
  emptyDescription: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        </div>
        <Badge variant="muted">{stageLabel}</Badge>
      </div>

      <EmptyState
        icon={icon}
        title={emptyTitle}
        description={emptyDescription}
      />
    </div>
  );
}
