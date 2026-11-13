import { AdminPageHeading } from "../../features/admin/ManagementUI.jsx";
import MatchManagement from "../../features/matches/MatchManagement.jsx";
import { matchScheduling } from "../../app/matchServices.js";
import { tournamentGames } from "../../app/gameServices.js";
import { managedTeams } from "../../app/teamServices.js";
import { registrations } from "../../app/registrationServices.js";

export default function Matches() {
  return <><AdminPageHeading title="Match scheduling" description="Schedule confirmed demo teams without generating scores or brackets." />
    <MatchManagement service={matchScheduling} games={tournamentGames} teams={managedTeams} registrations={registrations} actor={{ role: "admin" }} />
  </>;
}
