import { useEffect, useRef, useState } from "react";
import { useUnsavedChanges } from "../forms/useUnsavedChanges.js";
import { useFieldFeedback } from "../forms/useFieldFeedback.js";

export default function OrganizerForm({ account, onSave, onCancel }) {
  const [displayName, setDisplayName] = useState(account.displayName || "");
  const [username, setUsername] = useState(account.username || "");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const currentFields = JSON.stringify([displayName, username, password]);
  const originalFields = useRef(currentFields);
  const confirmDiscard = useUnsavedChanges(currentFields !== originalFields.current, busy);
  const nameRef = useRef(null), errorRef = useRef(null);
  useEffect(() => { nameRef.current?.focus(); }, []);
  useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);
  useFieldFeedback(error, errorRef);
  const submit = async event => {
    event.preventDefault(); setBusy(true); setError("");
    try { await onSave({ displayName, username, password }); }
    catch (error) { setError(error.message); }
    finally { setBusy(false); }
  };
  return (
    <form className="organizer-form" aria-label={account.id ? "Edit organizer form" : "Create organizer form"} onSubmit={submit} noValidate>
      <p id="organizer-credentials-note">Demo accounts only. Use invented names and passwords; these credentials are stored visibly in this browser.</p>
      {error && <p className="admin-form-error" role="alert" ref={errorRef} tabIndex={-1}>{error}</p>}
      <fieldset disabled={busy}>
        <label htmlFor="organizer-display-name">Display name<input ref={nameRef} id="organizer-display-name" value={displayName} onChange={event => setDisplayName(event.target.value)} maxLength={80} required autoComplete="off" /></label>
        <label htmlFor="organizer-username">Username<input id="organizer-username" value={username} onChange={event => setUsername(event.target.value)} maxLength={32} required autoComplete="off" aria-describedby="organizer-credentials-note" /></label>
        <label htmlFor="organizer-demo-password">Demo password<input id="organizer-demo-password" type="password" value={password} onChange={event => setPassword(event.target.value)} maxLength={64} autoComplete="new-password" required={!account.id} aria-describedby="organizer-password-hint organizer-credentials-note" /></label>
        <p id="organizer-password-hint">{account.id ? "Leave blank to keep the current demo password." : "Use 6–64 characters. Never use a real password."}</p>
        <div className="organizer-actions"><button className="admin-button admin-button-primary" type="submit">{busy ? "Saving…" : "Save organizer"}</button><button className="admin-button admin-button-secondary" type="button" onClick={() => { if (confirmDiscard()) onCancel(); }}>Cancel</button></div>
      </fieldset>
    </form>
  );
}
