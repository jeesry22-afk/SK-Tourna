import { useEffect, useRef, useState } from "react";
import { organizerAccounts } from "../../app/organizerServices.js";
import { filterOrganizers } from "../../features/organizers/accounts.js";
import OrganizerForm from "../../features/organizers/OrganizerForm.jsx";
import { AdminPageHeading, AdminPanel, AdminTable, StatusBadge } from "../../features/admin/ManagementUI.jsx";

export default function Organizers() {
  const [rows, setRows] = useState([]), [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(""), [status, setStatus] = useState("all");
  const [editing, setEditing] = useState(null), [busy, setBusy] = useState(false);
  const [error, setError] = useState(""), [message, setMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const newButton = useRef(null), returnFocus = useRef(false);
  useEffect(() => {
    if (!editing && !loading && !busy && returnFocus.current) {
      newButton.current?.focus(); returnFocus.current = false;
    }
  }, [editing, loading, busy]);
  useEffect(() => {
    let alive = true;
    organizerAccounts.list().then(data => { if (alive) setRows(data); }).catch(error => { if (alive) setError(error.message); }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);
  const reload = async () => {
    setLoading(true); setError(""); setActionError("");
    try { setRows(await organizerAccounts.list()); } catch (error) { setError(error.message); }
    finally { setLoading(false); }
  };
  const closeForm = () => { returnFocus.current = true; setEditing(null); };
  const save = async fields => {
    if (editing.id) await organizerAccounts.update(editing.id, fields);
    else await organizerAccounts.create(fields);
    setRows(await organizerAccounts.list()); setMessage(editing.id ? "Organizer updated in this browser." : "Organizer created in this browser.");
    setError(""); setActionError(""); closeForm();
  };
  const toggle = async row => {
    if (row.active && !window.confirm(`Deactivate ${row.username}? Their organizer demo session will lose access when rechecked.`)) return;
    setBusy(true); setActionError(""); setMessage("");
    try {
      await organizerAccounts.setActive(row.id, !row.active, { confirmed: true });
      setRows(await organizerAccounts.list());
      setMessage(`${row.username} ${row.active ? "deactivated" : "activated"} in this browser.`);
    } catch (error) { setActionError(error.message); }
    finally { setBusy(false); }
  };
  const visible = filterOrganizers(rows, search, status);
  return (
    <>
      <AdminPageHeading eyebrow="DEMO ACCOUNTS" title="Organizer accounts" description="Create and manage temporary organizer accounts for this browser only.">
        <button ref={newButton} className="admin-button admin-button-primary" disabled={loading || busy || !!error || !!editing} onClick={() => { setEditing({}); setMessage(""); }}>New organizer</button>
      </AdminPageHeading>
      {error && <div className="admin-form-error" role="alert">{error} <button className="admin-button admin-button-secondary" onClick={reload}>Retry loading accounts</button></div>}
      {actionError && <p className="admin-form-error" role="alert">{actionError} <a className="admin-text-link" href="#/admin/tournaments">Review competitions</a></p>}
      {message && <p className="organizer-success" role="status">{message}</p>}
      {editing && <AdminPanel title={editing.id ? "Edit organizer" : "Create organizer"}><OrganizerForm key={editing.id || "new"} account={editing} onSave={save} onCancel={closeForm} /></AdminPanel>}
      <AdminPanel title="Demo organizers" description="Saved with the existing temporary demo store" action={<a className="admin-text-link" href="#/organizer-login">Organizer sign in</a>}>
        <div className="admin-toolbar">
          <label className="admin-search">Search organizers<input type="search" placeholder="Name or username…" value={search} onChange={event => setSearch(event.target.value)} /></label>
          <label>Status<select aria-label="Status" value={status} onChange={event => setStatus(event.target.value)}><option value="all">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select></label>
          <span className="admin-result-count" role="status">{visible.length} of {rows.length} organizers</span>
        </div>
        {loading ? <p className="admin-empty-state" role="status">Loading organizer accounts…</p> : !error && <AdminTable label="Organizer accounts" rows={visible} rowKey={row => row.id} empty={rows.length ? "No organizers match your filters." : "No organizer accounts yet. Create a demo account to test organizer login."} columns={[
          { key: "displayName", label: "Organizer", render: row => <span className="admin-record-title">{row.displayName}<small>{row.username}</small></span> },
          { key: "active", label: "Status", render: row => <StatusBadge tone={row.active ? "green" : "neutral"}>{row.active ? "Active" : "Inactive"}</StatusBadge> },
          { key: "actions", label: "Actions", render: row => <div className="organizer-actions"><button className="admin-button admin-button-secondary" aria-label={`Edit ${row.username}`} disabled={busy || !!editing} onClick={() => { setEditing(row); setMessage(""); }}>Edit</button><button className="admin-button admin-button-secondary" aria-label={`${row.active ? "Deactivate" : "Activate"} ${row.username}`} disabled={busy || !!editing} onClick={() => toggle(row)}>{row.active ? "Deactivate" : "Activate"}</button></div> },
        ]} />}
      </AdminPanel>
    </>
  );
}
