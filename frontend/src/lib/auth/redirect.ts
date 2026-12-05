export const DEFAULT_APP_HOME = "/dashboard";

/**
 * Allow only local relative paths beginning with a single '/'.
 * Rejects protocol URLs, protocol-relative '//', backslashes, and external hosts.
 */
export function sanitizeNextPath(
  nextParam: string | null | undefined,
  fallback = DEFAULT_APP_HOME,
): string {
  if (!nextParam) return fallback;
  const trimmed = nextParam.trim();
  if (!trimmed.startsWith("/")) return fallback;
  if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return fallback;
  if (trimmed.includes("\\") || trimmed.includes("://")) return fallback;
  if (trimmed === "/login" || trimmed === "/signup") return fallback;
  return trimmed;
}

export function getPublicLandingUrl(): string {
  return process.env.NEXT_PUBLIC_LANDING_URL || "http://localhost:3001";
}
