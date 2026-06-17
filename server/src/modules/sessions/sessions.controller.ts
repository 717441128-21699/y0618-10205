import { type Request, type Response } from "express";
import { asyncHandler, badRequest } from "../../utils/http.js";
import { prisma } from "../../lib/prisma.js";
import { clearAuthCookies, getAccessToken } from "../../lib/cookies.js";
import { verifyAccessToken } from "../../lib/jwt.js";
import {
  listActiveSessions,
  revokeAllSessionsForUser,
  revokeSession,
} from "./sessions.service.js";

function currentSessionId(req: Request): string | null {
  const token = getAccessToken(req);
  if (!token) return null;
  try {
    return verifyAccessToken(token).sid;
  } catch {
    return null;
  }
}

export const listSessionsHandler = asyncHandler(async (req: Request, res: Response) => {
  const sessions = await listActiveSessions(req.user!.id);
  const current = currentSessionId(req);
  res.json({
    sessions: sessions.map((s) => ({ ...s, current: s.id === current })),
  });
});

export const revokeSessionHandler = asyncHandler(async (req: Request, res: Response) => {
  const sessionId = req.params.id;
  await revokeSession(sessionId, req.user!.id);

  // If the user revoked their own current session, clear cookies too.
  if (currentSessionId(req) === sessionId) {
    clearAuthCookies(res);
  }
  res.json({ message: "Session revoked" });
});

export const revokeOtherSessionsHandler = asyncHandler(async (req: Request, res: Response) => {
  const current = currentSessionId(req);
  if (!current) throw badRequest("No active session to keep", "NO_CURRENT_SESSION");
  await prisma.session.updateMany({
    where: { userId: req.user!.id, id: { not: current }, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  res.json({ message: "Other sessions revoked" });
});

export const logoutEverywhereHandler = asyncHandler(async (req: Request, res: Response) => {
  await revokeAllSessionsForUser(req.user!.id);
  clearAuthCookies(res);
  res.json({ message: "Signed out everywhere" });
});
