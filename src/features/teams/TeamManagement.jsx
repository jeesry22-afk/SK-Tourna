import { useCallback, useEffect, useState } from "react";
import { AdminPanel, AdminTable, StatusBadge } from "../admin/ManagementUI.jsx";
import { useRegistrationData } from "../registrations/useRegistrationData.js";
import TeamForm from "./TeamForm.jsx";
import { useWorkspaceFilters } from "../admin/useWorkspaceFilters.js";
import { confirmUnsavedChanges } from "../forms/unsavedChanges.js";

export default function TeamManagement({ service, games, registrations, actor, gameId = "" }) {
  const [filters, updateFilters] = useWorkspaceFilters();
  const competition = filters.game, organizerId = filters.organizer, status = filters.status;
  const [search, setSearch] = useState("");
  const [registrationId, setRegistration] = useState(""), [editing, setEditing] = useState(null), [error, setError] = useState(""), [message, setMessage] = useState(""), [busy, setBusy] = useState(false);
  const load = useCallback(() => service.list({ role: actor.role, ...(actor.id ? { id: actor.id } : {}) }, { gameId: gameId || competition, organizerId, search, status }), [service, actor.role, actor.id, gameId, competition, organizerId, search, status]);
  const { loading, data, error: loadError, refresh } = useRegistrationData(service, games, load);
  useEffect(() => registrations.subscribe(refresh), [registrations, refresh]);
  useEffect(() => { setEditing(null); setRegistration(""); setError(""); }, [gameId, competition, organizerId, status]);
  const action = async work => {
    setBusy(true); setError(""); setMessage("");
    try { await work(); await refresh(); }
    catch (error) { setError(error.message); await refresh(); }
    finally { setBusy(false); }
  };
  const confirm = team => action(async () => {
    if (!window.confirm("Confirm this lineup? Only confirmed, valid lineups of published games expose player names publicly in this browser.")) return;
    try { await service.confirm(actor, team.id, { expected: team }); }
    catch (error) {
      if (error.code !== "POSSIBLE_DUPLICATE" || !window.confirm(error.message)) throw error;
      await service.confirm(actor, team.id, { expected: team, reviewedDuplicateKeys: error.duplicates });
    }
    setMessage("Confirmed lineup saved in this browser.");
  });
  return <>
    {editing && data?.teams.some(team => team.id === editing.id) && !loadError && <AdminPanel title="Edit team and lineup" description="Changes are local demo data only.">
      <TeamForm key={`${editing.id}:${editing.revision}:${editing.sourceRevision}`} team={editing} onCancel={() => setEditing(null)} onReload={async () => { try { setEditing(await service.get(actor, editing.id)); } catch (error) { setError(error.message); } }}
        onSave={async (fields, options) => { await service.update(actor, editing.id, fields, { ...options, expected: editing }); setEditing(null); setMessage("Team saved as Draft in this browser."); }} />
    </AdminPanel>}
    <AdminPanel title="Teams and lineups" description="Temporary browser-local team management. Frontend role checks are not production security.">
      {message && <p className="organizer-success" role="status">{message}</p>}
      {(error || loadError) && <p className="admin-form-error" role="alert">{error || loadError} <button className="admin-button admin-button-secondary" onClick={refresh}>Retry teams</button></p>}
      {loading ? <p role="status">Loading teams…</p> : !loadError && data && <>
        <div className="admin-toolbar">
          {!gameId && <label>Competition<select aria-label="Team competition" value={competition} onChange={e => updateFilters({ game: e.target.value })}><option value="">All competitions</option>{data.games.map(game => <option key={game.id} value={game.id}>{game.name}</option>)}</select></label>}
          {actor.role === "admin" && <label>Organizer<select aria-label="Team organizer" value={organizerId} onChange={e => updateFilters({ organizer: e.target.value })}><option value="">All organizers</option>{data.organizers.map(row => <option key={row.id} value={row.id}>{row.displayName}</option>)}</select></label>}
          <label>Search teams<input aria-label="Search teams" value={search} onChange={e => { if (confirmUnsavedChanges()) { setSearch(e.target.value); setEditing(null); } }} /></label>
          <label>Lineup status<select aria-label="Team lineup status" value={status} onChange={e => updateFilters({ status: e.target.value })}><option value="">All lineups</option>{["Draft", "Confirmed", "Needs review", "Unavailable"].map(value => <option key={value}>{value}</option>)}</select></label>
        </div>
        <div className="team-import organizer-form"><label>Approved registration<select aria-label="Approved registration" value={registrationId} onChange={e => setRegistration(e.target.value)} disabled={busy || !!editing}><option value="">Choose an approved registration</option>{data.registrations.map(row => <option key={row.id} value={row.id}>{row.teamName} · {data.games.find(game => game.id === row.tournamentGameId)?.name}</option>)}</select></label>
          <button className="admin-button admin-button-primary" disabled={!registrationId || busy || !!editing} onClick={() => action(async () => { setEditing(await service.fromRegistration(actor, registrationId)); setRegistration(""); setSearch(""); })}>Create team</button>
          <p>One team per approved registration. Importing again preserves existing team edits.</p>
        </div>
        {!data.teams.length ? <p className="admin-empty-state">No managed teams match these filters.</p> : <AdminTable label="Managed teams" rows={data.teams} rowKey={team => team.id} columns={[
          { key: "name", label: "Team", render: team => <span className="admin-record-title">{team.name}<small>{team.gameName}</small></span> },
          { key: "registrationStatus", label: "Registration" }, { key: "effectiveStatus", label: "Lineup", render: team => <StatusBadge>{team.effectiveStatus}</StatusBadge> },
          { key: "players", label: "Players", render: team => <span className="admin-record-title">{team.players.length} current<small>{team.registeredPlayers} registered · {team.confirmedPlayers} confirmed</small></span> },
          { key: "actions", label: "Actions", render: team => <div className="team-actions">
            <button className="admin-button admin-button-secondary" aria-label={`Edit team ${team.name}`} disabled={busy || !!editing} onClick={() => { setEditing(team); setError(""); setMessage(""); }}>Edit team</button>
            {team.registrationStatus === "Approved" && !team.sourceChanged && team.effectiveStatus !== "Confirmed" && <button className="admin-button admin-button-secondary" aria-label={`Confirm lineup ${team.name}`} disabled={busy || !!editing} onClick={() => confirm(team)}>Confirm lineup</button>}
            {team.sourceChanged && team.registrationStatus === "Approved" && <button className="admin-button admin-button-secondary" aria-label={`Reimport registration ${team.name}`} disabled={busy || !!editing} onClick={() => action(async () => {
              if (!window.confirm("Replace team edits with the current approved registration and return the lineup to Draft?")) return;
              await service.reimport(actor, team.id, { expected: team, confirmedReplacement: true }); setMessage("Approved source reimported. Lineup is Draft.");
            })}>Reimport registration</button>}
          </div> },
        ]} />}
      </>}
    </AdminPanel>
  </>;
}
