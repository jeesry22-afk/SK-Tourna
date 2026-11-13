import { useCallback, useEffect } from "react";
import { useRegistrationData } from "../registrations/useRegistrationData.js";
import StandingsTable from "./StandingsTable.jsx";

export default function PublicStandings({ results, schedules, games, teams, registrations, gameId, fallback }) {
  const load = useCallback(() => results.publicCompetition(gameId), [results, gameId]);
  const { loading, data, error, refresh } = useRegistrationData(results, games, load);
  useEffect(() => { const stops = [schedules, teams, registrations].map(source => source.subscribe(refresh)); return () => stops.forEach(stop => stop()); }, [schedules, teams, registrations, refresh]);
  if (loading) return <p>Checking demo standings…</p>;
  if (error) return <p className="registration-error" role="alert">{error} <button className="button outline" onClick={refresh}>Retry standings</button></p>;
  if (!data.game || !data.hasDemoSchedule) return fallback;
  return <StandingsTable data={data.standings} />;
}
