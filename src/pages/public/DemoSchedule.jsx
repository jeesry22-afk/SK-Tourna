import PublicSchedule from "../../features/matches/PublicSchedule.jsx";
import { matchScheduling, matchResults } from "../../app/matchServices.js";
import { tournamentGames } from "../../app/gameServices.js";
import { managedTeams } from "../../app/teamServices.js";
import { registrations } from "../../app/registrationServices.js";

export default function DemoSchedule({ gameId }) {
  return <div className="container page"><a className="button outline" href="#/registrations">Back to demo competitions</a>
    <PublicSchedule service={matchScheduling} results={matchResults} games={tournamentGames} teams={managedTeams} registrations={registrations} gameId={gameId} standalone />
  </div>;
}
