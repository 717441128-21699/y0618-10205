import { type FormEvent, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useFingerprint } from "../hooks/useFingerprint";
import { getApiErrorCode, getApiErrorMessage } from "../api/client";
import { resendVerification } from "../api/auth";

export function Login() {
  const { login } = useAuth();
  const { fingerprint, label } = useFingerprint();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/account";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [needsVerify, setNeedsVerify] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setNeedsVerify(false);
    setSubmitting(true);
    try {
      const { newDevice } = await login({ email, password, fingerprint, fingerprintName: label });
      if (newDevice) {
        setNotice("We detected a new device and emailed a security alert to your address.");
      }
      navigate(from, { replace: true });
    } catch (err) {
      const code = getApiErrorCode(err);
      if (code === "EMAIL_NOT_VERIFIED") {
        setNeedsVerify(true);
        setError(getApiErrorMessage(err, "Please verify your email before signing in."));
      } else {
        setError(getApiErrorMessage(err, "Sign-in failed."));
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    setError(null);
    setNotice(null);
    try {
      const res = await resendVerification(email);
      setNotice(res.message);
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not resend verification email."));
    }
  }

  return (
    <div className="card auth-card">
      <h2 className="page-title">Welcome back</h2>
      <p className="page-subtitle">Sign in to continue to your account.</p>

      {error && <div className="alert alert-error">{error}</div>}
      {notice && <div className="alert alert-success">{notice}</div>}

      <form onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <button className="btn btn-primary btn-block" type="submit" disabled={submitting}>
          {submitting ? "Signing in…" : "Sign in"}
        </button>
      </form>

      {needsVerify && (
        <div className="row" style={{ marginTop: 12 }}>
          <button className="btn btn-ghost btn-sm" onClick={handleResend}>
            Resend verification email
          </button>
        </div>
      )}

      <p className="muted" style={{ marginTop: 18, textAlign: "center" }}>
        No account? <Link to="/register">Create one</Link>
      </p>
    </div>
  );
}
