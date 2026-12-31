import Link from "next/link";
import { LiveYear } from "@/components/providers/DateTimeProvider";
import { XpenserProLogo } from "@/components/ui";

export function MarketingFooter() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-10 px-5 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div className="space-y-3 sm:col-span-2 lg:col-span-1">
          <XpenserProLogo />
          <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
            Your Money. Your Clarity. Your Future. A free, private personal
            finance workspace built for accurate everyday money tracking.
          </p>
        </div>

        <div className="space-y-3">
          <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
            Product
          </h2>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>
              <Link href="/features" className="hover:text-foreground transition-colors">
                Features
              </Link>
            </li>
            <li>
              <Link href="/dashboard" className="hover:text-foreground transition-colors">
                Dashboard
              </Link>
            </li>
            <li>
              <Link href="/faq" className="hover:text-foreground transition-colors">
                FAQ
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
            Company
          </h2>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>
              <Link href="/about" className="hover:text-foreground transition-colors">
                About
              </Link>
            </li>
            <li>
              <Link href="/register" className="hover:text-foreground transition-colors">
                Create Account
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-foreground transition-colors">
                Sign In
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
            Legal &amp; Support
          </h2>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>
              <span className="cursor-default">Privacy Policy (Coming Soon)</span>
            </li>
            <li>
              <span className="cursor-default">Terms of Service (Coming Soon)</span>
            </li>
            <li>
              <a
                href="mailto:support@XpenserPro.local"
                className="hover:text-foreground transition-colors"
              >
                Contact
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-2 px-5 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:px-6">
          <p>&copy; <LiveYear /> XpenserPro. Completely free personal finance platform.</p>
          <p className="font-mono text-[11px]">Built for INR · Exact Integer Ledger</p>
        </div>
      </div>
    </footer>
  );
}
