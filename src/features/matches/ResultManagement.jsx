import { useCallback, useEffect, useState } from "react";
import { AdminPanel, AdminTable, StatusBadge } from "../admin/ManagementUI.jsx";
import { useRegistrationData } from "../registrations/useRegistrationData.js";
import ResultForm from "./ResultForm.jsx";
import StandingsTable from "./StandingsTable.jsx";
import { useWorkspaceFilters } from "../admin/useWorkspaceFilters.js";

export default function ResultManagement({ service, schedules, games, teams, registrations, actor, gameId = "", competitionManaged = false }) {
  const [filters, updateFilters] = useWorkspaceFilters();
  const competition = filters.game, status = filters.rstatus;
  const [editing, setEditing] = useState(null), [message, setMessage] = useState("");
  const selected = gameId || competition;
  const load = useCallback(async () => ({ ...await service.list({ role: actor.role, ...(actor.id ? { id: actor.id } : {}) }, { gameId: selected, status }), standings: selected ? await service.standings({ role: actor.role, ...(actor.id ? { id: actor.id } : {}) }, selected) : null }), [service, actor.role, actor.id, selected, status]);
  const { loading, data, error, refresh } = useRegistrationData(service, games, load);
  useEffect(() => { const stops = [schedules, teams, registrations].map(source => source.subscribe(refresh)); return () => stops.forEach(stop => stop()); }, [schedules, teams, registrations, refresh]);
  useEffect(() => { setEditing(null); setMessage(""); }, [gameId, competition, status]);
  const current = data?.matches.find(row => row.id === editing?.id);
  return <AdminPanel title="Match results and standings" description="Temporary browser-local demo. Result edits are separate from schedule edits. Frontend permissions are not production security.">
    {message && <p className="organizer-success" role="status">{message}</p>}
    {error ? <p className="admin-form-error" role="alert">{error} <button className="admin-button admin-button-secondary" onClick={refresh}>Retry results</button></p> : loading ? <p role="status">Loading results…</p> : data && <>
      <div className="admin-toolbar">
        {!gameId && !competitionManaged && <label>Competition<select aria-label="Result competition" value={competition} onChange={event => updateFilters({ game: event.target.value })}><option value="">All competitions</option>{data.games.map(game => <option key={game.id} value={game.id}>{game.name}</option>)}</select></label>}
        <label>Status<select aria-label="Result status" value={status} onChange={event => updateFilters({ rstatus: event.target.value })}><option value="">All result statuses</option>{["Not recorded", "Draft", "Finalized", "Correction draft"].map(value => <option key={value}>{value}</option>)}</select></label>
      </div>
      {!data.matches.length ? <p className="admin-empty-state">No demo matches match these result filters. Create a schedule with confirmed teams first.</p> : <AdminTable label="Match results" rows={data.matches} rowKey={row => row.id} columns={[
        { key: "match", label: "Match", render: row => <span className="admin-record-title">{row.homeName} vs {row.awayName}<small>{row.gameName} · {row.series}</small></span> },
        { key: "schedule", label: "Schedule state", render: row => <span><StatusBadge>{row.effectiveStatus}</StatusBadge>{row.eligibilityIssue && <small>{row.eligibilityIssue}</small>}</span> },
        { key: "result", label: "Result", render: row => <span className="admin-record-title"><StatusBadge>{row.resultStatus}</StatusBadge><small>{row.finalResult ? `${row.finalResult.homeScore} : ${row.finalResult.awayScore} · Winner: ${row.finalResult.winnerTeamId === row.homeTeamId ? row.homeName : row.awayName}` : "No public final"}</small></span> },
        { key: "actions", label: "Actions", render: row => <button className="admin-button admin-button-secondary" onClick={() => { setEditing(row); setMessage(""); }}>Open results</button> },
      ]} />}
      {editing && <ResultForm key={`${editing.id}:${editing.revision}`} match={editing} blocked={!current || current.scheduleStatus !== "Scheduled" || !current.participantsEligible || current.archived || current.bracketBlocked}
        onSave={async input => { const row = await service.saveDraft(actor, editing.id, input, { expected: editing, confirmedCorrection: Boolean(editing.finalResult) }); setEditing(row); setMessage("Result draft saved in this browser."); }}
        onFinalize={async () => { const options={expected:editing,confirmed:true};let row;try{row=await service.finalize(actor,editing.id,options);}catch(error){if(error.code!=="BRACKET_CONFLICT_REVIEW_REQUIRED"||!window.confirm(`${error.message}\nConfirm this reviewed correction and preserve the affected records for explicit conflict resolution?`))throw error;row=await service.finalize(actor,editing.id,{...options,reviewedBracketConflicts:error.reviewToken});}setEditing(row);setMessage("Result finalized in this browser."); }}
        onReload={async () => { const latest = await service.list(actor, { gameId: editing.tournamentGameId }); setEditing(latest.matches.find(row => row.id === editing.id) || null); }} onClose={() => setEditing(null)} />}
      <StandingsTable data={data.standings} />
    </>}
  </AdminPanel>;
}
