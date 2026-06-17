import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import * as authApi from "../api/auth";
import { setAuthFailureHandler } from "../api/client";
import type { User } from "../api/types";

interface LoginArgs {
  email: string;
  password: string;
  fingerprint?: string;
  fingerprintName?: string;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (args: LoginArgs) => Promise<{ newDevice: boolean }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setUser: (user: User | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const setUserRef = useRef(setUser);
  setUserRef.current = setUser;

  // Register the silent-refresh failure handler: clear in-memory user state so
  // ProtectedRoute redirects to /login. We use a ref so the handler identity is
  // stable and the axios interceptor always calls the latest setter.
  useEffect(() => {
    setAuthFailureHandler(() => setUserRef.current(null));
    return () => setAuthFailureHandler(null);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const { user } = await authApi.me();
      setUserRef.current(user);
    } catch {
      setUserRef.current(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // On mount, hydrate the session. The axios interceptor transparently refreshes
  // an expired access token (or clears state if the refresh token is also dead).
  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (args: LoginArgs) => {
    const result = await authApi.login(args);
    setUserRef.current(result.user);
    setLoading(false);
    return { newDevice: result.newDevice };
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Even if the network/server fails, drop local state.
    } finally {
      setUserRef.current(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, loading, login, logout, refreshUser, setUser }),
    [user, loading, login, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
