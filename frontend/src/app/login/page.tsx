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

function LoginForm() {
  const { signIn, storeError, resetCorruptStore } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const nextParam = searchParams.get("next");
  const signedOut = searchParams.get("signedOut") === "1";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setBusy(true);

    try {
      await signIn({ email, password });
      setPassword("");
      const target = sanitizeNextPath(nextParam, DEFAULT_APP_HOME);
      router.replace(target);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Email or password is incorrect.",
      );
    } finally {
      setBusy(false);
    }
  }

  const signupHref = nextParam
    ? `/signup?next=${encodeURIComponent(sanitizeNextPath(nextParam))}`
    : "/signup";

  return (
    <AuthCardShell
      title="Sign in to Alaichi"
      subtitle="Access the kiln monitoring workspace, Process Copilot, and batch passports."
    >
      {signedOut && (
        <Alert className="border-emerald-300 bg-emerald-50 text-emerald-950">
          <AlertTitle className="text-xs font-semibold">You have been signed out</AlertTitle>
          <AlertDescription className="text-xs">
            Your local session was cleared. Your local demo accounts remain saved in this browser.
          </AlertDescription>
        </Alert>
      )}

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
          <Label htmlFor="login-email">Email</Label>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="operator@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="login-password">Password</Label>
          <div className="relative">
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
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
        </div>

        {errorMsg && (
          <p role="alert" className="text-xs font-medium text-red-600">
            {errorMsg}
          </p>
        )}

        <Button type="submit" disabled={busy} className="w-full">
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <p className="text-center text-xs text-slate-600">
        Need a local demo account?{" "}
        <Link href={signupHref} className="font-semibold text-slate-900 underline underline-offset-4">
          Create account
        </Link>
      </p>
    </AuthCardShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f4f4f2]" />}>
      <LoginForm />
    </Suspense>
  );
}
