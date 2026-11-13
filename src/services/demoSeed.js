import { categories } from "../features/tournaments/data.js";
import { seasonsFor, matchesFor } from "../features/season/data.js";
import { teams } from "../features/teams/data.js";
import { news } from "../features/news/data.js";
import { DEMO_COLLECTIONS, DEMO_SCHEMA_VERSION } from "./demoData.js";

// Fixed metadata and scoped fixture IDs make reset reproducible, not a migration.
const seedTimestamp = "2026-11-13T00:00:00.000Z";
const record = fields => ({ ...structuredClone(fields), createdAt: seedTimestamp, updatedAt: seedTimestamp });

export function createDemoSeed() {
  const collections = Object.fromEntries(DEMO_COLLECTIONS.map(name => [name, []]));
  collections.gameTypes = categories.map(record);
  collections.seasons = seasonsFor(categories[0]).map(season => record({
    id: `season-${season.year}`, year: season.year, name: `Season ${season.year}`,
  }));
  for (const category of categories) {
    for (const season of seasonsFor(category)) {
      const gameId = `${category.id}-${season.year}`;
      collections.tournamentGames.push(record({
        ...season, id: gameId, legacyId: season.id, seasonId: `season-${season.year}`,
        gameTypeId: category.id, primaryOrganizerId: null, visibility: "draft",
      }));
      collections.teams.push(...teams.map(team => record({
        ...team, id: `${gameId}:${team.id}`, legacyId: team.id, tournamentGameId: gameId,
      })));
      collections.matches.push(...matchesFor(season).map(match => record({
        ...match, id: `${gameId}:${match.id}`, legacyId: match.id, tournamentGameId: gameId,
        homeTeamId: `${gameId}:${match.home}`, awayTeamId: `${gameId}:${match.away}`,
      })));
    }
  }
  collections.news = news.map(record);
  // No invented submissions, accounts, official rosters or ownership for home clips.
  return { schemaVersion: DEMO_SCHEMA_VERSION, collections };
}
