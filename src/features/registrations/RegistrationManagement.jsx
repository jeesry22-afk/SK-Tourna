import { scheduleTime } from "../matches/time.js";
import { useCallback, useEffect, useRef, useState } from "react";
import { AdminPanel, AdminTable, StatusBadge } from "../admin/ManagementUI.jsx";
import { REGISTRATION_STATUSES } from "./policy.js";
import { useRegistrationData } from "./useRegistrationData.js";
import { useWorkspaceFilters } from "../admin/useWorkspaceFilters.js";

export default function RegistrationManagement({ service, games, actor, gameId = "" }) {
  const [filters, updateFilters] = useWorkspaceFilters();
  const status = filters.status, competition = filters.game, organizerId = filters.organizer;
  const [selectedId, setSelectedId] = useState(null), [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false), [actionError, setActionError] = useState(""), [message, setMessage] = useState("");
  const details = useRef(null), issueRef = useRef(null);
  const load = useCallback(() => service.queue({ role: actor.role, ...(actor.id ? { id: actor.id } : {}) }, { gameId: gameId || competition, organizerId, status }), [service, actor.role, actor.id, gameId, competition, organizerId, status]);
  const { loading, data, error, refresh } = useRegistrationData(service, games, load);
  const selected = !error && data?.registrations.find(row => row.id === selectedId);
  useEffect(() => { if (selectedId) details.current?.focus(); }, [selectedId]);
  useEffect(() => { if (actionError) issueRef.current?.focus(); }, [actionError]);
  useEffect(() => { setSelectedId(null); setReason(""); }, [gameId, status, competition, organizerId]);
  const review = async status => {
    if (busy || !selected || !window.confirm(`${status === "Approved" ? "Approve" : "Reject"} this browser-local registration for ${selected.teamName}?`)) return;
    setBusy(true); setActionError(""); setMessage("");
    try { await service.review(actor, selected.id, status, reason); setMessage(`${status} registration saved in this browser.`); setReason(""); await refresh(); }
    catch (error) { setActionError(error.message); await refresh(); }
    finally { setBusy(false); }
  };
  return <>
    <AdminPanel title="Registration review" description="Temporary browser-local demo. Frontend role restrictions are not production security. No email is sent.">
      {message && <p className="organizer-success" role="status">{message}</p>}
      {actionError && <p className="admin-form-error" role="alert" ref={issueRef} tabIndex={-1}>{actionError}</p>}
      {error && <p className="admin-form-error" role="alert">{error} <button className="admin-button admin-button-secondary" onClick={refresh}>Retry registrations</button></p>}
      {loading ? <p role="status">Loading registrations…</p> : !error && data && <>
        <p className="registration-totals" aria-label="Registration totals">{REGISTRATION_STATUSES.map(status => <span key={status}>{status}: <strong>{data.totals[status]}</strong> </span>)}</p>
        <div className="admin-toolbar">
          {!gameId && <label>Competition<select aria-label="Registration competition" value={competition} onChange={event => updateFilters({ game: event.target.value })}><option value="">All competitions</option>{data.games.map(game => <option key={game.id} value={game.id}>{game.name}</option>)}</select></label>}
          {actor.role === "admin" && <label>Organizer<select aria-label="Registration organizer" value={organizerId} onChange={event => updateFilters({ organizer: event.target.value })}><option value="">All organizers</option>{data.organizers.map(row => <option key={row.id} value={row.id}>{row.displayName}</option>)}</select></label>}
          <label>Status<select aria-label="Registration status" value={status} onChange={event => updateFilters({ status: event.target.value })}><option value="">All statuses</option>{REGISTRATION_STATUSES.map(status => <option key={status}>{status}</option>)}</select></label>
        </div>
        <AdminTable label="Registration queue" rows={data.registrations} rowKey={row => row.id} empty="No registrations match these filters." columns={[
          { key: "teamName", label: "Team" }, { key: "competitionName", label: "Competition" }, { key: "organizerName", label: "Organizer" },
          { key: "status", label: "Status", render: row => <StatusBadge>{row.status}</StatusBadge> },
          { key: "submittedAt", label: "Submitted", render: row => scheduleTime(row.submittedAt) },
          { key: "inspect", label: "Details", render: row => <button className="admin-button admin-button-secondary" aria-label={`Inspect ${row.teamName}`} onClick={() => { setSelectedId(row.id); setReason(""); setActionError(""); setMessage(""); }}>Inspect</button> },
        ]} />
      </>}
    </AdminPanel>
    {selected && <AdminPanel title="Registration details" description="Submitted test information, visible only in the demo management UI.">
      <div ref={details} tabIndex={-1} className="registration-review-details">
        <h3>{selected.teamName}</h3>
        <dl className="admin-details"><div><dt>Registration ID</dt><dd>{selected.id}</dd></div><div><dt>Representative Gmail</dt><dd>{selected.email}</dd></div><div><dt>Competition</dt><dd>{selected.competitionName}</dd></div><div><dt>Status</dt><dd>{selected.status}</dd></div><div><dt>Submitted</dt><dd>{scheduleTime(selected.submittedAt)}</dd></div><div><dt>Reviewed</dt><dd>{selected.reviewedAt ? scheduleTime(selected.reviewedAt) : "Not reviewed"}</dd></div><div><dt>Team logo</dt><dd>{selected.logo.name} ({selected.logo.type}, {selected.logo.size} bytes; metadata only)</dd></div></dl>
        <ol className="registration-review-roster">{selected.players.map((player, index) => <li key={index}>{player.name} · {player.gameId || player.birthDate}{player.zone && ` · Zone ${player.zone}`}{player.jersey && ` · Jersey ${player.jersey}`}</li>)}</ol>
        {selected.rejectionReason && <p>Rejection reason: {selected.rejectionReason}</p>}
        {selected.status === "Pending" && <div className="organizer-form"><label>Rejection reason (optional)<textarea value={reason} onChange={event => setReason(event.target.value)} maxLength={500} disabled={busy} /></label>
          <div className="organizer-actions"><button className="admin-button admin-button-primary" disabled={busy} onClick={() => review("Approved")}>Approve registration</button><button className="admin-button admin-button-secondary" disabled={busy} onClick={() => review("Rejected")}>Reject registration</button></div>
        </div>}
      </div>
    </AdminPanel>}
  </>;
}
