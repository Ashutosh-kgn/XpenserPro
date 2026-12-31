import { cn } from "@/utils/cn";

export function FinoraLogo({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1"
          y="1"
          width="22"
          height="22"
          rx="6"
          className="fill-foreground"
        />
        <path
          d="M7 16.5V7.5H16.5"
          className="stroke-background"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M7 12.2H13.2"
          className="stroke-income"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      </svg>
      {!compact ? (
        <span className="text-sm font-semibold tracking-[0.14em] text-foreground">
          FINORA
        </span>
      ) : null}
    </span>
  );
}
