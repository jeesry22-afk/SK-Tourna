import { useCallback, useEffect } from "react";
import { useRegistrationData } from "../registrations/useRegistrationData.js";
import { scheduleTime, SCHEDULE_ZONE_LABEL } from "./time.js";
import StandingsTable from "./StandingsTable.jsx";

export default function PublicSchedule({ service, results, games, teams, registrations, gameId, fallback = null, standalone = false }) {
  const load = useCallback(() => results.publicCompetition(gameId), [results, gameId]);
  const { loading, data, error, refresh } = useRegistrationData(results, games, load);
  useEffect(() => { const stopTeams = teams.subscribe(refresh), stopRegistrations = registrations.subscribe(refresh); return () => { stopTeams(); stopRegistrations(); }; }, [teams, registrations, refresh]);
  useEffect(() => service.subscribe(refresh), [service, refresh]);
  if (loading) return <p>Checking demo match schedules…</p>;
  if (error) return <p className="registration-error" role="alert">{error} <button className="button outline" onClick={refresh}>Retry schedule</button></p>;
  if (!data.game) return standalone ? <h1>Competition unavailable</h1> : fallback;
  if (!data.hasDemoSchedule && !standalone) return fallback;
  return <>
    {standalone && <div className="section-title"><h1>{data.game.name} schedule</h1></div>}
    <section className="demo-schedule" aria-label="Demo match schedule">
      <div className="section-title"><h2>Match schedule</h2></div>
      <p className="registration-preview">Temporary browser-local demo · {SCHEDULE_ZONE_LABEL}. Only finalized eligible results are public. Single-elimination brackets are generated separately after seeding review.</p>
      {!data.matches.length && <p>{data.hasDemoSchedule ? "Scheduled participants require review. Matches are withheld until their lineups are eligible again or the schedule is corrected." : "No demo matches have been scheduled yet."}</p>}
      <div className="demo-schedule-list">{data.matches.map(match => <article className="match-card demo-schedule-card" key={match.id}>
        <div className="match-meta"><span>{scheduleTime(match.startsAt)}<br />Until {scheduleTime(match.endsAt)}</span><span className="match-state">{match.result ? "Completed" : match.scheduleStatus}</span></div>
        <div className="match-teams"><strong>{match.homeName}</strong><div className="match-score"><strong>{match.result ? <><span className={match.result.homeScore > match.result.awayScore ? "score-winner" : "score-loser"}>{match.result.homeScore}</span>{" : "}<span className={match.result.awayScore > match.result.homeScore ? "score-winner" : "score-loser"}>{match.result.awayScore}</span></> : "VS"}</strong><small>{match.series}</small></div><strong>{match.awayName}</strong></div>
        {match.result && <p>Winner: {match.result.winner} · Games: {match.result.games.map(pair => pair.join(":" )).join(", ")}</p>}
        <p className="demo-match-venue">{match.venue}</p>
      </article>)}</div>
    </section>
    {standalone && data.hasDemoSchedule && <StandingsTable data={data.standings} />}
  </>;
}
