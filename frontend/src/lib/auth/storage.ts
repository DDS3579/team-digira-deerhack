import type {
  AuthStorageReadResult,
  LocalDemoSession,
  LocalDemoUser,
  LocalDemoUserStore,
} from "./types";

export const AUTH_USERS_STORAGE_KEY = "alaichi_auth_users_v1";
export const AUTH_SESSION_STORAGE_KEY = "alaichi_auth_session_v1";

function getStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isValidUserRecord(item: unknown): item is LocalDemoUser {
  if (!item || typeof item !== "object") return false;
  const u = item as Record<string, unknown>;
  return (
    typeof u.id === "string" &&
    typeof u.fullName === "string" &&
    typeof u.email === "string" &&
    typeof u.normalizedEmail === "string" &&
    typeof u.passwordSalt === "string" &&
    typeof u.passwordHash === "string" &&
    typeof u.createdAt === "number"
  );
}

export function readUserStore(): AuthStorageReadResult<LocalDemoUserStore> {
  const storage = getStorage();
  if (!storage) {
    return { ok: false, error: "Browser localStorage is unavailable." };
  }

  let raw: string | null = null;
  try {
    raw = storage.getItem(AUTH_USERS_STORAGE_KEY);
  } catch {
    return { ok: false, error: "Unable to read localStorage." };
  }

  if (raw === null) {
    return { ok: true, data: null };
  }

  try {
    const parsed = JSON.parse(raw) as Partial<LocalDemoUserStore>;
    if (
      !parsed ||
      typeof parsed !== "object" ||
      parsed.version !== 1 ||
      !Array.isArray(parsed.users) ||
      !parsed.users.every(isValidUserRecord)
    ) {
      return {
        ok: false,
        error: "Stored local user registry has an unsupported or corrupt format.",
        rawValue: raw,
      };
    }
    return { ok: true, data: { version: 1, users: parsed.users } };
  } catch {
    return {
      ok: false,
      error: "Stored local user registry contains malformed JSON.",
      rawValue: raw,
    };
  }
}

export function writeUserStore(store: LocalDemoUserStore): boolean {
  const storage = getStorage();
  if (!storage) return false;
  try {
    storage.setItem(AUTH_USERS_STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

/**
 * Preserve the raw corrupt value under a timestamped backup key before resetting.
 */
export function backupAndResetCorruptUserStore(): boolean {
  const storage = getStorage();
  if (!storage) return false;
  try {
    const raw = storage.getItem(AUTH_USERS_STORAGE_KEY);
    if (raw !== null) {
      const backupKey = `${AUTH_USERS_STORAGE_KEY}_corrupt_backup_${Date.now()}`;
      storage.setItem(backupKey, raw);
    }
    storage.setItem(
      AUTH_USERS_STORAGE_KEY,
      JSON.stringify({ version: 1, users: [] } satisfies LocalDemoUserStore),
    );
    return true;
  } catch {
    return false;
  }
}

export function readSessionRecord(): AuthStorageReadResult<LocalDemoSession> {
  const storage = getStorage();
  if (!storage) {
    return { ok: false, error: "Browser localStorage is unavailable." };
  }

  let raw: string | null = null;
  try {
    raw = storage.getItem(AUTH_SESSION_STORAGE_KEY);
  } catch {
    return { ok: false, error: "Unable to read session from localStorage." };
  }

  if (raw === null) {
    return { ok: true, data: null };
  }

  try {
    const parsed = JSON.parse(raw) as Partial<LocalDemoSession>;
    if (
      !parsed ||
      typeof parsed !== "object" ||
      parsed.version !== 1 ||
      typeof parsed.userId !== "string" ||
      typeof parsed.issuedAt !== "number" ||
      typeof parsed.expiresAt !== "number"
    ) {
      return {
        ok: false,
        error: "Stored local session is invalid or corrupt.",
        rawValue: raw,
      };
    }
    return {
      ok: true,
      data: {
        version: 1,
        userId: parsed.userId,
        issuedAt: parsed.issuedAt,
        expiresAt: parsed.expiresAt,
      },
    };
  } catch {
    return {
      ok: false,
      error: "Stored local session contains malformed JSON.",
      rawValue: raw,
    };
  }
}

export function writeSessionRecord(session: LocalDemoSession): boolean {
  const storage = getStorage();
  if (!storage) return false;
  try {
    storage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(session));
    return true;
  } catch {
    return false;
  }
}

export function clearSessionRecord(): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(AUTH_SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors in restricted browser modes.
  }
}
