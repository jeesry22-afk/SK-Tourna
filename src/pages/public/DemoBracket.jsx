import PublicBracket from "../../features/brackets/PublicBracket.jsx";
import {tournamentBrackets} from "../../app/bracketServices.js";
import {tournamentGames} from "../../app/gameServices.js";
import {matchScheduling,matchResults} from "../../app/matchServices.js";
import {managedTeams} from "../../app/teamServices.js";
import {registrations} from "../../app/registrationServices.js";

export default function DemoBracket({gameId}){return <div className="container page"><a className="button outline" href="#/registrations">Back to demo competitions</a><PublicBracket service={tournamentBrackets} games={tournamentGames} schedules={matchScheduling} results={matchResults} teams={managedTeams} registrations={registrations} gameId={gameId} standalone/></div>;}
