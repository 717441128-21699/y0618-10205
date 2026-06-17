import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";
import { isApiError } from "./types";

// Single axios instance for the whole app. baseURL is "/api" and the Vite dev
// server proxies it to the backend, keeping cookies same-origin in development.
export const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
});

// Registered by AuthContext: invoked when a silent refresh fails so the app can
// clear the in-memory user state (ProtectedRoute then redirects to /login).
let onAuthFailure: (() => void) | null = null;
export function setAuthFailureHandler(fn: (() => void) | null): void {
  onAuthFailure = fn;
}

// These endpoints must never trigger a silent refresh (they are the auth flow
// themselves); otherwise we would create an infinite 401 loop.
const AUTH_ENDPOINTS = [
  "/auth/login",
  "/auth/register",
  "/auth/refresh",
  "/auth/verify-email",
  "/auth/resend-verification",
];

function isAuthEndpoint(url?: string): boolean {
  if (!url) return false;
  return AUTH_ENDPOINTS.some((e) => url.includes(e));
}

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

let isRefreshing = false;
// Requests that hit 401 while a refresh is already in flight; they are retried
// (or rejected) once that refresh resolves.
let failedQueue: Array<{ resolve: () => void; reject: (e: unknown) => void }> = [];

function processQueue(error: unknown): void {
  failedQueue.forEach((p) => (error ? p.reject(error) : p.resolve()));
  failedQueue = [];
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetriableConfig | undefined;
    const status = error.response?.status;

    // Only silently recover from 401, on non-auth endpoints, once per request.
    if (status !== 401 || !original || original._retry || isAuthEndpoint(original.url)) {
      return Promise.reject(error);
    }

    // If a refresh is already running, queue this request until it finishes.
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({
          resolve: () => resolve(api(original)),
          reject,
        });
      });
    }

    original._retry = true;
    isRefreshing = true;

    try {
      // Silent refresh: uses the HttpOnly refresh-token cookie; no JS access.
      await api.post("/auth/refresh");
      processQueue(null);
      // Retry the original request with the freshly-rotated access cookie.
      return api(original);
    } catch (refreshError) {
      processQueue(refreshError);
      // Refresh failed -> clear auth state. ProtectedRoute redirects to login.
      onAuthFailure?.();
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);

// Convenience: extract a human-readable message from any axios/unknown error.
export function getApiErrorMessage(error: unknown, fallback = "Something went wrong"): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;
    if (isApiError(data)) return data.error.message;
    if (error.message) return error.message;
  }
  if (error instanceof Error) return error.message;
  return fallback;
}

export function getApiErrorCode(error: unknown): string | undefined {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;
    if (isApiError(data)) return data.error.code;
  }
  return undefined;
}
