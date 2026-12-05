import { hashPasswordForStorage, verifyPasswordHash } from "./password";
import {
  clearSessionRecord,
  readSessionRecord,
  readUserStore,
  writeSessionRecord,
  writeUserStore,
} from "./storage";
import type { LocalDemoSession, LocalDemoUser, SafeAuthUser } from "./types";

export const SESSION_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function toSafeUser(user: LocalDemoUser): SafeAuthUser {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
  };
}

function createId(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return `user-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

export function getActiveSessionUser(nowTs = Date.now()): {
  user: SafeAuthUser | null;
  storeError: string | null;
} {
  const storeRes = readUserStore();
  if (!storeRes.ok) {
    return { user: null, storeError: storeRes.error };
  }

  const sessionRes = readSessionRecord();
  if (!sessionRes.ok) {
    clearSessionRecord();
    return { user: null, storeError: null };
  }

  const session = sessionRes.data;
  if (!session) {
    return { user: null, storeError: null };
  }

  if (session.expiresAt <= nowTs) {
    clearSessionRecord();
    return { user: null, storeError: null };
  }

  const users = storeRes.data?.users ?? [];
  const matched = users.find((u) => u.id === session.userId);
  if (!matched) {
    clearSessionRecord();
    return { user: null, storeError: null };
  }

  return { user: toSafeUser(matched), storeError: null };
}

export async function signUpLocalUser(input: {
  fullName: string;
  email: string;
  password: string;
}): Promise<SafeAuthUser> {
  const fullName = input.fullName.trim();
  const rawEmail = input.email.trim();
  const normalized = normalizeEmail(rawEmail);

  if (!fullName || fullName.length > 100) {
    throw new Error("Full name is required (max 100 characters).");
  }
  if (!normalized || !normalized.includes("@")) {
    throw new Error("Please enter a valid email address.");
  }
  if (input.password.length < 8) {
    throw new Error("Password must be at least 8 characters.");
  }

  const storeRes = readUserStore();
  if (!storeRes.ok) {
    throw new Error(storeRes.error);
  }

  const existingUsers = storeRes.data?.users ?? [];
  if (existingUsers.some((u) => u.normalizedEmail === normalized)) {
    throw new Error("An account with this email already exists in this browser.");
  }

  const { saltHex, hashHex } = await hashPasswordForStorage(input.password);
  const now = Date.now();
  const newUser: LocalDemoUser = {
    id: createId(),
    fullName,
    email: rawEmail,
    normalizedEmail: normalized,
    passwordSalt: saltHex,
    passwordHash: hashHex,
    createdAt: now,
  };

  const saved = writeUserStore({
    version: 1,
    users: [...existingUsers, newUser],
  });
  if (!saved) {
    throw new Error("Unable to save local account to browser storage.");
  }

  const session: LocalDemoSession = {
    version: 1,
    userId: newUser.id,
    issuedAt: now,
    expiresAt: now + SESSION_LIFETIME_MS,
  };
  writeSessionRecord(session);

  return toSafeUser(newUser);
}

export async function signInLocalUser(input: {
  email: string;
  password: string;
}): Promise<SafeAuthUser> {
  const normalized = normalizeEmail(input.email);
  if (!normalized || !input.password) {
    throw new Error("Email or password is incorrect.");
  }

  const storeRes = readUserStore();
  if (!storeRes.ok) {
    throw new Error(storeRes.error);
  }

  const users = storeRes.data?.users ?? [];
  const matched = users.find((u) => u.normalizedEmail === normalized);
  if (!matched) {
    throw new Error("Email or password is incorrect.");
  }

  const valid = await verifyPasswordHash(
    input.password,
    matched.passwordSalt,
    matched.passwordHash,
  );
  if (!valid) {
    throw new Error("Email or password is incorrect.");
  }

  const now = Date.now();
  writeSessionRecord({
    version: 1,
    userId: matched.id,
    issuedAt: now,
    expiresAt: now + SESSION_LIFETIME_MS,
  });

  return toSafeUser(matched);
}

export function signOutLocalUser(): void {
  clearSessionRecord();
}
