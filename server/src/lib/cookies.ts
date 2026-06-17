import { type Request, type Response } from "express";
import { env } from "../config/env.js";

export const ACCESS_COOKIE = "access_token";
export const REFRESH_COOKIE = "refresh_token";

export function setAuthCookies(res: Response, accessToken: string, refreshToken: string): void {
  const common = {
    httpOnly: true,
    secure: env.cookie.secure,
    sameSite: "lax" as const,
    path: "/",
    domain: env.cookie.domain,
  };

  res.cookie(ACCESS_COOKIE, accessToken, {
    ...common,
    maxAge: env.jwt.accessTtlMin * 60 * 1000,
  });

  // Refresh cookie is scoped to the refresh endpoint to reduce exposure surface.
  res.cookie(REFRESH_COOKIE, refreshToken, {
    ...common,
    path: "/api/auth/refresh",
    maxAge: env.jwt.refreshTtlDays * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookies(res: Response): void {
  const common = {
    httpOnly: true,
    secure: env.cookie.secure,
    sameSite: "lax" as const,
    domain: env.cookie.domain,
  };
  res.clearCookie(ACCESS_COOKIE, { ...common, path: "/" });
  res.clearCookie(REFRESH_COOKIE, { ...common, path: "/api/auth/refresh" });
}

export function getAccessToken(req: Request): string | undefined {
  return req.cookies?.[ACCESS_COOKIE] as string | undefined;
}

export function getRefreshToken(req: Request): string | undefined {
  return req.cookies?.[REFRESH_COOKIE] as string | undefined;
}
