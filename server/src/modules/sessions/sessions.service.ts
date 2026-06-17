import { prisma } from "../../lib/prisma.js";
import { signRefreshToken, verifyRefreshToken } from "../../lib/jwt.js";
import { hashToken } from "../../lib/tokens.js";
import { env } from "../../config/env.js";
import { unauthorized } from "../../utils/http.js";

export interface CreateSessionInput {
  userId: string;
  tokenVersion: number;
  fingerprint: string;
  fingerprintName?: string | null;
  ip?: string | null;
  userAgent?: string | null;
}

function refreshExpiry(): Date {
  return new Date(Date.now() + env.jwt.refreshTtlDays * 24 * 60 * 60 * 1000);
}

// Creates a session row and signs the matching refresh token. Only the hash of
// the refresh token is persisted; the raw value is returned once to be placed
// in the HttpOnly cookie.
export async function createSession(input: CreateSessionInput): Promise<{ session: { id: string }; refreshToken: string }> {
  const expiresAt = refreshExpiry();
  const session = await prisma.session.create({
    data: {
      userId: input.userId,
      fingerprint: input.fingerprint,
      fingerprintName: input.fingerprintName ?? null,
      ip: input.ip ?? null,
      userAgent: input.userAgent ?? null,
      expiresAt,
      // placeholder hash, updated below after signing
      refreshTokenHash: "pending",
    },
    select: { id: true },
  });

  const refreshToken = signRefreshToken(input.userId, input.tokenVersion, session.id);
  await prisma.session.update({
    where: { id: session.id },
    data: { refreshTokenHash: hashToken(refreshToken) },
  });

  return { session, refreshToken };
}

// Marks a single session as revoked. Safe to call with just a sessionId.
export async function revokeSession(sessionId: string, userId?: string): Promise<void> {
  await prisma.session.updateMany({
    where: { id: sessionId, ...(userId ? { userId } : {}), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

// Revokes every active session for a user (used by admin force-logout and by
// "sign out everywhere").
export async function revokeAllSessionsForUser(userId: string): Promise<number> {
  const result = await prisma.session.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  return result.count;
}

// Increments the per-user tokenVersion. Because every issued token embeds the
// tokenVersion at signing time, a bump invalidates ALL existing access and
// refresh tokens immediately on the next verification (middleware / refresh).
export async function bumpTokenVersion(userId: string): Promise<number> {
  const updated = await prisma.user.update({
    where: { id: userId },
    data: { tokenVersion: { increment: 1 } },
    select: { tokenVersion: true },
  });
  return updated.tokenVersion;
}

export interface RefreshRotationResult {
  refreshToken: string;
  session: { id: string };
  userId: string;
  tokenVersion: number;
}

// Validates an incoming refresh token, performs reuse detection, and rotates the
// refresh token in place (new hash + extended expiry, same session row so the
// account sessions view stays one-entry-per-device).
//
// Token reuse defense: if the presented token does not match the stored hash
// but the session is otherwise valid, we assume the token was stolen/replayed
// after rotation and immediately revoke every session for the user.
export async function rotateRefreshToken(rawRefreshToken: string): Promise<RefreshRotationResult> {
  const payload = verifyRefreshToken(rawRefreshToken);

  const session = await prisma.session.findUnique({
    where: { id: payload.sid },
    select: { id: true, userId: true, refreshTokenHash: true, revokedAt: true, expiresAt: true },
  });
  const user = session
    ? await prisma.user.findUnique({ where: { id: session.userId }, select: { id: true, tokenVersion: true, emailVerified: true } })
    : null;

  if (!session || !user) {
    throw unauthorized("Refresh session no longer exists", "SESSION_NOT_FOUND");
  }
  const now = new Date();
  if (session.revokedAt || session.expiresAt < now) {
    throw unauthorized("Refresh session has been revoked", "SESSION_REVOKED");
  }
  if (user.tokenVersion !== payload.tv) {
    throw unauthorized("Token has been revoked", "TOKEN_REVOKED");
  }

  const presentedHash = hashToken(rawRefreshToken);
  if (presentedHash !== session.refreshTokenHash) {
    // Reuse detected -> burn everything.
    await revokeAllSessionsForUser(user.id);
    throw unauthorized("Refresh token reuse detected; all sessions revoked", "REUSE_DETECTED");
  }

  // Rotate in place.
  const newRefreshToken = signRefreshToken(user.id, user.tokenVersion, session.id);
  await prisma.session.update({
    where: { id: session.id },
    data: {
      refreshTokenHash: hashToken(newRefreshToken),
      expiresAt: refreshExpiry(),
      lastSeenAt: now,
    },
  });

  return {
    refreshToken: newRefreshToken,
    session: { id: session.id },
    userId: user.id,
    tokenVersion: user.tokenVersion,
  };
}

// Returns the active sessions for a user, newest first.
export async function listActiveSessions(userId: string) {
  return prisma.session.findMany({
    where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { lastSeenAt: "desc" },
    select: {
      id: true,
      fingerprint: true,
      fingerprintName: true,
      ip: true,
      userAgent: true,
      createdAt: true,
      lastSeenAt: true,
      expiresAt: true,
    },
  });
}
