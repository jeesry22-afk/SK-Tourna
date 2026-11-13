import { useCallback, useEffect } from "react";
import Lineups from "./Lineups.jsx";
import { useRegistrationData } from "../registrations/useRegistrationData.js";

export default function PublicLineups({ service, games, registrations, gameId, category, season, fixtures = [] }) {
  const load = useCallback(() => service.publicLineups(gameId), [service, gameId]);
  const { loading, data, error, refresh } = useRegistrationData(service, games, load);
  useEffect(() => registrations.subscribe(refresh), [registrations, refresh]);
  if (loading) return <p role="status">Checking confirmed demo lineups…</p>;
  if (error) return <p className="registration-error" role="alert">{error} <button className="button outline" onClick={refresh}>Retry lineups</button></p>;
  if (!data.length && !fixtures.length) return <p>No confirmed demo lineups are available.</p>;
  return <Lineups category={category} season={season} teams={data.length ? data : fixtures} />;
}
