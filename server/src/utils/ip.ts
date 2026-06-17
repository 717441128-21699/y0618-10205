import { type Request } from "express";

// Resolves the client IP, honoring the first hop of X-Forwarded-For when behind
// a proxy (common behind nginx / load balancers). In dev (direct connection)
// req.ip or the socket address is used.
export function getClientIp(req: Request): string {
  const xff = req.headers["x-forwarded-for"];
  if (typeof xff === "string" && xff.length > 0) {
    return xff.split(",")[0].trim();
  }
  if (Array.isArray(xff) && xff.length > 0) {
    return xff[0];
  }
  return req.ip ?? req.socket?.remoteAddress ?? "unknown";
}

export function getUserAgent(req: Request): string {
  return req.headers["user-agent"] ?? "unknown";
}
