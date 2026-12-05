/**
 * Browser Web Crypto PBKDF2-SHA256 password hashing for local demo accounts.
 * Requires a secure context (localhost or HTTPS). Never falls back to plaintext.
 */

const PBKDF2_ITERATIONS = 120_000;
const SALT_BYTES = 16;
const DERIVED_BITS = 256;

function bytesToHex(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, "0");
  }
  return out;
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function assertWebCryptoAvailable(): SubtleCrypto {
  if (typeof globalThis.crypto === "undefined" || !globalThis.crypto.subtle) {
    throw new Error(
      "Web Crypto API is unavailable. Local demo accounts require localhost or HTTPS.",
    );
  }
  return globalThis.crypto.subtle;
}

export function generateSaltHex(): string {
  assertWebCryptoAvailable();
  const salt = new Uint8Array(SALT_BYTES);
  globalThis.crypto.getRandomValues(salt);
  return bytesToHex(salt);
}

export async function derivePasswordHashHex(
  password: string,
  saltHex: string,
): Promise<string> {
  const subtle = assertWebCryptoAvailable();
  const encoder = new TextEncoder();
  const keyMaterial = await subtle.importKey(
    "raw",
    encoder.encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveBits"],
  );
  const saltBytes = hexToBytes(saltHex);
  const derived = await subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: saltBytes.buffer as ArrayBuffer,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    keyMaterial,
    DERIVED_BITS,
  );
  return bytesToHex(new Uint8Array(derived));
}

export async function hashPasswordForStorage(password: string): Promise<{
  saltHex: string;
  hashHex: string;
}> {
  const saltHex = generateSaltHex();
  const hashHex = await derivePasswordHashHex(password, saltHex);
  return { saltHex, hashHex };
}

export async function verifyPasswordHash(
  password: string,
  saltHex: string,
  expectedHashHex: string,
): Promise<boolean> {
  const derived = await derivePasswordHashHex(password, saltHex);
  return constantTimeEqualHex(derived, expectedHashHex);
}
