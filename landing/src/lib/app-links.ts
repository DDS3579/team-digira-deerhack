const DEFAULT_APP_URL = "http://localhost:3000";

export function getAppBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  const legacyDash = process.env.NEXT_PUBLIC_DASHBOARD_URL?.trim();
  if (legacyDash) {
    return legacyDash.replace(/\/dashboard\/?$/, "").replace(/\/+$/, "");
  }
  return DEFAULT_APP_URL;
}

export function getAppUrl(path: "/login" | "/signup" | "/dashboard"): string {
  return `${getAppBaseUrl()}${path}`;
}
