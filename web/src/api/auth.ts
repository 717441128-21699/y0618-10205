import { api } from "./client";
import type { User } from "./types";

export interface RegisterPayload {
  email: string;
  password: string;
  name?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
  fingerprint?: string;
  fingerprintName?: string;
}

export async function register(payload: RegisterPayload): Promise<{ message: string }> {
  const { data } = await api.post("/auth/register", payload);
  return data;
}

export async function verifyEmail(token: string): Promise<{ message: string }> {
  const { data } = await api.post("/auth/verify-email", { token });
  return data;
}

export async function resendVerification(email: string): Promise<{ message: string }> {
  const { data } = await api.post("/auth/resend-verification", { email });
  return data;
}

export async function login(
  payload: LoginPayload,
): Promise<{ user: User; newDevice: boolean; sessionId: string }> {
  const { data } = await api.post("/auth/login", payload);
  return data;
}

export async function logout(): Promise<{ message: string }> {
  const { data } = await api.post("/auth/logout");
  return data;
}

export async function me(): Promise<{ user: User }> {
  const { data } = await api.get("/auth/me");
  return data;
}
