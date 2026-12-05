"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import {
  backupAndResetCorruptUserStore,
  DEFAULT_APP_HOME,
  getActiveSessionUser,
  sanitizeNextPath,
  signInLocalUser,
  signOutLocalUser,
  signUpLocalUser,
} from "@/lib/auth/index";
import type { SafeAuthUser } from "@/lib/auth/index";

interface AuthContextValue {
  user: SafeAuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  storeError: string | null;
  signUp: (input: { fullName: string; email: string; password: string }) => Promise<SafeAuthUser>;
  signIn: (input: { email: string; password: string }) => Promise<SafeAuthUser>;
  signOut: () => void;
  resetCorruptStore: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const PUBLIC_ROUTES = new Set(["/", "/login", "/signup"]);
const AUTH_ONLY_ROUTES = new Set(["/login", "/signup"]);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SafeAuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [storeError, setStoreError] = useState<string | null>(null);

  const hydrate = useCallback(() => {
    const res = getActiveSessionUser();
    setUser(res.user);
    setStoreError(res.storeError);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => hydrate(), 0);
    return () => clearTimeout(timer);
  }, [hydrate]);

  const signUp = useCallback(
    async (input: { fullName: string; email: string; password: string }) => {
      const created = await signUpLocalUser(input);
      setUser(created);
      setStoreError(null);
      return created;
    },
    [],
  );

  const signIn = useCallback(async (input: { email: string; password: string }) => {
    const loggedIn = await signInLocalUser(input);
    setUser(loggedIn);
    setStoreError(null);
    return loggedIn;
  }, []);

  const signOut = useCallback(() => {
    signOutLocalUser();
    setUser(null);
  }, []);

  const resetCorruptStore = useCallback(() => {
    backupAndResetCorruptUserStore();
    setStoreError(null);
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      isLoading,
      storeError,
      signUp,
      signIn,
      signOut,
      resetCorruptStore,
    }),
    [user, isLoading, storeError, signUp, signIn, signOut, resetCorruptStore],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside an AuthProvider.");
  }
  return ctx;
}

export function AuthBoundary({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuthContext();
  const pathname = usePathname();
  const router = useRouter();

  const isPublicRoute = PUBLIC_ROUTES.has(pathname);
  const isAuthOnlyPage = AUTH_ONLY_ROUTES.has(pathname);

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated && !isPublicRoute) {
      const safeNext = sanitizeNextPath(pathname, DEFAULT_APP_HOME);
      router.replace(`/login?next=${encodeURIComponent(safeNext)}`);
      return;
    }

    if (isAuthenticated && isAuthOnlyPage) {
      const params =
        typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
      const target = sanitizeNextPath(params?.get("next"), DEFAULT_APP_HOME);
      router.replace(target);
    }
  }, [isAuthenticated, isLoading, isPublicRoute, isAuthOnlyPage, pathname, router]);

  if (pathname === "/") {
    return <>{children}</>;
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30 text-sm text-slate-600">
        <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
        Checking local session…
      </div>
    );
  }

  if (!isAuthenticated && !isPublicRoute) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30 text-sm text-slate-600">
        Redirecting to sign in…
      </div>
    );
  }

  if (isAuthenticated && isAuthOnlyPage) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30 text-sm text-slate-600">
        Redirecting to workspace…
      </div>
    );
  }

  return <>{children}</>;
}
