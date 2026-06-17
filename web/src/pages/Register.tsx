import { type FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { register } from "../api/auth";
import { getApiErrorMessage } from "../api/client";

export function Register() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      const res = await register({ email, password, name: name || undefined });
      setSuccess(res.message);
    } catch (err) {
      setError(getApiErrorMessage(err, "Registration failed."));
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <div className="card auth-card">
        <h2 className="page-title">Check your inbox</h2>
        <p className="page-subtitle">{success}</p>
        <div className="alert alert-success">{success}</div>
        <p className="muted">
          Verified already? <Link to="/login">Sign in</Link>
        </p>
        <button className="btn btn-ghost btn-block" style={{ marginTop: 12 }} onClick={() => navigate("/login")}>
          Go to sign in
        </button>
      </div>
    );
  }

  return (
    <div className="card auth-card">
      <h2 className="page-title">Create your account</h2>
      <p className="page-subtitle">We'll send a verification link to your email.</p>

      {error && <div className="alert alert-error">{error}</div>}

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
          <label htmlFor="name">Display name (optional)</label>
          <input
            id="name"
            type="text"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
          />
          <p className="muted" style={{ marginTop: 6 }}>
            At least 8 characters, including a letter and a number.
          </p>
        </div>
        <button className="btn btn-primary btn-block" type="submit" disabled={submitting}>
          {submitting ? "Creating…" : "Create account"}
        </button>
      </form>

      <p className="muted" style={{ marginTop: 18, textAlign: "center" }}>
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </div>
  );
}
