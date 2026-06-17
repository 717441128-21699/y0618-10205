import bcrypt from "bcryptjs";
import { prisma } from "../../lib/prisma.js";
import { signAccessToken, verifyAccessToken, verifyRefreshToken } from "../../lib/jwt.js";
import { hashToken, randomToken } from "../../lib/tokens.js";
import { getAccessToken, getRefreshToken } from "../../lib/cookies.js";
import { badRequest, forbidden, notFound, unauthorized } from "../../utils/http.js";
import { sanitizeFingerprint, deriveServerFingerprint } from "../../utils/fingerprint.js";
import { type Request, type Response } from "express";
import {
  createSession,
  revokeSession,
  rotateRefreshToken,
} from "../sessions/sessions.service.js";
import {
  sendVerificationEmail,
  sendNewDeviceAlert,
} from "../mail/mail.service.js";
import type { LoginInput, RegisterInput } from "./auth.validation.js";

const VERIFY_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const BCRYPT_ROUNDS = 10;

export interface AuthResult {
  user: {
    id: string;
    email: string;
    name: string | null;
    role: "USER" | "ADMIN";
    emailVerified: boolean;
  };
  accessToken: string;
  refreshToken: string;
  sessionId: string;
  newDevice: boolean;
}

function toPublicUser(u: {
  id: string;
  email: string;
  name: string | null;
  role: string;
  emailVerified: boolean;
}) {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role as "USER" | "ADMIN",
    emailVerified: u.emailVerified,
  };
}

export async function register(input: RegisterInput): Promise<{ message: string }> {
  const existing = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
  if (existing) {
    // Do not leak which emails are registered.
    throw badRequest("If this email is not already in use, a verification email has been sent.", "ACCOUNT_EXISTS_OR_SENT");
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const user = await prisma.user.create({
    data: {
      email: input.email.toLowerCase(),
      name: input.name ?? null,
      passwordHash,
      emailVerified: false,
    },
    select: { id: true, email: true },
  });

  const rawToken = randomToken(32);
  await prisma.verificationToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(rawToken),
      expiresAt: new Date(Date.now() + VERIFY_TOKEN_TTL_MS),
    },
  });

  await sendVerificationEmail(user.email, rawToken);
  return { message: "Verification email sent. Please check your inbox." };
}

export async function verifyEmail(token: string): Promise<{ message: string }> {
  const tokenHash = hashToken(token);
  const record = await prisma.verificationToken.findUnique({
    where: { tokenHash },
    include: { user: { select: { id: true, email: true, emailVerified: true } } },
  });
  if (!record) throw badRequest("Invalid or unknown verification token", "INVALID_TOKEN");
  if (record.usedAt) throw badRequest("This verification link has already been used", "TOKEN_USED");
  if (record.expiresAt < new Date()) throw badRequest("This verification link has expired", "TOKEN_EXPIRED");

  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { emailVerified: true } }),
    prisma.verificationToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
  ]);

  return { message: "Email verified. You can now sign in." };
}

export async function resendVerification(email: string): Promise<{ message: string }> {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() }, select: { id: true, email: true, emailVerified: true } });
  if (!user || user.emailVerified) {
    // Do not leak account existence.
    return { message: "If this email is registered and unverified, a verification email has been sent." };
  }

  const rawToken = randomToken(32);
  await prisma.verificationToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(rawToken),
      expiresAt: new Date(Date.now() + VERIFY_TOKEN_TTL_MS),
    },
  });

  await sendVerificationEmail(user.email, rawToken);
  return { message: "If this email is registered and unverified, a verification email has been sent." };
}

interface LoginContext {
  ip: string;
  userAgent: string;
  acceptLanguage: string;
}

export async function login(input: LoginInput, ctx: LoginContext): Promise<AuthResult> {
  const user = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
  if (!user) throw unauthorized("Invalid email or password", "INVALID_CREDENTIALS");
  if (!user.emailVerified) throw forbidden("Please verify your email before signing in", "EMAIL_NOT_VERIFIED");

  const passwordValid = await bcrypt.compare(input.password, user.passwordHash);
  if (!passwordValid) throw unauthorized("Invalid email or password", "INVALID_CREDENTIALS");

  const fingerprint =
    sanitizeFingerprint(input.fingerprint) ??
    deriveServerFingerprint(ctx.userAgent, ctx.acceptLanguage);

  // New-device detection: is this fingerprint known to this user (any session,
  // active or historical)? If not, alert the bound email after sign-in.
  const known = await prisma.session.findFirst({
    where: { userId: user.id, fingerprint },
    select: { id: true },
  });
  const newDevice = !known;

  const { session, refreshToken } = await createSession({
    userId: user.id,
    tokenVersion: user.tokenVersion,
    fingerprint,
    fingerprintName: input.fingerprintName ?? null,
    ip: ctx.ip,
    userAgent: ctx.userAgent,
  });

  const accessToken = signAccessToken(user.id, user.tokenVersion, session.id);

  if (newDevice && user.emailVerified) {
    void sendNewDeviceAlert(user.email, {
      deviceLabel: input.fingerprintName ?? ctx.userAgent ?? "Unknown device",
      ip: ctx.ip,
      timestamp: new Date().toISOString(),
    });
  }

  return {
    user: toPublicUser(user),
    accessToken,
    refreshToken,
    sessionId: session.id,
    newDevice,
  };
}

export async function logout(req: Request, _res: Response): Promise<{ message: string }> {
  const accessToken = getAccessToken(req);
  if (accessToken) {
    try {
      const payload = verifyAccessToken(accessToken);
      await revokeSession(payload.sid, payload.sub);
    } catch {
      // Access token may be expired/invalid; that's fine, we still clear cookies.
    }
  }
  // Also try to revoke via refresh token cookie (covers expired access token).
  const refreshToken = getRefreshToken(req);
  if (refreshToken) {
    try {
      const payload = verifyRefreshToken(refreshToken);
      await revokeSession(payload.sid, payload.sub);
    } catch {
      // ignore
    }
  }
  return { message: "Signed out" };
}

export async function refresh(rawRefreshToken: string): Promise<{ accessToken: string; refreshToken: string; sessionId: string }> {
  const { refreshToken, session, userId, tokenVersion } = await rotateRefreshToken(rawRefreshToken);
  const accessToken = signAccessToken(userId, tokenVersion, session.id);
  return { accessToken, refreshToken, sessionId: session.id };
}

export async function getProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true, role: true, emailVerified: true, createdAt: true },
  });
  if (!user) throw notFound("User not found");
  return user;
}
