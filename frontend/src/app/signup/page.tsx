"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthCardShell } from "@/components/auth/AuthCardShell";
import { useAuth } from "@/hooks/use-auth";
import { DEFAULT_APP_HOME, sanitizeNextPath } from "@/lib/auth/index";

function SignupForm() {
  const { signUp, storeError, resetCorruptStore } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const nextParam = searchParams.get("next");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    const errors: Record<string, string> = {};

    const trimmedName = fullName.trim();
    if (!trimmedName) {
      errors.fullName = "Full name is required.";
    } else if (trimmedName.length > 100) {
      errors.fullName = "Full name must be 100 characters or fewer.";
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      errors.email = "Please enter a valid email address.";
    }

    if (password.length < 8) {
      errors.password = "Password must be at least 8 characters.";
    }

    if (password !== confirmPassword) {
      errors.confirmPassword = "Passwords do not match.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setBusy(true);
    try {
      await signUp({
        fullName: trimmedName,
        email: trimmedEmail,
        password,
      });
      setPassword("");
      setConfirmPassword("");
      const target = sanitizeNextPath(nextParam, DEFAULT_APP_HOME);
      router.replace(target);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to create local demo account.",
      );
    } finally {
      setBusy(false);
    }
  }

  const loginHref = nextParam
    ? `/login?next=${encodeURIComponent(sanitizeNextPath(nextParam))}`
    : "/login";

  return (
    <AuthCardShell
      title="Create a local demo account"
      subtitle="Set up a browser-stored operator profile for the Alaichi curing workspace."
    >
      {storeError && (
        <Alert className="border-red-300 bg-red-50 text-red-900">
          <AlertTitle className="text-xs font-semibold">Local Account Data Error</AlertTitle>
          <AlertDescription className="mt-1 space-y-2 text-xs">
            <p>{storeError}</p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={resetCorruptStore}
            >
              Backup Raw Data &amp; Reset Local Store
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="signup-name">Full Name</Label>
          <Input
            id="signup-name"
            type="text"
            autoComplete="name"
            placeholder="e.g. Sita Rai"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
          {fieldErrors.fullName && (
            <p className="text-xs text-red-600">{fieldErrors.fullName}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="signup-email">Email</Label>
          <Input
            id="signup-email"
            type="email"
            autoComplete="email"
            placeholder="operator@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          {fieldErrors.email && (
            <p className="text-xs text-red-600">{fieldErrors.email}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="signup-password">Password (minimum 8 characters)</Label>
          <div className="relative">
            <Input
              id="signup-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pr-10"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {fieldErrors.password && (
            <p className="text-xs text-red-600">{fieldErrors.password}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="signup-confirm">Confirm Password</Label>
          <Input
            id="signup-confirm"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Re-enter password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
          {fieldErrors.confirmPassword && (
            <p className="text-xs text-red-600">{fieldErrors.confirmPassword}</p>
          )}
        </div>

        {submitError && (
          <p role="alert" className="text-xs font-medium text-red-600">
            {submitError}
          </p>
        )}

        <Button type="submit" disabled={busy} className="w-full">
          {busy ? "Creating account…" : "Create Account"}
        </Button>
      </form>

      <p className="text-center text-xs text-slate-600">
        Already have a local demo account?{" "}
        <Link href={loginHref} className="font-semibold text-slate-900 underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </AuthCardShell>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f4f4f2]" />}>
      <SignupForm />
    </Suspense>
  );
}
