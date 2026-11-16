import { useEffect, useRef, useState } from "react";
import { useUnsavedChanges } from "../forms/useUnsavedChanges.js";
import { useFieldFeedback } from "../forms/useFieldFeedback.js";
import { scheduleInput, scheduleInstant, SCHEDULE_ZONE_LABEL } from "./time.js";

const storedTime = (value, original) => original && value === scheduleInput(original) ? original : scheduleInstant(value);
export default function MatchForm({ match, catalog, gameId, onSave, onCancel, onReload, lockedPair = false }) {
  const initialGame = match.tournamentGameId || gameId || catalog.games.find(game => catalog.teams.filter(team => team.tournamentGameId === game.id).length >= 2)?.id || catalog.games[0]?.id || "";
  const [fields, setFields] = useState(() => ({ tournamentGameId: initialGame, homeTeamId: match.homeTeamId || "", awayTeamId: match.awayTeamId || "",
    startsAt: scheduleInput(match.startsAt), endsAt: scheduleInput(match.endsAt), venue: match.venue || "", series: match.series || catalog.games.find(game => game.id === initialGame)?.formats[0] || "" }));
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const originalFields = useRef(JSON.stringify(fields));
  const confirmDiscard = useUnsavedChanges(JSON.stringify(fields) !== originalFields.current, busy);
  const heading = useRef(null), issue = useRef(null);
  useEffect(() => { heading.current?.focus(); }, []);
  useEffect(() => { if (error) issue.current?.focus(); }, [error]);
  useFieldFeedback(error, issue);
  const change = event => { const { name, value } = event.target; if (name === "tournamentGameId" && !confirmDiscard()) return; setError(""); setFields(current => ({ ...current, [name]: value,
    ...(name === "tournamentGameId" ? { homeTeamId: "", awayTeamId: "", series: catalog.games.find(game => game.id === value)?.formats[0] || "" } : {}) })); };
  const game = catalog.games.find(game => game.id === fields.tournamentGameId), teams = catalog.teams.filter(team => team.tournamentGameId === fields.tournamentGameId);
  return <form className="organizer-form game-form match-form" aria-label="Match schedule form" noValidate onSubmit={async event => {
    event.preventDefault(); setBusy(true); setError("");
    try { await onSave({ ...fields, startsAt: storedTime(fields.startsAt, match.startsAt), endsAt: storedTime(fields.endsAt, match.endsAt) }); }
    catch (error) { setError(error.message); } finally { setBusy(false); }
  }}>
    <h3 ref={heading} tabIndex={-1}>{match.id ? "Edit or reschedule match" : "Create match"}</h3>
    <p>All dates and times use {SCHEDULE_ZONE_LABEL}, regardless of this browser's timezone. Start and end are required for overlap checks. No scores or brackets are generated.</p>
    {match.result && <p>Result work exists: participants and match format stay fixed. Edit results in the separate result panel.</p>}
    {match.eligibilityIssue && <p className="admin-form-error">{match.eligibilityIssue}</p>}
    {error && <p className="admin-form-error" ref={issue} tabIndex={-1} role="alert">{error}{match.id && <button type="button" className="admin-button admin-button-secondary" onClick={onReload}>Reload saved schedule</button>}</p>}
    <fieldset disabled={busy}>
      <label>Competition<select aria-label="Competition" name="tournamentGameId" value={fields.tournamentGameId} disabled={!!match.id || !!gameId} onChange={change}>{catalog.games.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
      {[["homeTeamId", "Home team", match.homeName], ["awayTeamId", "Away team", match.awayName]].map(([field, label, savedName]) => <label key={field}>{label}<select aria-label={label} name={field} value={fields[field]} onChange={change} disabled={!!match.result || !!match.bracketLink || lockedPair} required><option value="">Choose a confirmed team</option>
        {fields[field] && !teams.some(team => team.id === fields[field]) && <option value={fields[field]} disabled>{savedName || "Unavailable team"} (needs review)</option>}
        {teams.map(team => <option key={team.id} value={team.id}>{team.name}</option>)}
      </select></label>)}
      <label>Starts (PHT, UTC+08:00)<input type="datetime-local" name="startsAt" value={fields.startsAt} onChange={change} required /></label>
      <label>Ends (PHT, UTC+08:00)<input type="datetime-local" name="endsAt" value={fields.endsAt} onChange={change} required /></label>
      <label>Venue or online lobby<input name="venue" value={fields.venue} onChange={change} maxLength={160} required /></label>
      <label>Match format<select aria-label="Match format" name="series" value={fields.series} onChange={change} disabled={!!match.result}>{game?.formats.map(format => <option key={format}>{format}</option>)}</select></label>
      <div className="organizer-actions"><button className="admin-button admin-button-primary" type="submit">{busy ? "Saving…" : "Save schedule"}</button><button className="admin-button admin-button-secondary" type="button" onClick={() => { if (confirmDiscard()) onCancel(); }}>Cancel schedule edits</button></div>
    </fieldset>
  </form>;
}
