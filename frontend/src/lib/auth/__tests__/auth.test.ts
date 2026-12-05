import assert from "node:assert/strict";
import test from "node:test";
import {
  AUTH_SESSION_STORAGE_KEY,
  AUTH_USERS_STORAGE_KEY,
  backupAndResetCorruptUserStore,
  getActiveSessionUser,
  hashPasswordForStorage,
  readUserStore,
  sanitizeNextPath,
  signInLocalUser,
  signOutLocalUser,
  signUpLocalUser,
  verifyPasswordHash,
} from "../index";

function installMemoryStorage(): Map<string, string> {
  const map = new Map<string, string>();
  const storage = {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, String(value));
    },
  };
  Object.defineProperty(globalThis, "window", {
    value: { localStorage: storage },
    configurable: true,
  });
  return map;
}

test("PBKDF2 hashing produces unique salts and verifies passwords", async () => {
  const a = await hashPasswordForStorage("demo-pass-123");
  const b = await hashPasswordForStorage("demo-pass-123");
  assert.notEqual(a.saltHex, b.saltHex);
  assert.notEqual(a.hashHex, b.hashHex);
  assert.notEqual(a.hashHex, "demo-pass-123");

  assert.equal(await verifyPasswordHash("demo-pass-123", a.saltHex, a.hashHex), true);
  assert.equal(await verifyPasswordHash("wrong-pass", a.saltHex, a.hashHex), false);
});

test("sanitizeNextPath blocks external hosts, protocol-relative URLs, and backslashes", () => {
  assert.equal(sanitizeNextPath("/batches/B-01"), "/batches/B-01");
  assert.equal(sanitizeNextPath("//evil.com"), "/dashboard");
  assert.equal(sanitizeNextPath("https://evil.com"), "/dashboard");
  assert.equal(sanitizeNextPath("/\\evil.com"), "/dashboard");
  assert.equal(sanitizeNextPath("/login"), "/dashboard");
  assert.equal(sanitizeNextPath(null), "/dashboard");
});

test("signup, login, duplicate email, logout, and expired session lifecycle", async () => {
  const mem = installMemoryStorage();

  const user = await signUpLocalUser({
    fullName: "Test Operator",
    email: "Test@Example.com",
    password: "password123",
  });
  assert.equal(user.email, "Test@Example.com");

  // Duplicate email rejected (case-insensitive)
  await assert.rejects(
    () =>
      signUpLocalUser({
        fullName: "Dup",
        email: "test@example.com",
        password: "password123",
      }),
    /already exists/i,
  );

  // Plaintext password is not in localStorage
  const rawUsers = mem.get(AUTH_USERS_STORAGE_KEY) ?? "";
  assert.equal(rawUsers.includes("password123"), false);

  // Logout clears session but keeps users
  signOutLocalUser();
  assert.equal(mem.has(AUTH_SESSION_STORAGE_KEY), false);
  assert.equal(mem.has(AUTH_USERS_STORAGE_KEY), true);
  assert.equal(getActiveSessionUser().user, null);

  // Wrong password returns generic error
  await assert.rejects(
    () => signInLocalUser({ email: "test@example.com", password: "wrong-password" }),
    /Email or password is incorrect/,
  );

  // Correct password creates valid session
  const signedIn = await signInLocalUser({
    email: "test@example.com",
    password: "password123",
  });
  assert.equal(signedIn.id, user.id);
  assert.equal(getActiveSessionUser().user?.id, user.id);

  // Expired session clears session only, preserving user registry
  const expired = getActiveSessionUser(Date.now() + 8 * 24 * 60 * 60 * 1000);
  assert.equal(expired.user, null);
  assert.equal(mem.has(AUTH_SESSION_STORAGE_KEY), false);
  assert.equal(mem.has(AUTH_USERS_STORAGE_KEY), true);
});

test("corrupt localStorage JSON is not silently overwritten and can be backed up", () => {
  const mem = installMemoryStorage();
  mem.set(AUTH_USERS_STORAGE_KEY, "{not-valid-json");

  const read = readUserStore();
  assert.equal(read.ok, false);
  assert.equal(mem.get(AUTH_USERS_STORAGE_KEY), "{not-valid-json");

  const resetOk = backupAndResetCorruptUserStore();
  assert.equal(resetOk, true);
  const backupKey = Array.from(mem.keys()).find((k) =>
    k.startsWith(`${AUTH_USERS_STORAGE_KEY}_corrupt_backup_`),
  );
  assert.ok(backupKey);
  assert.equal(mem.get(backupKey!), "{not-valid-json");
});
