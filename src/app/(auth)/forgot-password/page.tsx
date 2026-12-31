"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Info } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FieldError,
  Input,
  Label,
} from "@/components/ui";
import {
  formatFirebaseAuthError,
  requestPasswordReset,
} from "@/services/authService";
import { forgotPasswordSchema } from "@/utils/validation";

export default function ForgotPasswordPage() {
  const { firebaseReady } = useAuth();
  const [email, setEmail] = React.useState("");
  const [error, setError] = React.useState<string | undefined>();
  const [formError, setFormError] = React.useState<string | undefined>();
  const [sent, setSent] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(undefined);
    setFormError(undefined);

    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.flatten().fieldErrors.email?.[0]);
      return;
    }

    setSubmitting(true);
    try {
      await requestPasswordReset(parsed.data.email);
      setSent(true);
    } catch (err) {
      setFormError(formatFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="w-full">
      <CardHeader className="pb-4">
        <CardTitle className="text-xl">Reset your password</CardTitle>
        <CardDescription>
          Enter the email linked to your XpenserPro account and we&apos;ll send a
          password reset link.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {!firebaseReady ? (
          <div className="flex gap-2.5 rounded-lg border border-gold/30 bg-gold/10 p-3 text-xs text-foreground">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
            <p className="leading-relaxed">
              Firebase credentials are not yet set in{" "}
              <code className="font-mono">.env.local</code>.
            </p>
          </div>
        ) : null}

        {sent ? (
          <div className="rounded-lg border border-income/30 bg-income/10 p-4 text-xs text-foreground space-y-2">
            <div className="flex items-center gap-2 font-semibold text-income">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Reset email requested
            </div>
            <p className="text-muted-foreground leading-relaxed">
              If an account exists for <span className="font-mono text-foreground">{email}</span>,
              check your inbox for the reset link.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="reset-email">Email</Label>
              <Input
                id="reset-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={error}
              />
              <FieldError message={error} />
            </div>

            {formError ? (
              <p role="alert" className="rounded-lg border border-expense/30 bg-expense/10 px-3 py-2 text-xs text-expense">
                {formError}
              </p>
            ) : null}

            <Button type="submit" className="w-full" isLoading={submitting} disabled={!firebaseReady}>
              Send Reset Link
            </Button>
          </form>
        )}

        <p className="text-center text-xs text-muted-foreground">
          Remembered your password?{" "}
          <Link href="/login" className="font-medium text-foreground hover:underline">
            Back to Sign In
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
