import { useEffect, useRef, useState } from "react";
import { GAME_FORMATS, GAME_STATUSES } from "./games.js";
import { useUnsavedChanges } from "../forms/useUnsavedChanges.js";
import { useFieldFeedback } from "../forms/useFieldFeedback.js";
import { scheduleInput, scheduleInstant } from "../matches/time.js";

const storedDate = (value, original) => value === scheduleInput(original) ? original || "" : value ? scheduleInstant(value) : "";

export default function GameForm({ game, catalog, onSave, onCancel, onReload }) {
  const [fields, setFields] = useState(() => ({ name: game.name || "", seasonId: game.seasonId || catalog.seasons[0]?.id || "",
    gameTypeId: game.gameTypeId || catalog.gameTypes[0]?.id || "", status: game.status || "Upcoming", format: game.format || "Double elimination",
    date: game.date || "", venue: game.venue || "", visibility: game.visibility || "draft", primaryOrganizerId: game.primaryOrganizerId || "",
    capacity: game.capacity ?? 8, registrationOpensAt: scheduleInput(game.registrationOpensAt), registrationClosesAt: scheduleInput(game.registrationClosesAt), minPlayers: game.minPlayers ?? 5, maxPlayers: game.maxPlayers ?? 6 }));
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);
  const originalFields = useRef(JSON.stringify(fields));
  const confirmDiscard = useUnsavedChanges(JSON.stringify(fields) !== originalFields.current, busy);
  const titleRef = useRef(null), errorRef = useRef(null);
  useEffect(() => { titleRef.current?.focus(); }, []);
  useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);
  useFieldFeedback(error, errorRef);
  const change = event => { setFields(value => ({ ...value, [event.target.name]: event.target.value })); setError(""); };
  const submit = async event => {
    event.preventDefault(); setBusy(true); setError("");
    try { await onSave({ ...fields, primaryOrganizerId: fields.primaryOrganizerId || null, capacity: Number(fields.capacity), minPlayers: Number(fields.minPlayers), maxPlayers: Number(fields.maxPlayers),
      registrationOpensAt: storedDate(fields.registrationOpensAt, game.registrationOpensAt),
      registrationClosesAt: storedDate(fields.registrationClosesAt, game.registrationClosesAt) }); }
    catch (error) { setError(error.message); setConflict(error.code === "GAME_CHANGED"); }
    finally { setBusy(false); }
  };
  const reload = async () => {
    setBusy(true); setError("");
    try { await onReload(); }
    catch (error) { setError(error.message); }
    finally { setBusy(false); }
  };
  return (
    <form className="organizer-form game-form" aria-label={game.id ? "Edit competition form" : "Create competition form"} onSubmit={submit} noValidate>
      <p>Temporary demo competition. Published games require one active organizer. Saved competitions retain their season and game type.</p>
      {error && <p className="admin-form-error" role="alert" ref={errorRef} tabIndex={-1}>{error}</p>}
      <fieldset disabled={busy}>
        {conflict && <div><p>Reloading replaces your unsaved changes with the latest saved competition.</p><button className="admin-button admin-button-secondary" type="button" onClick={reload}>Reload saved competition</button></div>}
        <label>Game title<input ref={titleRef} name="name" value={fields.name} onChange={change} maxLength={120} required /></label>
        <label>Season<select aria-label="Season" name="seasonId" value={fields.seasonId} onChange={change} disabled={!!game.id}>{catalog.seasons.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
        <label>Game type<select aria-label="Game type" name="gameTypeId" value={fields.gameTypeId} onChange={change} disabled={!!game.id}>{catalog.gameTypes.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
        <label>Competition status<select aria-label="Competition status" name="status" value={fields.status} onChange={change}>{GAME_STATUSES.map(status => <option key={status}>{status}</option>)}</select></label>
        <label>Format<select aria-label="Format" name="format" value={fields.format} onChange={change}>{GAME_FORMATS.map(format => <option key={format}>{format}</option>)}</select></label>
        <label>Dates<input name="date" value={fields.date} onChange={change} maxLength={120} placeholder="Demo schedule or date range" /></label>
        <label>Venue<input name="venue" value={fields.venue} onChange={change} maxLength={160} /></label>
        <label>Team capacity<input type="number" min={1} max={1024} name="capacity" value={fields.capacity} onChange={change} required /></label>
        <label>Minimum players<input type="number" min={1} max={30} name="minPlayers" value={fields.minPlayers} onChange={change} required /></label>
        <label>Maximum players<input type="number" min={1} max={30} name="maxPlayers" value={fields.maxPlayers} onChange={change} required /></label>
        <label>Registration opens (PHT, UTC+08:00)<input type="datetime-local" name="registrationOpensAt" value={fields.registrationOpensAt} onChange={change} /></label>
        <label>Registration closes (PHT, UTC+08:00)<input type="datetime-local" name="registrationClosesAt" value={fields.registrationClosesAt} onChange={change} /></label>
        <p>Registration dates use Philippine Time (UTC+08:00); blank dates add no time limit. Pending and approved entries hold slots. Paid events remain in-person only.</p>
        <label>Visibility<select aria-label="Visibility" name="visibility" value={fields.visibility} onChange={change}><option value="draft">Draft</option><option value="published">Published</option></select></label>
        <label>Primary organizer<select aria-label="Primary organizer" name="primaryOrganizerId" value={fields.primaryOrganizerId} onChange={change}>
          <option value="">Unassigned</option>
          {catalog.organizers.map(row => <option key={row.id} value={row.id} disabled={!row.active}>{row.displayName}{row.active ? "" : " (inactive)"}</option>)}
          {fields.primaryOrganizerId && !catalog.organizers.some(row => row.id === fields.primaryOrganizerId) && <option value={fields.primaryOrganizerId} disabled>Missing organizer — reassign</option>}
        </select></label>
        <div className="organizer-actions"><button className="admin-button admin-button-primary" type="submit">{busy ? "Saving…" : "Save game"}</button><button className="admin-button admin-button-secondary" type="button" onClick={() => { if (confirmDiscard()) onCancel(); }}>Cancel</button></div>
      </fieldset>
    </form>
  );
}
