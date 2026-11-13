import { useCallback } from "react";
import { categories } from "../../features/tournaments/data.js";
import Registration from "../../features/registrations/Registration.jsx";
import { useRegistrationData } from "../../features/registrations/useRegistrationData.js";
import { registrations } from "../../app/registrationServices.js";
import { tournamentGames } from "../../app/gameServices.js";

export default function DemoRegistrations({ gameId }) {
  const load = useCallback(() => gameId ? registrations.publicGame(gameId) : registrations.publicGames(), [gameId]);
  const { loading, data, error, refresh } = useRegistrationData(registrations, tournamentGames, load);
  if (loading) return <div className="container page" role="status">Loading demo competitions…</div>;
  if (error) return <div className="container page"><p className="registration-error" role="alert">{error}</p><button className="button outline" onClick={refresh}>Retry registrations</button></div>;
  if (gameId) {
    const category = categories.find(row => row.id === data?.gameTypeId);
    if (!data || !category) return <div className="container page"><h1>Online registration unavailable</h1><p>This published demo competition is unavailable.</p><a className="button outline" href="#/registrations">Back to competitions</a></div>;
    return <Registration category={category} season={{ id: data.id, name: data.name }} formPage demoGame={data} returnUrl="#/registrations" onSubmit={input => registrations.submit(data.id, input)} />;
  }
  return <div className="container page"><div className="section-title"><h1>Demo registrations</h1></div>
    <p className="registration-preview">Temporary browser-local testing only. Use invented details. Nothing is sent to a server or another device.</p>
    {!data.length && <p role="status">No published demo competitions yet. Existing tournament pages retain their fixture previews.</p>}
    <div className="demo-competition-list">{data.map(game => <article className="registration-panel" key={game.id}>
      <h2>{game.name}</h2><p>{game.seasonName} · {game.gameTypeName}</p>
      <p>{game.settings.remaining} of {game.settings.capacity} demo slots available</p>
      <p><a href={`#/lineups/${encodeURIComponent(game.id)}`}>Confirmed lineups for {game.name}</a></p>
      <p><a href={`#/schedule/${encodeURIComponent(game.id)}`}>Match schedule for {game.name}</a></p>
      {game.format==="Single elimination"&&<p><a href={`#/bracket/${encodeURIComponent(game.id)}`}>Bracket for {game.name}</a></p>}
      {game.settings.state === "open" && game.settings.mode === "free" ? <a className="button primary" href={`#/registrations/${encodeURIComponent(game.id)}`}>Register for {game.name}</a> : <p>{game.settings.mode === "paid" ? "In-person registration only" : game.settings.state === "full" ? "Registration full" : "Registration closed"}</p>}
    </article>)}</div>
  </div>;
}
