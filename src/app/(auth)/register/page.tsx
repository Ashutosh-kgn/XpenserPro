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
  loginWithGoogle,
  registerWithEmail,
} from "@/services/authService";
import { registerSchema } from "@/utils/validation";

export default function RegisterPage() {
  const router = useRouter();
  const { notify } = useToast();
  const { firebaseReady, user } = useAuth();

  const [displayName, setDisplayName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [errors, setErrors] = React.useState<{
    displayName?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
    form?: string;
  }>({});
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (firebaseReady && user) {
      router.replace("/dashboard");
    }
  }, [firebaseReady, user, router]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrors({});

    const parsed = registerSchema.safeParse({
      displayName,
      email,
      password,
      confirmPassword,
    });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setErrors({
        displayName: flat.displayName?.[0],
        email: flat.email?.[0],
        password: flat.password?.[0],
        confirmPassword: flat.confirmPassword?.[0],
      });
      return;
    }

    setSubmitting(true);
    try {
      await registerWithEmail({
        displayName: parsed.data.displayName,
        email: parsed.data.email,
        password: parsed.data.password,
      });
      notify({
        title: "Workspace created",
        description: "Default categories and INR settings are ready.",
        variant: "success",
      });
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
        <CardTitle className="text-xl">Create your account</CardTitle>
        <CardDescription>
          Free private workspace with INR defaults and isolated Firestore storage.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {!firebaseReady ? (
          <div className="flex gap-2.5 rounded-lg border border-gold/30 bg-gold/10 p-3 text-xs text-foreground">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
            <p className="leading-relaxed">
              Firebase credentials are not yet set in{" "}
              <code className="font-mono">.env.local</code>. Add your keys to
              enable live registration.
            </p>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="register-name">Full name</Label>
            <Input
              id="register-name"
              type="text"
              autoComplete="name"
              placeholder="Aarav Sharma"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              error={errors.displayName}
            />
            <FieldError message={errors.displayName} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="register-email">Email</Label>
            <Input
              id="register-email"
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
            <Label htmlFor="register-password">Password</Label>
            <Input
              id="register-password"
              type="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
            />
            <FieldError message={errors.password} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="register-confirm">Confirm password</Label>
            <Input
              id="register-confirm"
              type="password"
              autoComplete="new-password"
              placeholder="Repeat your password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={errors.confirmPassword}
            />
            <FieldError message={errors.confirmPassword} />
          </div>

          {errors.form ? (
            <p role="alert" className="rounded-lg border border-expense/30 bg-expense/10 px-3 py-2 text-xs text-expense">
              {errors.form}
            </p>
          ) : null}

          <Button type="submit" className="w-full" isLoading={submitting} disabled={!firebaseReady}>
            Create Account
          </Button>
        </form>

        <Button
          variant="outline"
          className="w-full"
          onClick={handleGoogle}
          disabled={!firebaseReady || submitting}
        >
          Continue with Google
        </Button>

        <p className="text-center text-xs text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-foreground hover:underline">
            Sign in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
