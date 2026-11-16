import { useCallback, useEffect, useRef, useState } from "react";
import { AdminPanel, AdminTable, StatusBadge } from "../admin/ManagementUI.jsx";
import GameForm from "./GameForm.jsx";

export default function GameManagement({ games, accounts }) {
  const [organizerId, setOrganizerId] = useState(""), [seasonId, setSeasonId] = useState(""), [assignment, setAssignment] = useState("all");
  const [catalog, setCatalog] = useState(null), [rows, setRows] = useState([]), [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null), [error, setError] = useState(""), [message, setMessage] = useState("");
  const revision = useRef(0), newButton = useRef(null), returnFocus = useRef(false);
  const load = useCallback(async () => {
    const current = ++revision.current; setLoading(true); setError("");
    try {
      const [nextCatalog, nextRows] = await Promise.all([games.catalog(), games.list({ organizerId, seasonId, assignment })]);
      if (current === revision.current) { setCatalog(nextCatalog); setRows(nextRows); }
    } catch (error) { if (current === revision.current) setError(error.message); }
    finally { if (current === revision.current) setLoading(false); }
  }, [games, organizerId, seasonId, assignment]);
  useEffect(() => {
    load(); const stopGames = games.subscribe(load), stopAccounts = accounts.subscribe(load);
    const refresh = () => load(); window.addEventListener("storage", refresh); window.addEventListener("focus", refresh);
    return () => { revision.current++; stopGames(); stopAccounts(); window.removeEventListener("storage", refresh); window.removeEventListener("focus", refresh); };
  }, [load, games, accounts]);
  useEffect(() => {
    if (!editing && !loading && returnFocus.current) { newButton.current?.focus(); returnFocus.current = false; }
  }, [editing, loading]);
  const close = () => { returnFocus.current = true; setEditing(null); };
  const save = async fields => {
    if (editing.id) {
      try { await games.update(editing.id, fields, { expected: editing }); }
      catch (error) {
        if (error.code !== "REASSIGNMENT_CONFIRMATION_REQUIRED") throw error;
        if (!window.confirm(error.message)) return;
        await games.update(editing.id, fields, { expected: editing, confirmedReassignment: true, expectedOrganizerId: error.currentOrganizerId });
      }
    } else await games.create(fields);
    setMessage("Competition saved in this browser."); close();
  };
  const reload = async () => {
    const [nextCatalog, latest] = await Promise.all([games.catalog(), games.list()]);
    const current = latest.find(row => row.id === editing.id);
    if (!current) throw Error("This competition no longer exists. Your unsaved changes were kept.");
    setCatalog(nextCatalog); setEditing(current);
  };
  return (
    <>
      {editing && catalog && <AdminPanel title={editing.id ? "Edit competition" : "Create competition"}><GameForm key={editing.id ? `${editing.id}:${editing.revision}` : "new"} game={editing} catalog={catalog} onSave={save} onCancel={close} onReload={reload} /></AdminPanel>}
      <AdminPanel title="Tournament competitions" description="Manage season games and their primary organizers using temporary browser data" action={<button ref={newButton} className="admin-button admin-button-primary" disabled={loading || !!error || !!editing} onClick={() => { setEditing({}); setMessage(""); }}>New game</button>}>
        {message && <p className="organizer-success" role="status">{message}</p>}
        {error && <p className="admin-form-error" role="alert">{error} <button className="admin-button admin-button-secondary" onClick={load}>Retry competitions</button></p>}
        {catalog && <div className="admin-toolbar">
          <label>Organizer<select aria-label="Filter organizer" value={organizerId} onChange={event => setOrganizerId(event.target.value)}><option value="">All organizers</option>{catalog.organizers.map(row => <option key={row.id} value={row.id}>{row.displayName}{row.active ? "" : " (inactive)"}</option>)}</select></label>
          <label>Season<select aria-label="Filter season" value={seasonId} onChange={event => setSeasonId(event.target.value)}><option value="">All seasons</option>{catalog.seasons.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
          <label>Assignment<select aria-label="Assignment status" value={assignment} onChange={event => setAssignment(event.target.value)}><option value="all">All assignments</option><option value="assigned">Assigned</option><option value="unassigned">Unassigned</option></select></label>
          <span className="admin-result-count" role="status">{rows.length} competitions</span>
        </div>}
        {loading ? <p className="admin-empty-state" role="status">Loading competitions…</p> : !error && <AdminTable label="Tournament competitions" rows={rows} rowKey={row => row.id} empty="No competitions match these filters." columns={[
          { key: "name", label: "Game", render: row => <span className="admin-record-title">{row.name}<small>{row.gameTypeName}</small></span> },
          { key: "seasonName", label: "Season" },
          { key: "status", label: "Status", render: row => <span className="admin-record-title">{row.status}<small>{row.visibility === "published" ? "Published" : "Draft"}</small></span> },
          { key: "organizerName", label: "Primary organizer", render: row => <span className="admin-record-title">{row.organizerName}{row.primaryOrganizerId && !row.organizerActive && <small><StatusBadge>Inactive or missing — reassign before publishing</StatusBadge></small>}</span> },
          { key: "edit", label: "Actions", render: row => <button className="admin-button admin-button-secondary" aria-label={`Edit game ${row.name}`} disabled={!!editing} onClick={() => { setEditing(row); setMessage(""); }}>Edit game</button> },
        ]} />}
      </AdminPanel>
    </>
  );
}
