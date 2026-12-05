import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { ApiError } from "./errors";

/**
 * Local demo endpoints must never be served from a static cache: the dashboard
 * polls and expects the newest telemetry on every request.
 */
const NO_STORE = { "Cache-Control": "no-store" } as const;

export function jsonOk<T extends Record<string, unknown>>(payload: T, status = 200) {
  return NextResponse.json({ ok: true, ...payload }, { status, headers: NO_STORE });
}

export function jsonError(status: number, message: string, details?: unknown) {
  const body: { ok: false; error: string; details?: unknown } = { ok: false, error: message };
  if (details !== undefined) {
    body.details = details;
  }
  return NextResponse.json(body, { status, headers: NO_STORE });
}

/**
 * Read a JSON body, mapping malformed JSON to a 400 instead of a generic 500.
 */
export async function readJsonBody(request: Request): Promise<unknown> {
  const text = await request.text();
  if (text.trim().length === 0) {
    throw new ApiError(400, "Request body is required");
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new ApiError(400, "Invalid JSON request body");
  }
}

/**
 * Read an optional JSON body (used by routes such as /api/sim where an empty
 * body is allowed).
 */
export async function readOptionalJsonBody(request: Request): Promise<unknown> {
  const text = await request.text();
  if (text.trim().length === 0) {
    return {};
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new ApiError(400, "Invalid JSON request body");
  }
}

export function handleRouteError(error: unknown) {
  if (error instanceof ZodError) {
    const firstIssue = error.issues[0];
    const fieldPath = firstIssue?.path?.length ? `${firstIssue.path.join(".")}: ` : "";
    const message = firstIssue ? `${fieldPath}${firstIssue.message}` : "Invalid request payload";
    return jsonError(400, message);
  }

  if (error instanceof ApiError) {
    return jsonError(error.status, error.message, error.details);
  }

  // Unexpected failures are logged server-side but never sent to the client.
  console.error("[api] unexpected error", error);
  return jsonError(500, "Internal server error");
}
