import crypto from "node:crypto";

// SHA-256 hash for opaque tokens (refresh tokens, verification tokens).
// We never store raw tokens: only their hash, so a DB leak cannot replay them.
export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function randomToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("hex");
}
