import crypto from "node:crypto";

// Client-provided fingerprints are free-form hashed strings. We sanitize to a
// bounded alphanumeric/dash string to avoid storing arbitrary data, and fall
// back to a server-derived fingerprint (UA + accept-language hash) when the
// client did not supply one.
export function sanitizeFingerprint(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().slice(0, 128);
  if (!/^[a-zA-Z0-9_-]+$/.test(cleaned)) return null;
  return cleaned;
}

export function deriveServerFingerprint(userAgent: string, acceptLanguage: string): string {
  return crypto
    .createHash("sha256")
    .update(`${userAgent}::${acceptLanguage}`)
    .digest("hex")
    .slice(0, 32);
}
