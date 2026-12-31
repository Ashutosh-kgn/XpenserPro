"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2 } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui";

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, loading, firebaseReady } = useAuth();

  React.useEffect(() => {
    if (firebaseReady && !loading && !user) {
      router.replace("/login");
    }
  }, [firebaseReady, loading, user, router]);

  if (!firebaseReady) {
    return (
      <>
        <div hidden aria-hidden="true">
          {children}
        </div>
        <div className="mx-auto flex min-h-screen max-w-lg items-center justify-center p-6">
          <Card className="w-full">
            <CardHeader>
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface-muted text-gold">
                <KeyRound className="h-5 w-5" aria-hidden="true" />
              </div>
              <CardTitle>Firebase configuration required</CardTitle>
              <CardDescription>
                Add your public Firebase project credentials to{" "}
                <code className="font-mono text-foreground">.env.local</code> (or
                enable the local emulator) to sign in and unlock your private
                XpenserPro dashboard.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Link href="/">
                <Button variant="outline" size="sm">
                  Back to Home
                </Button>
              </Link>
              <Link href="/login">
                <Button size="sm">View Login Page</Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </>
    );
  }

  if (loading || !user) {
    return (
      <>
        <div hidden aria-hidden="true">
          {children}
        </div>
        <div
          className="flex min-h-screen items-center justify-center text-muted-foreground"
          role="status"
          aria-label="Checking authentication"
        >
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
        </div>
      </>
    );
  }

  return <>{children}</>;
}
