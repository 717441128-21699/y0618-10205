import { useCallback, useEffect, useState } from "react";
import { listUsers, forceLogout } from "../api/admin";
import { getApiErrorMessage } from "../api/client";
import type { AdminUser } from "../api/types";

export function Admin() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [reason, setReason] = useState("Administrative action");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { users } = await listUsers();
      setUsers(users);
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not load users."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleForceLogout(u: AdminUser) {
    setBusyId(u.id);
    setSuccess(null);
    setError(null);
    try {
      const res = await forceLogout(u.id, reason || "Administrative action");
      setSuccess(
        `${u.email} signed out everywhere — token version now ${res.tokenVersion}, ${res.revokedSessions} session(s) revoked.`,
      );
      await load();
    } catch (err) {
      setError(getApiErrorMessage(err, "Force-logout failed."));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <h2 className="page-title">Admin · User security</h2>
      <p className="page-subtitle">
        Force-sign-out a user: every access &amp; refresh token for that account is invalidated
        immediately, and all sessions are revoked.
      </p>

      <div className="card" style={{ marginBottom: 20 }}>
        <label htmlFor="reason">Reason (sent to the user's email)</label>
        <div className="row">
          <input
            id="reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason for force-logout"
            style={{ flex: 1 }}
          />
          <button className="btn btn-ghost btn-sm" onClick={() => setReason("Administrative action")}>
            Reset
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        {loading ? (
          <div className="row" style={{ gap: 10, padding: 20 }}>
            <div className="spinner" /> <span className="muted">Loading users…</span>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Status</th>
                <th>Sessions</th>
                <th>Token v</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{u.email}</div>
                    <div className="muted" style={{ fontSize: 12 }}>
                      {u.name ?? "—"}
                    </div>
                  </td>
                  <td>
                    <span className={`badge ${u.role === "ADMIN" ? "badge-admin" : ""}`}>{u.role}</span>
                  </td>
                  <td>
                    {u.emailVerified ? (
                      <span className="badge badge-verified">verified</span>
                    ) : (
                      <span className="badge badge-unverified">unverified</span>
                    )}
                  </td>
                  <td>{u.activeSessions}</td>
                  <td className="muted">{u.tokenVersion}</td>
                  <td style={{ textAlign: "right" }}>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => handleForceLogout(u)}
                      disabled={busyId !== null}
                    >
                      {busyId === u.id ? "Working…" : "Force logout"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
