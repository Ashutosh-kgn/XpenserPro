import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { Button, XpenserProLogo } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background px-5 py-16 text-center">
      <Link href="/" className="mb-6" aria-label="XpenserPro home">
        <XpenserProLogo />
      </Link>

      <div className="glass-surface w-full max-w-md rounded-2xl p-8">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-surface-muted text-muted-foreground">
          <Compass className="h-6 w-6" aria-hidden="true" />
        </div>

        <p className="font-mono text-xs uppercase tracking-widest text-income">
          404 · Page Not Found
        </p>
        <h1 className="mt-2 text-xl font-semibold tracking-tight text-foreground">
          We couldn&apos;t find that page
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          The route you requested does not exist or may have moved.
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link href="/dashboard">
            <Button variant="income" className="w-full sm:w-auto">
              Go to Dashboard
            </Button>
          </Link>
          <Link href="/">
            <Button variant="outline" className="w-full gap-2 sm:w-auto">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Home
            </Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
