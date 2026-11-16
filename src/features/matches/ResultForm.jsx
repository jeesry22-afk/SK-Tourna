import { useEffect, useRef, useState } from "react";
import { scheduleTime } from "./time.js";
import { useUnsavedChanges } from "../forms/useUnsavedChanges.js";
import { useFieldFeedback } from "../forms/useFieldFeedback.js";

export default function ResultForm({ match, blocked, onSave, onFinalize, onReload, onClose }) {
  const saved = match.result.draft, original = saved?.games || match.finalResult?.games || [[null, null]];
  const [scores, setScores] = useState(() => original.map(pair => pair.map(value => value === null ? "" : String(value))));
  const [reason, setReason] = useState(saved?.correctionReason || ""), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const heading = useRef(null), issue = useRef(null);
  useEffect(() => { heading.current?.focus(); }, []);
  useEffect(() => { if (error) issue.current?.focus(); }, [error]);
  useFieldFeedback(error, issue);
  const games = scores.map(pair => pair.map(value => value === "" ? null : Number(value)));
  const dirty = !saved || JSON.stringify(games) !== JSON.stringify(saved.games) || reason !== saved.correctionReason;
  const confirmDiscard = useUnsavedChanges(JSON.stringify(games) !== JSON.stringify(original) || reason !== (saved?.correctionReason || ""), busy);
  const perform = async final => {
    if (final ? !window.confirm(`Finalize the saved result for ${match.homeName} vs ${match.awayName}: ${saved.games.map(pair => pair.join(":" )).join(", ")}? ${match.finalResult ? `Correction: ${saved.correctionReason}. This replaces the public final and standings.` : "This publishes scores to this browser's public demo."}`) : match.finalResult && !window.confirm("Review this correction draft? The previous final stays public until you explicitly finalize the replacement.")) return;
    setBusy(true); setError("");
    try { if (final) await onFinalize(); else await onSave({ games, correctionReason: reason }); }
    catch (error) { setError(error.message); } finally { setBusy(false); }
  };
  return <form className="organizer-form result-form" aria-label="Match result form" noValidate onSubmit={event => { event.preventDefault(); perform(false); }}>
    <h3 ref={heading} tabIndex={-1}>{match.homeName} vs {match.awayName}</h3>
    <p>{match.series} · {match.resultStatus}. {match.scoring.basketball ? "Enter whole point scores, 0–999. A tied final is not allowed." : "Record each played game's winner as 1:0 or 0:1, in order. Stop after the deciding game; this is not kill/round scoring."}</p>
    <p>Save a draft, review its scores, then finalize. Drafts and correction reasons are private demo management data.</p>
    {blocked && <p className="admin-form-error">This match is cancelled, unavailable, archived or needs lineup/bracket conflict review. Its result history is preserved; editing is disabled.</p>}
    {error && <p className="admin-form-error" role="alert" tabIndex={-1} ref={issue}>{error} <button className="admin-button admin-button-secondary" type="button" onClick={async () => { try { await onReload(); } catch (error) { setError(error.message); } }}>Reload saved result</button></p>}
    <fieldset disabled={busy || blocked}>
      {scores.map((pair, index) => <div className="result-game" key={index}><strong>Game {index + 1}</strong>{pair.map((value, side) => <label key={side}>{side === 0 ? match.homeName : match.awayName}<input type="number" min={0} max={match.scoring.basketball ? 999 : 1} step={1} aria-label={`Game ${index + 1} ${side === 0 ? "home" : "away"} score`} value={value} onChange={event => { setScores(current => current.map((pair, i) => i === index ? pair.map((item, j) => j === side ? event.target.value : item) : pair)); setError(""); }} /></label>)}</div>)}
      <div className="organizer-actions"><button className="admin-button admin-button-secondary" type="button" disabled={scores.length >= match.scoring.bestOf} onClick={() => setScores(current => [...current, ["", ""]])}>Add game</button><button className="admin-button admin-button-secondary" type="button" disabled={!scores.length} onClick={() => setScores(current => current.slice(0, -1))}>Remove last game</button></div>
      {match.finalResult && <label>Correction reason<textarea aria-label="Correction reason" value={reason} maxLength={500} onChange={event => setReason(event.target.value)} required /></label>}
      <div className="organizer-actions"><button className="admin-button admin-button-primary" type="submit">{match.finalResult ? "Save correction draft" : "Save result draft"}</button><button className="admin-button admin-button-primary" type="button" disabled={!saved || dirty} onClick={() => perform(true)}>Finalize saved draft</button></div>
    </fieldset>
    <button className="admin-button admin-button-secondary" type="button" disabled={busy} onClick={() => { if (confirmDiscard()) onClose(); }}>Close result editor</button>
    <section aria-label="Result history"><h3>Result history</h3>
      {!match.result.history.length ? <p>No finalized results yet.</p> : <ol className="result-history">{match.result.history.map(entry => <li key={entry.version}><strong>Version {entry.version}: {entry.homeScore} : {entry.awayScore}</strong><p>Winner: {entry.winnerTeamId === match.homeTeamId ? match.homeName : match.awayName} · {scheduleTime(entry.finalizedAt)} · {entry.reviewedBy.role === "admin" ? "Demo Admin" : "Demo Organizer"}</p><p>Played games: {entry.games.map(pair => pair.join(":" )).join(", ")}{entry.correctionReason && ` · Correction: ${entry.correctionReason}`}</p></li>)}</ol>}
    </section>
  </form>;
}
