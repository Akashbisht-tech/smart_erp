import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";
import { HOME_BY_ROLE } from "../../auth/roles";
import Icon from "../../components/Icon";
import { Alert, Button, Field, Input } from "../../components/ui";

export default function Login() {
  const { login, status, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (status === "authed") return <Navigate to={HOME_BY_ROLE[user.role] || "/"} replace />;

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const role = await login(email.trim(), password);
      const from = location.state?.from;
      navigate(from && from.startsWith(HOME_BY_ROLE[role]) ? from : HOME_BY_ROLE[role] || "/", { replace: true });
    } catch (err) {
      setError(err.status === 404 || err.status === 401 ? "Incorrect email or password." : err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <div className="auth-art">
        <div className="brand" style={{ padding: 0 }}>
          <img src="/favicon.svg" alt="" className="brand-mark" />
          <div className="brand-name">Smart ERP</div>
        </div>
        <div>
          <h1>Everything your campus runs on, in one place.</h1>
          <p>Attendance, marks, timetables, assignments and notices — for students, faculty and administrators.</p>
          <div className="auth-feats">
            <div className="auth-feat">
              <Icon name="chart" />
              <div><b>Live academic insight</b><span>Attendance and performance risk at a glance</span></div>
            </div>
            <div className="auth-feat">
              <Icon name="sparkle" />
              <div><b>AI assistant</b><span>Ask about your attendance in plain language</span></div>
            </div>
            <div className="auth-feat">
              <Icon name="shield" />
              <div><b>Role-based access</b><span>Each person sees exactly what they need</span></div>
            </div>
          </div>
        </div>
        <span style={{ fontSize: 12.5, color: "#7d859c" }}>© {new Date().getFullYear()} Smart ERP</span>
      </div>

      <div className="auth-form-wrap">
        <form className="auth-form" onSubmit={onSubmit} noValidate>
          <h2>Welcome back</h2>
          <p className="sub">Sign in with the account your institute gave you.</p>

          <div className="stack">
            {error && <Alert tone="critical">{error}</Alert>}
            <Field label="Email" htmlFor="email">
              <Input id="email" type="email" autoComplete="username" placeholder="you@college.edu" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
            </Field>
            <Field label="Password" htmlFor="password">
              <div style={{ position: "relative" }}>
                <Input id="password" type={showPw ? "text" : "password"} autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required style={{ paddingRight: 64 }} />
                <button type="button" className="btn btn-ghost btn-sm" style={{ position: "absolute", right: 4, top: 4 }} onClick={() => setShowPw((s) => !s)}>
                  {showPw ? "Hide" : "Show"}
                </button>
              </div>
            </Field>
            <Button type="submit" className="btn-block" loading={busy} disabled={!email || !password}>
              Sign in
            </Button>
            <p className="muted" style={{ fontSize: 12.5, textAlign: "center" }}>
              Accounts are created by your administrator.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
