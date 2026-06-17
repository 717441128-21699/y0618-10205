import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const features = [
  {
    title: "Email verification",
    body: "Accounts must verify their email before they can sign in. Verification links expire in 24h.",
  },
  {
    title: "Dual-token auth",
    body: "15-minute access token + 7-day refresh token, both in HttpOnly cookies to resist XSS.",
  },
  {
    title: "Silent refresh",
    body: "Expired access tokens are rotated transparently. Only when refresh fails does the app sign out.",
  },
  {
    title: "Admin force-logout",
    body: "An admin can instantly invalidate every token for a user via a per-account token version bump.",
  },
  {
    title: "Device & IP tracking",
    body: "Each login records a device fingerprint and IP. New devices trigger an email security alert.",
  },
  {
    title: "Session management",
    body: "View every active session and revoke any of them (or sign out everywhere) in one click.",
  },
];

export function Home() {
  const { user } = useAuth();

  return (
    <div>
      <div className="hero">
        <h1>Secure accounts, by default.</h1>
        <p>
          A complete authentication &amp; account-security reference: verified sign-ups, dual-token
          HttpOnly-cookie sessions with silent refresh, device-aware session tracking, and
          administrator force-logout.
        </p>
        <div className="row" style={{ justifyContent: "center" }}>
          {user ? (
            <Link className="btn btn-primary" to="/account">
              Go to my account
            </Link>
          ) : (
            <>
              <Link className="btn btn-primary" to="/login">
                Sign in
              </Link>
              <Link className="btn btn-ghost" to="/register">
                Create account
              </Link>
            </>
          )}
        </div>
      </div>

      <div className="feature-grid">
        {features.map((f) => (
          <div className="feature" key={f.title}>
            <h4>{f.title}</h4>
            <p>{f.body}</p>
          </div>
        ))}
      </div>

      <div className="divider" />
      <p className="muted">
        Demo accounts (seeded): <span className="kbd">admin@acme.local / Admin@12345</span> &nbsp;·&nbsp;
        <span className="kbd">user@acme.local / User@12345</span> &nbsp;·&nbsp;
        <span className="kbd">pending@acme.local / Pending@12345</span> (unverified)
      </p>
    </div>
  );
}
