import { useCallback, useState } from "react";
import Empty from "../../components/Empty.jsx";
import { teams } from "../../features/teams/data.js";
import { matchesFor } from "../../features/season/data.js";
import SeasonRibbon from "../../features/season/SeasonRibbon.jsx";
import MatchCard from "../../features/season/MatchCard.jsx";
import Bracket from "../../features/season/Bracket.jsx";
import Standings from "../../features/season/Standings.jsx";
import PublicLineups from "../../features/lineups/PublicLineups.jsx";
import Registration from "../../features/registrations/Registration.jsx";
import { registrationFor } from "../../features/registrations/registration.js";
import { useRegistrationData } from "../../features/registrations/useRegistrationData.js";
import { registrations } from "../../app/registrationServices.js";
import { tournamentGames } from "../../app/gameServices.js";
import { managedTeams } from "../../app/teamServices.js";
import PublicSchedule from "../../features/matches/PublicSchedule.jsx";
import { matchScheduling, matchResults } from "../../app/matchServices.js";
import PublicStandings from "../../features/matches/PublicStandings.jsx";
import PublicBracket from "../../features/brackets/PublicBracket.jsx";
import {tournamentBrackets} from "../../app/bracketServices.js";

export default function Season({ category, season }) {
  const [tab, setTab] = useState("Matches & results");
  const load = useCallback(() => registrations.publicGame(`${category.id}-${season.id}`), [category.id, season.id]);
  const { loading, data: demoGame, error, refresh } = useRegistrationData(registrations, tournamentGames, load);
  const displaySeason = demoGame ? { ...season, name: demoGame.name, status: demoGame.status } : season;
  const registration = demoGame?.settings || registrationFor(season);
  const open = displaySeason.status === "Registration open";
  const matches = matchesFor(season),
    second = (demoGame?.format || season.format) === "Round robin" ? "Standings" : "Bracket";
  return (
    <div className="container page">
      <div className={`season-hero art-${category.color} ${open ? "has-slots" : ""}`}>
        {open && !error && (
          <div className="slots-badge" aria-label={`${registration.remaining} slots available`}>
            <strong>{registration.remaining}</strong>
            <span>slots available</span>
          </div>
        )}
        <div>
          <div className="season-eyebrow">
            <SeasonRibbon status={displaySeason.status} />
          </div>
          <h1>{displaySeason.name}</h1>
          <p>{demoGame?.date?.trim() || season.date}</p>
        </div>
        <span className="season-hero-year" aria-hidden="true">
          {season.year.slice(2)}
        </span>
      </div>
      {loading ? <p role="status">Checking demo registration availability…</p> : error ? <p className="registration-error" role="alert">{error} <button className="button outline" onClick={refresh}>Retry registrations</button></p> : <Registration
        key={`${category.id}-${season.id}`}
        category={category}
        season={season}
        demoGame={demoGame}
      />}
      {open && <PublicSchedule service={matchScheduling} results={matchResults} games={tournamentGames} teams={managedTeams} registrations={registrations} gameId={`${category.id}-${season.id}`} />}
      {!open && <>
      <div className="season-tabs" role="group" aria-label="Season view">
        {["Matches & results", second, "Lineups"].map((name) => (
          <button
            key={name}
            aria-pressed={tab === name}
            className={tab === name ? "active" : ""}
            onClick={() => setTab(name)}
          >
            {name}
          </button>
        ))}
      </div>
      {tab === "Matches & results" ? (
        <PublicSchedule service={matchScheduling} results={matchResults} games={tournamentGames} teams={managedTeams} registrations={registrations} gameId={`${category.id}-${season.id}`} fallback={<section aria-label="Match results">
          <div className="section-title">
            <div>
              <h2>Matches & results</h2>
            </div>
          </div>
          {matches.length ? (
            <div className="match-list">
              {matches.map((match) => (
                <MatchCard key={match.id} match={match} />
              ))}
            </div>
          ) : (
            <Empty
              title="No matches yet"
              text="Matches will appear here when scheduled."
            />
          )}
        </section>} />
      ) : tab === "Lineups" ? (
        <PublicLineups
          service={managedTeams} games={tournamentGames} registrations={registrations} gameId={`${category.id}-${season.id}`}
          category={category}
          season={season}
          fixtures={teams.filter((team) =>
            matches.some(
              (match) => match.home === team.id || match.away === team.id,
            ),
          )}
        />
      ) : second === "Standings" ? (
        <PublicStandings results={matchResults} schedules={matchScheduling} games={tournamentGames} teams={managedTeams} registrations={registrations} gameId={`${category.id}-${season.id}`} fallback={<Standings matches={matches} />} />
      ) : (
        <PublicBracket service={tournamentBrackets} games={tournamentGames} schedules={matchScheduling} results={matchResults} teams={managedTeams} registrations={registrations} gameId={`${category.id}-${season.id}`} fallback={<Bracket season={season} matches={matches}/>}/>
      )}
      </>}
    </div>
  );
}
