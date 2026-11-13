import { useRef, useState } from "react";
import logo from "../../assets/sk-logo.png";
import AdminIcon from "../admin/AdminIcon.jsx";

export default function DemoLogin({ mainRef, login, prefix = "admin", title = "Welcome back.", access = "ADMIN ACCESS", description = "Sign in to explore your organizer workspace.", help }) {
  const [username, setUsername] = useState(""), [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const errorRef = useRef(null);
  const submit = async event => {
    event.preventDefault(); setBusy(true); setError("");
    let issue;
    try { issue = await login(username, password); } catch (error) { issue = error.message; }
    setBusy(false);
    if (issue) { setError(issue); requestAnimationFrame(() => errorRef.current?.focus()); }
  };
  return (
    <main className="admin-login" id="main" ref={mainRef} tabIndex={-1}>
      <div className="admin-login-story">
        <a className="admin-login-brand" href="#/" aria-label="SK Manga public website"><img src={logo} width="52" height="52" alt="SK Barangay Manga seal" /><span><strong>SK TOURNA</strong><small>BARANGAY MANGA · MATANAO</small></span></a>
        <div className="admin-login-story-copy"><span className="admin-eyebrow">THE ORGANIZER WORKSPACE</span><h2>Behind every<br />great <span>game.</span></h2><p>A dedicated space for the competitions, teams, and stories that bring our community together.</p><div className="admin-login-sport-mark" aria-hidden="true"><AdminIcon name="trophy" size={112} /></div></div>
        <p className="admin-login-locality">Sangguniang Kabataan · Barangay Manga</p>
      </div>
      <div className="admin-login-form-side">
        <a className="admin-back-link" href="#/"><AdminIcon name="arrow" /> Back to public website</a>
        <section className="admin-login-card" aria-labelledby={`${prefix}-login-title`}>
          <span className="admin-pill">{access}</span><h1 id={`${prefix}-login-title`}>{title}</h1><p>{description}</p>
          <form onSubmit={submit} noValidate>
            {error && <p id={`${prefix}-login-error`} className="admin-form-error" role="alert" ref={errorRef} tabIndex={-1}>{error}</p>}
            <label htmlFor={`${prefix}-username`}>Username</label>
            <input id={`${prefix}-username`} name="username" value={username} onChange={event => { setUsername(event.target.value); setError(""); }} autoComplete="username" required disabled={busy} aria-invalid={error ? true : undefined} aria-describedby={error ? `${prefix}-login-error` : undefined} />
            <label htmlFor={`${prefix}-password`}>Password</label>
            <div className="admin-password-field"><input id={`${prefix}-password`} name="password" type={visible ? "text" : "password"} value={password} onChange={event => { setPassword(event.target.value); setError(""); }} autoComplete="current-password" required disabled={busy} aria-invalid={error ? true : undefined} aria-describedby={error ? `${prefix}-login-error` : undefined} /><button type="button" aria-label={visible ? "Hide password" : "Show password"} aria-pressed={visible} onClick={() => setVisible(value => !value)}><AdminIcon name="eye" /></button></div>
            <button type="submit" className="admin-button admin-button-primary" disabled={busy}>{busy ? "Signing in…" : "Sign in"} <AdminIcon name="arrow" /></button>
          </form>
          <div className="admin-login-demo"><AdminIcon name="shield" /><div><strong>Development demo only</strong>{help}<p>This client-side login provides no real security. Do not enter sensitive information.</p></div></div>
        </section>
        <p className="admin-login-bottom">SK Manga · Community in competition.</p>
      </div>
    </main>
  );
}
