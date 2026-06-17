import { type Request, type Response } from "express";
import { asyncHandler } from "../../utils/http.js";
import { setAuthCookies, clearAuthCookies, getRefreshToken } from "../../lib/cookies.js";
import { getClientIp, getUserAgent } from "../../utils/ip.js";
import { unauthorized } from "../../utils/http.js";
import {
  register,
  verifyEmail,
  resendVerification,
  login,
  logout,
  refresh,
  getProfile,
} from "./auth.service.js";

export const registerHandler = asyncHandler(async (req: Request, res: Response) => {
  const result = await register(req.body);
  res.status(201).json(result);
});

export const verifyEmailHandler = asyncHandler(async (req: Request, res: Response) => {
  const result = await verifyEmail(req.body.token);
  res.json(result);
});

export const resendVerificationHandler = asyncHandler(async (req: Request, res: Response) => {
  const result = await resendVerification(req.body.email);
  res.json(result);
});

export const loginHandler = asyncHandler(async (req: Request, res: Response) => {
  const result = await login(req.body, {
    ip: getClientIp(req),
    userAgent: getUserAgent(req),
    acceptLanguage: req.headers["accept-language"] ?? "",
  });
  setAuthCookies(res, result.accessToken, result.refreshToken);
  res.json({
    user: result.user,
    newDevice: result.newDevice,
    sessionId: result.sessionId,
  });
});

export const logoutHandler = asyncHandler(async (req: Request, res: Response) => {
  await logout(req, res);
  clearAuthCookies(res);
  res.json({ message: "Signed out" });
});

export const refreshHandler = asyncHandler(async (req: Request, res: Response) => {
  const refreshToken = getRefreshToken(req);
  if (!refreshToken) throw unauthorized("Missing refresh token", "NO_REFRESH_TOKEN");
  const result = await refresh(refreshToken);
  setAuthCookies(res, result.accessToken, result.refreshToken);
  res.json({ message: "Refreshed" });
});

export const meHandler = asyncHandler(async (req: Request, res: Response) => {
  const profile = await getProfile(req.user!.id);
  res.json({ user: profile });
});
