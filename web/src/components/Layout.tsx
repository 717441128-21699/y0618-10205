import { type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <Link to="/" className="brand">
          <span className="brand-mark">◆</span> Acme Security
        </Link>
        <nav className="app-nav">
          {user ? (
            <>
              <Link to="/account">Account</Link>
              {user.role === "ADMIN" && <Link to="/admin">Admin</Link>}
              <span className="whoami" title={user.email}>
                {user.email}
              </span>
              <button className="btn btn-ghost" onClick={handleLogout}>
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link to="/login">Sign in</Link>
              <Link to="/register">Create account</Link>
            </>
          )}
        </nav>
      </header>
      <main className="app-main">{children}</main>
      <footer className="app-footer">
        <span>Access token: 15m · Refresh token: 7d · HttpOnly cookies · Silent refresh</span>
      </footer>
    </div>
  );
}
