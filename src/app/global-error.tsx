"use client";

import * as React from "react";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    if (process.env.NODE_ENV === "development") {
      console.error("XpenserPro global error:", error);
    }
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center bg-[#090b0f] px-5 py-16 text-center text-[#f4f5f7] antialiased">
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white/[0.04] p-8">
          <h1 className="text-xl font-semibold tracking-tight">
            XpenserPro encountered a critical error
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-400">
            The application shell could not be rendered. Please try reloading.
            Your financial records remain safely stored in Firestore.
          </p>
          {error.digest ? (
            <p className="mt-3 font-mono text-[11px] text-zinc-500">
              Reference: {error.digest}
            </p>
          ) : null}
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={reset}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500 transition-colors"
            >
              Try Again
            </button>
            <Link
              href="/"
              className="rounded-lg border border-white/15 px-4 py-2 text-sm font-medium text-zinc-200 hover:bg-white/5 transition-colors"
            >
              Return Home
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
