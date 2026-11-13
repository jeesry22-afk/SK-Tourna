import { AdminPageHeading } from "../../features/admin/ManagementUI.jsx";
import MatchManagement from "../../features/matches/MatchManagement.jsx";
import ResultManagement from "../../features/matches/ResultManagement.jsx";
import { matchScheduling, matchResults } from "../../app/matchServices.js";
import { tournamentGames } from "../../app/gameServices.js";
import { managedTeams } from "../../app/teamServices.js";
import { registrations } from "../../app/registrationServices.js";

export default function Matches() {
  return <><AdminPageHeading title="Match scheduling" description="Schedule confirmed demo teams, review match results and derive supported standings. No automatic brackets." />
    <MatchManagement service={matchScheduling} results={matchResults} games={tournamentGames} teams={managedTeams} registrations={registrations} actor={{ role: "admin" }} />
    <ResultManagement service={matchResults} schedules={matchScheduling} games={tournamentGames} teams={managedTeams} registrations={registrations} actor={{ role: "admin" }} />
  </>;
}
