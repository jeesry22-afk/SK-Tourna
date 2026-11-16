import { AdminPageHeading } from "../../features/admin/ManagementUI.jsx";
import { useCallback } from "react";
import { useRegistrationData } from "../../features/registrations/useRegistrationData.js";
import { useWorkspaceFilters } from "../../features/admin/useWorkspaceFilters.js";
import MatchManagement from "../../features/matches/MatchManagement.jsx";
import ResultManagement from "../../features/matches/ResultManagement.jsx";
import { matchScheduling, matchResults } from "../../app/matchServices.js";
import { tournamentGames } from "../../app/gameServices.js";
import { managedTeams } from "../../app/teamServices.js";
import { registrations } from "../../app/registrationServices.js";
import BracketManagement from "../../features/brackets/BracketManagement.jsx";
import {tournamentBrackets} from "../../app/bracketServices.js";

export default function Matches() {
  const [filters, updateFilters] = useWorkspaceFilters();
  const load = useCallback(() => tournamentGames.list(), []);
  const { data: competitions, error, loading, refresh } = useRegistrationData(tournamentGames, tournamentGames, load);
  const gameId = filters.game;
  return <><AdminPageHeading title="Match scheduling" description="Manage demo schedules, reviewed results, standings and confirmed Single-Elimination brackets." />
    <div className="admin-toolbar">
      <label>Competition<select aria-label="Workspace competition" value={gameId} disabled={loading || !!error} onChange={event => updateFilters({ game: event.target.value })}>
        <option value="">All competitions</option>
        {gameId && competitions && !competitions.some(game => game.id === gameId) && <option value={gameId}>Unavailable competition</option>}
        {competitions?.map(game => <option key={game.id} value={game.id}>{game.name}</option>)}
      </select></label>
      <p>Schedules, results and brackets use this competition selection.</p>
    </div>
    {error && <p className="admin-form-error" role="alert">{error} <button className="admin-button admin-button-secondary" onClick={refresh}>Retry competitions</button></p>}
    <MatchManagement gameId={gameId} competitionManaged service={matchScheduling} results={matchResults} games={tournamentGames} teams={managedTeams} registrations={registrations} actor={{ role: "admin" }} />
    <ResultManagement gameId={gameId} competitionManaged service={matchResults} schedules={matchScheduling} games={tournamentGames} teams={managedTeams} registrations={registrations} actor={{ role: "admin" }} />
    <BracketManagement gameId={gameId} competitionManaged service={tournamentBrackets} schedules={matchScheduling} results={matchResults} games={tournamentGames} teams={managedTeams} registrations={registrations} actor={{role:"admin"}}/>
  </>;
}
