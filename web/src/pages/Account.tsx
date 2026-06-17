import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { getDeviceLabel } from "../hooks/useFingerprint";
import {
  listSessions,
  logoutEverywhere,
  revokeOtherSessions,
  revokeSession,
} from "../api/sessions";
import { getApiErrorMessage } from "../api/client";
import type { SessionInfo } from "../api/types";

function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString();
}

function relativeFromNow(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const s = Math.round(ms / 1000);
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return `${d}d ago`;
}

function deviceLabel(s: SessionInfo): string {
  return s.fingerprintName || s.userAgent?.slice(0, 48) || "Unknown device";
}

export function Account() {
  const { user, logout, refreshUser } = useAuth();
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { sessions } = await listSessions();
      setSessions(sessions);
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not load sessions."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleRevoke(id: string) {
    setBusy(id);
    try {
      await revokeSession(id);
      await load();
      // If we revoked the current session, the backend cleared cookies; re-check auth.
      void refreshUser();
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not revoke session."));
    } finally {
      setBusy(null);
    }
  }

  async function handleRevokeOthers() {
    setBusy("others");
    try {
      await revokeOtherSessions();
      await load();
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not revoke other sessions."));
    } finally {
      setBusy(null);
    }
  }

  async function handleSignOutEverywhere() {
    setBusy("all");
    try {
      await logoutEverywhere();
      await logout();
      window.location.assign("/login");
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not sign out everywhere."));
      setBusy(null);
    }
  }

  if (!user) return null;

  return (
    <div>
      <h2 className="page-title">Account &amp; security</h2>
      <p className="page-subtitle">Manage your profile and active sessions.</p>

      <div className="card" style={{ marginBottom: 24 }}>
        <div className="row between">
          <div>
            <div style={{ fontWeight: 600 }}>{user.email}</div>
            <div className="muted">
              {user.name ?? "—"} · joined {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "—"}
            </div>
          </div>
          <span className={`badge ${user.role === "ADMIN" ? "badge-admin" : "badge-verified"}`}>{user.role}</span>
        </div>
      </div>

      <div className="card">
        <div className="row between" style={{ marginBottom: 14 }}>
          <div>
            <h3 style={{ margin: "0 0 4px", fontSize: 16 }}>Active sessions</h3>
            <p className="muted" style={{ margin: 0 }}>
              This device: {getDeviceLabel()} · revoke any session to sign it out immediately.
            </p>
          </div>
          <div className="row">
            <button className="btn btn-ghost btn-sm" onClick={handleRevokeOthers} disabled={busy !== null}>
              Revoke others
            </button>
            <button className="btn btn-danger btn-sm" onClick={handleSignOutEverywhere} disabled={busy !== null}>
              Sign out everywhere
            </button>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {loading ? (
          <div className="row" style={{ gap: 10 }}>
            <div className="spinner" /> <span className="muted">Loading sessions…</span>
          </div>
        ) : sessions.length === 0 ? (
          <p className="muted">No active sessions.</p>
        ) : (
          <div className="session-list">
            {sessions.map((s) => (
              <div className="session" key={s.id}>
                <div className="meta">
                  <span className="device">
                    {deviceLabel(s)}
                    {s.current && <span className="tag tag-current">This device</span>}
                  </span>
                  <span className="muted">
                    {s.ip ?? "unknown IP"} · last seen {relativeFromNow(s.lastSeenAt)} · expires {formatTime(s.expiresAt)}
                  </span>
                  <span className="muted" style={{ fontSize: 11 }}>
                    created {formatTime(s.createdAt)}
                  </span>
                </div>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => handleRevoke(s.id)}
                  disabled={busy !== null}
                >
                  Revoke
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
