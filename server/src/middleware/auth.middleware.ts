import { type NextFunction, type Request, type Response } from "express";
import { prisma } from "../lib/prisma.js";
import { getAccessToken } from "../lib/cookies.js";
import { verifyAccessToken } from "../lib/jwt.js";
import { AppError, unauthorized } from "../utils/http.js";

const LAST_SEEN_THROTTLE_MS = 60 * 1000;

// Unified authentication middleware. Every protected route passes through it.
// On any failure it returns a standard 401 so the frontend interceptor can
// react identically (attempt silent refresh, then sign out on failure).
//
// Two independent guards make revocation immediate:
//   1. user.tokenVersion must match the token's `tv` claim -> admin force logout
//   2. the session referenced by the token must still be active -> per-session revoke
export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const token = getAccessToken(req);
    if (!token) throw unauthorized("Missing access token", "NO_ACCESS_TOKEN");

    const payload = verifyAccessToken(token);

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, role: true, emailVerified: true, tokenVersion: true },
    });
    if (!user) throw unauthorized("Account no longer exists", "ACCOUNT_NOT_FOUND");

    // Force-logout / password change bumps tokenVersion; any older token is
    // instantly rejected here without a token blacklist.
    if (user.tokenVersion !== payload.tv) {
      throw unauthorized("Token has been revoked", "TOKEN_REVOKED");
    }

    const now = new Date();
    const session = await prisma.session.findUnique({
      where: { id: payload.sid },
      select: { id: true, revokedAt: true, expiresAt: true, lastSeenAt: true },
    });
    if (!session || session.revokedAt || session.expiresAt < now) {
      throw unauthorized("Session is no longer active", "SESSION_REVOKED");
    }

    // Throttled "last seen" update for the account sessions view.
    if (now.getTime() - session.lastSeenAt.getTime() > LAST_SEEN_THROTTLE_MS) {
      void prisma.session.update({ where: { id: session.id }, data: { lastSeenAt: now } });
    }

    req.user = {
      id: user.id,
      email: user.email,
      role: user.role as "USER" | "ADMIN",
      emailVerified: user.emailVerified,
      tokenVersion: user.tokenVersion,
    };
    next();
  } catch (err) {
    if (err instanceof AppError) return next(err);
    if (err instanceof Error && err.name === "TokenExpiredError") {
      return next(unauthorized("Access token expired", "ACCESS_TOKEN_EXPIRED"));
    }
    if (err instanceof Error && err.name === "JsonWebTokenError") {
      return next(unauthorized("Invalid access token", "INVALID_ACCESS_TOKEN"));
    }
    next(err);
  }
}

// Guards that require an authenticated admin.
export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) return next(unauthorized());
  if (req.user.role !== "ADMIN") return next(unauthorized("Admin privileges required", "ADMIN_REQUIRED"));
  next();
}
