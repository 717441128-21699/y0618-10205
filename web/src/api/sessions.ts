import { api } from "./client";
import type { SessionInfo } from "./types";

export async function listSessions(): Promise<{ sessions: SessionInfo[] }> {
  const { data } = await api.get("/sessions");
  return data;
}

export async function revokeSession(id: string): Promise<{ message: string }> {
  const { data } = await api.delete(`/sessions/${id}`);
  return data;
}

export async function revokeOtherSessions(): Promise<{ message: string }> {
  const { data } = await api.delete("/sessions/others");
  return data;
}

export async function logoutEverywhere(): Promise<{ message: string }> {
  const { data } = await api.delete("/sessions/all");
  return data;
}
