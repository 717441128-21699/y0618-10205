import { api } from "./client";
import type { AdminUser } from "./types";

export async function listUsers(): Promise<{ users: AdminUser[] }> {
  const { data } = await api.get("/admin/users");
  return data;
}

export async function forceLogout(userId: string, reason: string): Promise<{ message: string; tokenVersion: number; revokedSessions: number }> {
  const { data } = await api.post(`/admin/users/${userId}/force-logout`, { reason });
  return data;
}
