import { type Request } from "express";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        role: "USER" | "ADMIN";
        emailVerified: boolean;
        tokenVersion: number;
      };
    }
  }
}

export {};
