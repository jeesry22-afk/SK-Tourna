import { useCallback, useEffect, useState } from "react";
import { AdminPanel, AdminTable, StatusBadge } from "../admin/ManagementUI.jsx";
import { useRegistrationData } from "../registrations/useRegistrationData.js";
import { scheduleTime, SCHEDULE_ZONE_LABEL } from "./time.js";
import MatchForm from "./MatchForm.jsx";
import { useWorkspaceFilters } from "../admin/useWorkspaceFilters.js";

export default function MatchManagement({ service, results, games, teams, registrations, actor, gameId = "", competitionManaged = false }) {
  const [filters, updateFilters] = useWorkspaceFilters();
  const competition = filters.game, date = filters.date, status = filters.status, upcoming = ["true", "1"].includes(filters.upcoming);
  const [editing, setEditing] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState(""), [message, setMessage] = useState("");
  const load = useCallback(() => service.list({ role: actor.role, ...(actor.id ? { id: actor.id } : {}) }, { gameId: gameId || competition, date, status, upcoming }), [service, actor.role, actor.id, gameId, competition, date, status, upcoming]);
  const { loading, data, error: loadError, refresh } = useRegistrationData(service, games, load);
  useEffect(() => { const stopTeams = teams.subscribe(refresh), stopRegistrations = registrations.subscribe(refresh); return () => { stopTeams(); stopRegistrations(); }; }, [teams, registrations, refresh]);
  useEffect(() => results.subscribe(refresh), [results, refresh]);
  useEffect(() => { setEditing(null); setMessage(""); }, [gameId, competition, date, status, upcoming]);
  const cancel = async row => {
    if (busy || !window.confirm("Cancel this local match schedule? This releases the teams' reserved time. Cancellation cannot be reopened in this demo.")) return;
    setBusy(true); setError(""); setMessage("");
    try { await service.cancel(actor, row.id, { expected: row, confirmed: true }); setMessage("Match cancelled in this browser."); }
    catch (error) { setError(error.message); await refresh(); } finally { setBusy(false); }
  };
  const save = async fields => {
    if (editing.id) { const { tournamentGameId, ...patch } = fields; await service.update(actor, editing.id, patch, { expected: editing }); }
    else await service.create(actor, fields);
    setEditing(null); setMessage("Match schedule saved in this browser.");
  };
  return <>
    {editing && data && !loadError && <AdminPanel title="Match schedule editor" description="Temporary schedule data, not live tournament operations.">
      <MatchForm key={`${editing.id || "new"}:${editing.revision || ""}`} match={editing} catalog={data} gameId={gameId} onSave={save} onCancel={() => setEditing(null)} onReload={async () => { try { const latest = await service.list(actor, { gameId: editing.tournamentGameId }); const row = latest.matches.find(row => row.id === editing.id); if (row) setEditing(row); else setEditing(null); } catch (error) { setError(error.message); } }} />
    </AdminPanel>}
    <AdminPanel title="Match scheduling" description={`Browser-local demo only. ${SCHEDULE_ZONE_LABEL}. Frontend role checks are not production security.`} action={<button className="admin-button admin-button-primary" disabled={loading || !!loadError || !!editing || !data?.games.some(game => data.teams.filter(team => team.tournamentGameId === game.id).length >= 2)} onClick={() => { setEditing({ tournamentGameId: gameId || competition }); setMessage(""); setError(""); }}>New match</button>}>
      {message && <p className="organizer-success" role="status">{message}</p>}
      {(error || loadError) && <p className="admin-form-error" role="alert">{error || loadError} <button className="admin-button admin-button-secondary" onClick={refresh}>Retry schedules</button></p>}
      {loading ? <p role="status">Loading schedules…</p> : !loadError && data && <>
        <div className="admin-toolbar">
          {!gameId && !competitionManaged && <label>Competition<select aria-label="Schedule competition" value={competition} onChange={event => updateFilters({ game: event.target.value })}><option value="">All competitions</option>{data.games.map(game => <option key={game.id} value={game.id}>{game.name}</option>)}</select></label>}
          <label>Date<input aria-label="Schedule date (PHT)" type="date" value={date} onChange={event => updateFilters({ date: event.target.value })} /></label>
          <label>Status<select aria-label="Schedule status" value={status} onChange={event => updateFilters({ status: event.target.value })}><option value="">All statuses</option>{["Scheduled", "Cancelled", "Needs review"].map(value => <option key={value}>{value}</option>)}</select></label>
          <label className="schedule-upcoming"><input type="checkbox" checked={upcoming} onChange={event => updateFilters({ upcoming: event.target.checked ? "true" : "" })} />Upcoming only</label>
        </div>
        {!data.games.some(game => data.teams.filter(team => team.tournamentGameId === game.id).length >= 2) && <p className="admin-empty-state">Confirm at least two eligible team lineups in one competition before scheduling. Existing fixture matches are preserved separately. <a href={actor.role === "admin" ? `#/admin/teams${gameId || competition ? `?game=${encodeURIComponent(gameId || competition)}` : ""}` : `#/organizer/games/${encodeURIComponent(gameId)}`} aria-label="Confirm team lineups">Confirm team lineups</a></p>}
        {!data.matches.length ? <p className="admin-empty-state">No demo match schedules match these filters.</p> : <AdminTable label="Match schedules" rows={data.matches} rowKey={row => row.id} columns={[
          { key: "teams", label: "Participants", render: row => <span className="admin-record-title">{row.homeName} vs {row.awayName}<small>{row.gameName} · {row.seasonName}</small></span> },
          { key: "time", label: "Schedule", render: row => <span className="admin-record-title">{scheduleTime(row.startsAt)}<small>Until {scheduleTime(row.endsAt)}</small></span> },
          { key: "venue", label: "Venue / lobby" }, { key: "series", label: "Format" },
          { key: "status", label: "Status", render: row => <span className="admin-record-title"><StatusBadge>{row.effectiveStatus}</StatusBadge>{row.eligibilityIssue && <small>{row.eligibilityIssue}</small>}</span> },
          { key: "actions", label: "Actions", render: row => row.archived ? "Archived bracket match" : row.scheduleStatus === "Scheduled" ? <div className="team-actions"><button className="admin-button admin-button-secondary" disabled={busy || !!editing || row.bracketBlocked} onClick={() => { setEditing(row); setMessage(""); setError(""); }}>Edit schedule</button><button className="admin-button admin-button-secondary" disabled={busy || !!editing || !!row.result?.history.length} onClick={() => cancel(row)}>Cancel match</button></div> : "Cancelled (terminal)" },
        ]} />}
      </>}
    </AdminPanel>
  </>;
}
