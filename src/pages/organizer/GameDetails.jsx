import { AdminPageHeading, AdminPanel } from "../../features/admin/ManagementUI.jsx";
import { useAssignedGames } from "../../features/organizers/useAssignedGames.js";
import RegistrationManagement from "../../features/registrations/RegistrationManagement.jsx";
import { registrations } from "../../app/registrationServices.js";
import TeamManagement from "../../features/teams/TeamManagement.jsx";
import { managedTeams } from "../../app/teamServices.js";
import MatchManagement from "../../features/matches/MatchManagement.jsx";
import { matchScheduling, matchResults } from "../../app/matchServices.js";
import ResultManagement from "../../features/matches/ResultManagement.jsx";
import BracketManagement from "../../features/brackets/BracketManagement.jsx";
import {tournamentBrackets} from "../../app/bracketServices.js";

export default function GameDetails({ user, games, gameId }) {
  const { loading, data: game, error } = useAssignedGames(games, user.id, gameId);
  if (loading) return <p className="admin-empty-state" role="status">Checking competition access…</p>;
  if (error) return <><AdminPageHeading title="Competition unavailable" description="This view is restricted to your assigned competitions." /><p className="admin-form-error" role="alert">{error}</p><a className="admin-button admin-button-secondary" href="#/organizer">Back to organizer dashboard</a></>;
  return (
    <>
      <AdminPageHeading eyebrow="ASSIGNED COMPETITION" title={game.name} description={`${game.seasonName} · ${game.gameTypeName}`} />
      <AdminPanel title="Game details" description="Competition details, registrations, team lineups, schedules and reviewed demo results.">
        <dl className="admin-details"><div><dt>Season</dt><dd>{game.seasonName}</dd></div><div><dt>Game type</dt><dd>{game.gameTypeName}</dd></div><div><dt>Competition status</dt><dd>{game.status}</dd></div><div><dt>Visibility</dt><dd>{game.visibility === "published" ? "Published" : "Draft"}</dd></div><div><dt>Format</dt><dd>{game.format}</dd></div><div><dt>Dates</dt><dd>{game.date || "Not scheduled"}</dd></div><div><dt>Venue</dt><dd>{game.venue || "Not specified"}</dd></div><div><dt>Primary organizer</dt><dd>{game.organizerName}</dd></div></dl>
      </AdminPanel>
      <RegistrationManagement service={registrations} games={games} actor={{ role: "organizer", id: user.id }} gameId={gameId} />
      <TeamManagement service={managedTeams} games={games} registrations={registrations} actor={{ role: "organizer", id: user.id }} gameId={gameId} />
      <MatchManagement service={matchScheduling} results={matchResults} games={games} teams={managedTeams} registrations={registrations} actor={{ role: "organizer", id: user.id }} gameId={gameId} />
      <ResultManagement service={matchResults} schedules={matchScheduling} games={games} teams={managedTeams} registrations={registrations} actor={{ role: "organizer", id: user.id }} gameId={gameId} />
      <BracketManagement service={tournamentBrackets} schedules={matchScheduling} results={matchResults} games={games} teams={managedTeams} registrations={registrations} actor={{role:"organizer",id:user.id}} gameId={gameId}/>
      <a className="admin-button admin-button-secondary" href="#/organizer">Back to organizer dashboard</a>
    </>
  );
}
