"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Info } from "lucide-react";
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
  useToast,
} from "@/components/ui";
import {
  formatFirebaseAuthError,
  loginWithEmail,
  loginWithGoogle,
} from "@/services/authService";
import { loginSchema } from "@/utils/validation";

export default function LoginPage() {
  const router = useRouter();
  const { notify } = useToast();
  const { firebaseReady, user } = useAuth();

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [errors, setErrors] = React.useState<{ email?: string; password?: string; form?: string }>({});
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (firebaseReady && user) {
      router.replace("/dashboard");
    }
  }, [firebaseReady, user, router]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrors({});

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setErrors({ email: flat.email?.[0], password: flat.password?.[0] });
      return;
    }

    setSubmitting(true);
    try {
      await loginWithEmail(parsed.data);
      notify({ title: "Welcome back", variant: "success" });
      router.replace("/dashboard");
    } catch (error) {
      setErrors({ form: formatFirebaseAuthError(error) });
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setErrors({});
    setSubmitting(true);
    try {
      await loginWithGoogle();
      notify({ title: "Signed in with Google", variant: "success" });
      router.replace("/dashboard");
    } catch (error) {
      setErrors({ form: formatFirebaseAuthError(error) });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="w-full">
      <CardHeader className="pb-4">
        <CardTitle className="text-xl">Sign in to XpenserPro</CardTitle>
        <CardDescription>
          Access your private financial ledger, budgets, and goals.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {!firebaseReady ? (
          <div className="flex gap-2.5 rounded-lg border border-gold/30 bg-gold/10 p-3 text-xs text-foreground">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
            <p className="leading-relaxed">
              Firebase credentials are not yet set in{" "}
              <code className="font-mono">.env.local</code>. Add your keys to
              enable live authentication.
            </p>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="login-email">Email</Label>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
            />
            <FieldError message={errors.email} />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="login-password">Password</Label>
              <Link
                href="/forgot-password"
                className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                Forgot password?
              </Link>
            </div>
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
            />
            <FieldError message={errors.password} />
          </div>

          {errors.form ? (
            <p role="alert" className="rounded-lg border border-expense/30 bg-expense/10 px-3 py-2 text-xs text-expense">
              {errors.form}
            </p>
          ) : null}

          <Button type="submit" className="w-full" isLoading={submitting} disabled={!firebaseReady}>
            Sign In
          </Button>
        </form>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-border" />
          </div>
          <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
            <span className="bg-surface px-2 font-mono text-muted-foreground">or</span>
          </div>
        </div>

        <Button
          variant="outline"
          className="w-full"
          onClick={handleGoogle}
          disabled={!firebaseReady || submitting}
        >
          Continue with Google
        </Button>

        <p className="text-center text-xs text-muted-foreground">
          New to XpenserPro?{" "}
          <Link href="/register" className="font-medium text-foreground hover:underline">
            Create an account
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
