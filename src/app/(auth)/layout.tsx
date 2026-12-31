import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { XpenserProLogo, ThemeToggle } from "@/components/ui";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-5 sm:px-6">
        <Link href="/" aria-label="XpenserPro home">
          <XpenserProLogo />
        </Link>
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Home
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-10">
        <div className="w-full max-w-md">{children}</div>
      </main>

      <footer className="py-6 text-center font-mono text-[11px] text-muted-foreground">
        Private workspace · Isolated by Firebase Auth &amp; Firestore Rules
      </footer>
    </div>
  );
}
