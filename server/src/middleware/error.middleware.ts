import { type ErrorRequestHandler, type Request, type Response } from "express";
import { ZodError } from "zod";
import { AppError, badRequest } from "../utils/http.js";

// Centralized error handler. Converts every thrown error into a consistent JSON
// shape: { error: { code, message, details? } }. 401s are returned verbatim so
// the frontend can treat them uniformly.
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    const appError = badRequest("Validation failed", "VALIDATION_ERROR", err.flatten());
    return writeError(res, appError);
  }
  if (err instanceof AppError) {
    return writeError(res, err);
  }
  if (err instanceof Error && (err.name === "TokenExpiredError" || err.name === "JsonWebTokenError")) {
    return res.status(401).json({ error: { code: "INVALID_ACCESS_TOKEN", message: "Invalid access token" } });
  }
  console.error("[ERROR]", err);
  return res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error" } });
};

function writeError(res: Response, err: AppError): Response {
  return res.status(err.statusCode).json({
    error: { code: err.code, message: err.message, ...(err.details ? { details: err.details } : {}) },
  });
}

// 404 handler for unknown routes.
export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({ error: { code: "NOT_FOUND", message: "Resource not found" } });
}
