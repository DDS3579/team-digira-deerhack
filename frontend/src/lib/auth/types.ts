export interface LocalDemoUser {
  id: string;
  fullName: string;
  email: string;
  normalizedEmail: string;
  passwordSalt: string;
  passwordHash: string;
  createdAt: number;
}

export interface LocalDemoUserStore {
  version: 1;
  users: LocalDemoUser[];
}

export interface LocalDemoSession {
  version: 1;
  userId: string;
  issuedAt: number;
  expiresAt: number;
}

export interface SafeAuthUser {
  id: string;
  fullName: string;
  email: string;
}

export type AuthStorageReadResult<T> =
  | { ok: true; data: T | null }
  | { ok: false; error: string; rawValue?: string };
