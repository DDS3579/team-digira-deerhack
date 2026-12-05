import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { StorageError } from "./storage";

export function jsonError(status: number, message: string) {
  return NextResponse.json({ ok: false, error: message }, { status });
}

export async function parseJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new StorageError(400, "Invalid JSON request body");
  }
}

export function handleRouteError(error: unknown) {
  if (error instanceof ZodError) {
    const firstIssue = error.issues[0];
    const fieldPath = firstIssue?.path?.length ? `${firstIssue.path.join(".")}: ` : "";
    const message = firstIssue ? `${fieldPath}${firstIssue.message}` : "Invalid request payload";
    return jsonError(400, message);
  }

  if (error instanceof StorageError) {
    return jsonError(error.status, error.message);
  }

  return jsonError(500, "Internal server error");
}
