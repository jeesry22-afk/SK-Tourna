import { useCallback } from "react";
import { categories } from "../../features/tournaments/data.js";
import PublicLineups from "../../features/lineups/PublicLineups.jsx";
import { useRegistrationData } from "../../features/registrations/useRegistrationData.js";
import { managedTeams } from "../../app/teamServices.js";
import { tournamentGames } from "../../app/gameServices.js";
import { registrations } from "../../app/registrationServices.js";

export default function DemoLineups({ gameId }) {
  const load = useCallback(() => registrations.publicGame(gameId), [gameId]);
  const { loading, data, error, refresh } = useRegistrationData(registrations, tournamentGames, load);
  const category = categories.find(row => row.id === data?.gameTypeId);
  return <div className="container page">
    <a className="button outline" href="#/registrations">Back to demo competitions</a>
    {loading ? <p role="status">Loading competition…</p> : error ? <p role="alert" className="registration-error">{error} <button className="button outline" onClick={refresh}>Retry competition</button></p> : !data || !category ? <h1>Competition unavailable</h1> : <>
      <div className="section-title"><h1>{data.name} lineups</h1></div>
      <p className="registration-preview">Confirmed browser-local demo lineups only. No real tournament publication or cross-device synchronization.</p>
      <PublicLineups service={managedTeams} games={tournamentGames} registrations={registrations} gameId={gameId} category={category} season={{ name: data.name }} />
    </>}
  </div>;
}
