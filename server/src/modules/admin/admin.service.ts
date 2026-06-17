import { prisma } from "../../lib/prisma.js";
import { bumpTokenVersion, revokeAllSessionsForUser } from "../sessions/sessions.service.js";
import { sendForceLogoutAlert } from "../mail/mail.service.js";
import { notFound } from "../../utils/http.js";

export async function listUsers() {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      emailVerified: true,
      tokenVersion: true,
      createdAt: true,
      _count: { select: { sessions: { where: { revokedAt: null, expiresAt: { gt: new Date() } } } } },
    },
  });
  return {
    users: users.map((u) => ({ ...u, activeSessions: u._count.sessions })),
  };
}

// Admin force-logout: bumps tokenVersion (kills every access + refresh token on
// the next verification) AND revokes all sessions immediately. Optionally
// notifies the user's bound email.
export async function forceLogout(userId: string, reason: string): Promise<{ tokenVersion: number; revokedSessions: number }> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true, emailVerified: true } });
  if (!user) throw notFound("User not found");

  const revokedSessions = await revokeAllSessionsForUser(user.id);
  const tokenVersion = await bumpTokenVersion(user.id);

  if (user.emailVerified) {
    void sendForceLogoutAlert(user.email, reason);
  }

  return { tokenVersion, revokedSessions };
}

export async function findUserById(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, email: true, name: true, role: true, emailVerified: true, tokenVersion: true, createdAt: true },
  });
  if (!user) throw notFound("User not found");
  return user;
}
