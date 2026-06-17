export type Role = "USER" | "ADMIN";

export interface User {
  id: string;
  email: string;
  name: string | null;
  role: Role;
  emailVerified: boolean;
  createdAt?: string;
}

export interface SessionInfo {
  id: string;
  fingerprint: string;
  fingerprintName: string | null;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  current: boolean;
}

export interface AdminUser {
  id: string;
  email: string;
  name: string | null;
  role: Role;
  emailVerified: boolean;
  tokenVersion: number;
  createdAt: string;
  activeSessions: number;
}

export interface ApiError {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export function isApiError(x: unknown): x is ApiError {
  return typeof x === "object" && x !== null && "error" in x;
}
