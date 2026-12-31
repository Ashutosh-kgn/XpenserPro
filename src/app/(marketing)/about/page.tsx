import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Button } from "@/components/ui";

export const metadata: Metadata = {
  title: "About",
  description:
    "Learn about XpenserPro's principles: financial clarity, exact arithmetic, user privacy, and calm design.",
};

export default function AboutPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-16 sm:px-6 sm:py-20 space-y-10">
      <div>
        <Badge variant="muted" className="mb-4">
          About XpenserPro
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Calm, accurate personal finance software without the noise
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
          XpenserPro was designed around a straightforward idea: managing personal
          money should feel transparent, private, and mathematically reliable—not
          like an ad-heavy spreadsheet or a noisy social feed.
        </p>
      </div>

      <div className="space-y-6 border-t border-border pt-8">
        <section>
          <h2 className="text-lg font-semibold tracking-tight">
            Exact Integer Accounting
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Monetary values are stored as integer paise rather than floating-point
            decimals. Transfers between your own accounts are separated from
            income and expenses so dashboard metrics never double-count activity.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold tracking-tight">
            Privacy by Architecture
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Each user&apos;s workspace lives under their own Firebase user path
            protected by deny-by-default Firestore Security Rules. XpenserPro does
            not ask for live bank credentials.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold tracking-tight">
            Honest Product Philosophy
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            We do not invent testimonials, growth metrics, or investment return
            promises. Preview screens clearly label sample data, while live
            dashboards compute strictly from your own records.
          </p>
        </section>
      </div>

      <div className="flex flex-wrap gap-3 border-t border-border pt-8">
        <Link href="/register">
          <Button>Create Account</Button>
        </Link>
        <Link href="/features">
          <Button variant="outline">Explore Features</Button>
        </Link>
      </div>
    </main>
  );
}
