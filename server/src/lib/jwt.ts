import jwt, { type JwtPayload } from "jsonwebtoken";
import { env } from "../config/env.js";

export interface AccessPayload extends JwtPayload {
  sub: string;
  tv: number;
  sid: string;
  type: "access";
}

export interface RefreshPayload extends JwtPayload {
  sub: string;
  tv: number;
  sid: string;
  type: "refresh";
}

export function signAccessToken(userId: string, tokenVersion: number, sessionId: string): string {
  return jwt.sign(
    { sub: userId, tv: tokenVersion, sid: sessionId, type: "access" },
    env.jwt.accessSecret,
    { expiresIn: `${env.jwt.accessTtlMin}m` },
  );
}

export function signRefreshToken(userId: string, tokenVersion: number, sessionId: string): string {
  return jwt.sign(
    { sub: userId, tv: tokenVersion, sid: sessionId, type: "refresh" },
    env.jwt.refreshSecret,
    { expiresIn: `${env.jwt.refreshTtlDays}d` },
  );
}

export function verifyAccessToken(token: string): AccessPayload {
  const payload = jwt.verify(token, env.jwt.accessSecret);
  const access = payload as AccessPayload;
  if (access.type !== "access") throw new jwt.JsonWebTokenError("not an access token");
  return access;
}

export function verifyRefreshToken(token: string): RefreshPayload {
  const payload = jwt.verify(token, env.jwt.refreshSecret);
  const refresh = payload as RefreshPayload;
  if (refresh.type !== "refresh") throw new jwt.JsonWebTokenError("not a refresh token");
  return refresh;
}
