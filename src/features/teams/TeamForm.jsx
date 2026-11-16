import { useEffect, useRef, useState } from "react";
import { useUnsavedChanges } from "../forms/useUnsavedChanges.js";
import { useFieldFeedback } from "../forms/useFieldFeedback.js";

const freshPlayer = () => ({ name: "", gameId: "", zone: "", birthDate: "", jersey: "", clientKey: globalThis.crypto.randomUUID() });
export default function TeamForm({ team, onSave, onCancel, onReload }) {
  const [name, setName] = useState(team.name), [email, setEmail] = useState(team.email), [representativeName, setRepresentative] = useState(team.representativeName);
  const [players, setPlayers] = useState(() => team.players.map(row => ({ ...row, clientKey: row.id }))), [captainId, setCaptain] = useState(team.captainId || "");
  const [confirmedRemoval, setRemoval] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const currentFields = JSON.stringify([name, email, representativeName, players, captainId]);
  const originalFields = useRef(currentFields);
  const confirmDiscard = useUnsavedChanges(currentFields !== originalFields.current, busy);
  const heading = useRef(null), issue = useRef(null);
  useEffect(() => { heading.current?.focus(); }, []);
  useEffect(() => { if (error) issue.current?.focus(); }, [error]);
  useFieldFeedback(error, issue);
  const editPlayer = (index, key, value) => setPlayers(rows => rows.map((row, i) => i === index ? { ...row, [key]: value } : row));
  const remove = (player, index) => {
    if (player.id && !window.confirm("Remove this saved player? Saving will return the lineup to Draft. Removing the captain clears that selection.")) return;
    if (player.id) setRemoval(true);
    if (player.id === captainId) setCaptain("");
    setPlayers(rows => rows.filter((_, i) => i !== index));
  };
  return <form className="organizer-form team-editor" aria-label="Edit team and lineup" noValidate onSubmit={async event => {
    event.preventDefault(); setBusy(true); setError("");
    try { await onSave({ name, email, representativeName, captainId: captainId || null, players: players.map(({ clientKey, ...row }) => row) }, { confirmedRemoval }); }
    catch (error) { setError(error.message); } finally { setBusy(false); }
  }}>
    <h3 ref={heading} tabIndex={-1}>{team.name}</h3>
    <p>Registration: {team.registrationStatus}. Registered players: {team.registeredPlayers}. Confirmed players: {team.confirmedPlayers}.</p>
    <p>Source registration: {team.registrationId}. Competition: {team.gameName}.</p>
    <p>Roster bounds: {team.rules.minPlayers}–{team.rules.maxPlayers} players.</p>
    <p>Saving edits returns the lineup to Draft. Save new players before selecting them as captain. Use invented test data only.</p>
    {team.gameTypeId === "basketball" && team.possibleDuplicates.length > 0 && <div className="admin-form-error"><p>Possible duplicate basketball identities require human review.</p><ul>{team.possibleDuplicates.map(key => <li key={key}>{key}</li>)}</ul></div>}
    {team.sourceChanged && <p className="admin-form-error">The source registration changed. Cancel and explicitly reimport it before editing or confirming.</p>}
    {error && <p className="admin-form-error" role="alert" ref={issue} tabIndex={-1}>{error} <button type="button" className="admin-button admin-button-secondary" onClick={onReload}>Reload saved team</button></p>}
    <fieldset disabled={busy || team.registrationStatus !== "Approved" || team.sourceChanged}>
      <label>Team name<input value={name} onChange={e => setName(e.target.value)} required maxLength={80} /></label>
      <label>Representative name<input value={representativeName} onChange={e => setRepresentative(e.target.value)} maxLength={80} /></label>
      <label>Representative Gmail<input type="email" value={email} onChange={e => setEmail(e.target.value)} required maxLength={254} /></label>
      <label>Captain<select aria-label="Captain" value={captainId} onChange={e => setCaptain(e.target.value)}><option value="">Choose a captain</option>{players.filter(row => row.id).map(row => <option key={row.id} value={row.id}>{row.name || "Unnamed player"}</option>)}</select></label>
      {players.map((player, index) => <fieldset className="team-player" key={player.clientKey}><legend>Roster player {index + 1}</legend>
        <label>Player name<input value={player.name} onChange={e => editPlayer(index, "name", e.target.value)} maxLength={80} /></label>
        {team.gameTypeId === "basketball" ? <>
          <label>Birth date<input type="date" value={player.birthDate} onChange={e => editPlayer(index, "birthDate", e.target.value)} /></label>
          <label>Jersey number<input value={player.jersey} onChange={e => editPlayer(index, "jersey", e.target.value)} inputMode="numeric" maxLength={3} /></label>
        </> : <>
          <label>In-game ID<input value={player.gameId} onChange={e => editPlayer(index, "gameId", e.target.value)} maxLength={80} /></label>
          {team.gameTypeId === "mlbb" && <label>Server / zone<input value={player.zone} onChange={e => editPlayer(index, "zone", e.target.value)} maxLength={20} /></label>}
        </>}
        <button type="button" className="admin-button admin-button-secondary" aria-label={`Remove player ${index + 1}`} onClick={() => remove(player, index)}>Remove player</button>
      </fieldset>)}
      <button type="button" className="admin-button admin-button-secondary" disabled={players.length >= team.rules.maxPlayers} onClick={() => setPlayers(rows => [...rows, freshPlayer()])}>Add player</button>
      <div className="organizer-actions"><button className="admin-button admin-button-primary" type="submit">{busy ? "Saving…" : "Save team"}</button></div>
    </fieldset>
    <button type="button" className="admin-button admin-button-secondary" onClick={() => { if (confirmDiscard()) onCancel(); }} disabled={busy}>Cancel team edits</button>
  </form>;
}
