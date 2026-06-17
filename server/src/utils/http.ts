import { type NextFunction, type Request, type Response } from "express";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(statusCode: number, code: string, message: string, details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export function unauthorized(message = "Unauthorized", code = "UNAUTHORIZED"): AppError {
  return new AppError(401, code, message);
}

export function forbidden(message = "Forbidden", code = "FORBIDDEN"): AppError {
  return new AppError(403, code, message);
}

export function badRequest(message = "Bad request", code = "BAD_REQUEST", details?: unknown): AppError {
  return new AppError(400, code, message, details);
}

export function notFound(message = "Not found", code = "NOT_FOUND"): AppError {
  return new AppError(404, code, message);
}

// Wraps async route handlers so rejected promises reach the error middleware.
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch((err) => next(err));
  };
}
