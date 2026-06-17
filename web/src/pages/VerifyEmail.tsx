import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { verifyEmail } from "../api/auth";
import { getApiErrorMessage } from "../api/client";

type Status = "verifying" | "success" | "error" | "idle";

export function VerifyEmail() {
  const [params, setParams] = useSearchParams();
  const tokenFromUrl = params.get("token") ?? "";
  const [token, setToken] = useState(tokenFromUrl);
  const [status, setStatus] = useState<Status>(tokenFromUrl ? "verifying" : "idle");
  const [message, setMessage] = useState<string | null>(null);

  async function runVerify(value: string) {
    if (!value) return;
    setStatus("verifying");
    try {
      const res = await verifyEmail(value);
      setStatus("success");
      setMessage(res.message);
      if (params.get("token")) setParams({}, { replace: true });
    } catch (err) {
      setStatus("error");
      setMessage(getApiErrorMessage(err, "Verification failed."));
    }
  }

  useEffect(() => {
    if (tokenFromUrl) void runVerify(tokenFromUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tokenFromUrl]);

  return (
    <div className="card auth-card">
      <h2 className="page-title">Verify your email</h2>
      <p className="page-subtitle">Confirm the verification link we sent to your inbox.</p>

      {status === "verifying" && (
        <div className="row" style={{ gap: 10 }}>
          <div className="spinner" /> <span className="muted">Verifying…</span>
        </div>
      )}
      {status === "success" && (
        <div className="alert alert-success">{message ?? "Email verified."}</div>
      )}
      {status === "error" && <div className="alert alert-error">{message ?? "Verification failed."}</div>}

      {(status === "idle" || status === "error") && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runVerify(token);
          }}
        >
          <div className="field">
            <label htmlFor="token">Verification token</label>
            <input
              id="token"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Paste the token from the email link"
            />
          </div>
          <button className="btn btn-primary btn-block" type="submit">
            Verify
          </button>
        </form>
      )}

      <p className="muted" style={{ marginTop: 18, textAlign: "center" }}>
        {status === "success" ? <Link to="/login">Continue to sign in</Link> : <Link to="/login">Back to sign in</Link>}
      </p>
    </div>
  );
}
