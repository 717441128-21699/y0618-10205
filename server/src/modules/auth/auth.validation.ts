import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().email("Invalid email address").max(254),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[a-zA-Z]/, "Password must contain a letter")
    .regex(/[0-9]/, "Password must contain a number"),
  name: z.string().min(1).max(80).optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1).max(128),
  // Optional client-side device fingerprint (hex/hash). When absent the server
  // derives one from request headers.
  fingerprint: z.string().min(8).max(128).optional(),
  fingerprintName: z.string().min(1).max(80).optional(),
});

export const verifyEmailSchema = z.object({
  token: z.string().min(16).max(256),
});

export const resendVerificationSchema = z.object({
  email: z.string().email(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
