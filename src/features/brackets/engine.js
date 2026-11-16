import { DemoStorageError, isPlainObject } from "../../services/demoData.js";
import { teamView } from "../teams/teams.js";
import { readResult } from "../matches/resultRules.js";
import { isScheduleInstant } from "../matches/time.js";
export const bracketError = (code, message) => {
  throw new DemoStorageError(code, message);
};
const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const nameKey = (value) => value.trim().normalize("NFC").replace(/\s+/g, " ").toLowerCase();
export const bracketRevision = (data, game) => JSON.stringify([
  game,
  data.collections.teams.filter((row) => row.tournamentGameId === game.id),
  data.collections.registrations.filter((row) => row.tournamentGameId === game.id),
  data.collections.matches.filter((row) => row.tournamentGameId === game.id)
]);
export function eligibleBracketTeams(data, game) {
  return data.collections.teams.filter((row) => row.tournamentGameId === game.id && row.registrationId).map((row) => teamView(data, row)).filter((row) => row.effectiveStatus === "Confirmed");
}
export function orderedSeeds(data, game, input) {
  if (!isPlainObject(input) || !["manual", "name"].includes(input.method) || !Array.isArray(input.seedIds) || input.seedIds.length < 2 || input.seedIds.length > 1024 || new Set(input.seedIds).size !== input.seedIds.length) bracketError("INVALID_SEEDS", "Choose 2–1024 distinct confirmed teams and Manual or Name seeding.");
  const eligible = eligibleBracketTeams(data, game);
  if (input.seedIds.some((id) => !eligible.some((row) => row.id === id))) bracketError("INVALID_SEEDS", "Each selected team must currently have an eligible confirmed lineup in this competition.");
  return input.method === "manual" ? [...input.seedIds] : [...input.seedIds].sort((a, b) => compare(nameKey(eligible.find((row) => row.id === a).name), nameKey(eligible.find((row) => row.id === b).name)) || compare(a, b));
}
export function readBracketLink(match) {
  if (!Object.hasOwn(match, "bracketLink")) return null;
  const link = match.bracketLink;
  if (!isPlainObject(link) || Object.keys(link).some((key) => ![
    "bracketId",
    "nodeId",
    "detachedAt",
    "detachReason"
  ].includes(key)) || typeof link.bracketId !== "string" || !link.bracketId || !/^r[1-9]\d*m[1-9]\d*$/.test(link.nodeId) || !(link.detachedAt === null || isScheduleInstant(link.detachedAt)) || typeof link.detachReason !== "string" || link.detachReason.length > 500 || link.detachedAt && !link.detachReason.trim()) bracketError("INVALID_BRACKET", "Saved match-to-bracket linkage is invalid. It was preserved.");
  return link;
}
export const archivedBracketMatch = (match) => Boolean(readBracketLink(match)?.detachedAt);
export function publicBracketMatch(data, match) {
  const link = readBracketLink(match);
  if (!link) return true;
  const game = data.collections.tournamentGames.find((game) => game.id === match.tournamentGameId);
  return !link.detachedAt && game?.format === "Single elimination" && game.bracket?.id === link.bracketId && game.bracket.visibility === "published";
}
export const sameBracketPair = (match, home, away) => match.homeTeamId === home && match.awayTeamId === away || match.homeTeamId === away && match.awayTeamId === home;
function definition(value) {
  if (!isPlainObject(value) || Object.keys(value).some((key) => ![
    "id",
    "method",
    "seedIds",
    "visibility",
    "createdAt"
  ].includes(key)) || typeof value.id !== "string" || !value.id || value.id.length > 128 || !["manual", "name"].includes(value.method) || !["draft", "published"].includes(value.visibility) || !isScheduleInstant(value.createdAt) || !Array.isArray(value.seedIds) || value.seedIds.length < 2 || value.seedIds.length > 1024 || value.seedIds.some((id) => typeof id !== "string" || !id) || new Set(value.seedIds).size !== value.seedIds.length) bracketError("INVALID_BRACKET", "Saved bracket definition is invalid. No seed order or match was replaced.");
  return value;
}
export function projectBracket(data, game, provided = game.bracket) {
  if (!provided) return null;
  const bracket = definition(provided), eligible = eligibleBracketTeams(data, game), roster = data.collections.teams.filter((row) => row.tournamentGameId === game.id && row.registrationId);
  const size = 2 ** Math.ceil(Math.log2(bracket.seedIds.length)), count = Math.log2(size);
  let positions = [1, 2];
  for (let width = 4; width <= size; width *= 2) positions = positions.flatMap((seed) => [seed, width + 1 - seed]);
  const linked = data.collections.matches.filter((row) => row.tournamentGameId === game.id && readBracketLink(row)?.bracketId === bracket.id && !archivedBracketMatch(row));
  const rounds = [], conflicts = [];
  let previous = [];
  const available = (id) => eligible.some((row) => row.id === id);
  const slot = (id, possible) => ({
    id,
    possible
  });
  for (let round = 1; round <= count; round++) {
    const nodes = [];
    for (let index = 0; index < size / 2 ** round; index++) {
      const home = round === 1 ? slot(bracket.seedIds[positions[index * 2] - 1] || null, positions[index * 2] <= bracket.seedIds.length) : slot(previous[index * 2].winnerTeamId, true);
      const away = round === 1 ? slot(bracket.seedIds[positions[index * 2 + 1] - 1] || null, positions[index * 2 + 1] <= bracket.seedIds.length) : slot(previous[index * 2 + 1].winnerTeamId, true);
      const id = `r${round}m${index + 1}`, matches = linked.filter((row) => row.bracketLink.nodeId === id), match = matches[0];
      const node = {
        id,
        round,
        index: index + 1,
        homeTeamId: home.id,
        awayTeamId: away.id,
        homeName: home.id ? roster.find((row) => row.id === home.id)?.name || "Unavailable team" : home.possible ? `Winner of r${round - 1}m${index * 2 + 1}` : "Bye",
        awayName: away.id ? roster.find((row) => row.id === away.id)?.name || "Unavailable team" : away.possible ? `Winner of r${round - 1}m${index * 2 + 2}` : "Bye",
        state: "Waiting",
        matchId: match?.id || null,
        winnerTeamId: null,
        homeScore: null,
        awayScore: null,
        issue: ""
      };
      if (matches.length > 1) node.issue = "More than one active match is linked to this node.";
      else if (match && (!home.id || !away.id || !sameBracketPair(match, home.id, away.id))) node.issue = "Linked schedule/results no longer match the resolved participants. Review and detach the old match explicitly.";
      if (node.issue) {
        node.state = "Conflict";
        conflicts.push({
          nodeId: id,
          matchId: match.id,
          round,
          reason: node.issue
        });
      } else if (home.id && !available(home.id) || away.id && !available(away.id)) {
        node.state = "Needs review";
        node.issue = "A seeded team no longer has an eligible confirmed lineup.";
      } else if (!home.possible || !away.possible) {
        node.state = "Bye";
        node.winnerTeamId = home.id || away.id;
      } else if (home.id && away.id) {
        node.state = "Ready";
        if (match) {
          if (!["Scheduled", "Cancelled"].includes(match.scheduleStatus) || !isScheduleInstant(match.startsAt) || !isScheduleInstant(match.endsAt)) bracketError("INVALID_BRACKET", "A linked schedule is invalid; it was preserved.");
          node.state = match.scheduleStatus;
          const result = readResult(match, game).history.at(-1);
          if (result && match.scheduleStatus === "Scheduled") {
            node.state = "Completed";
            node.winnerTeamId = result.winnerTeamId;
            node.homeScore = match.homeTeamId === home.id ? result.homeScore : result.awayScore;
            node.awayScore = match.homeTeamId === home.id ? result.awayScore : result.homeScore;
          }
        }
      }
      nodes.push(node);
    }
    rounds.push({
      number: round,
      label: round === count ? "Final" : round === count - 1 ? "Semifinals" : round === count - 2 ? "Quarterfinals" : `Round ${round}`,
      nodes
    });
    previous = nodes;
  }
  if (linked.some((row) => !rounds.some((round) => round.nodes.some((node) => node.id === row.bracketLink.nodeId)))) bracketError("INVALID_BRACKET", "A saved match refers to an unknown bracket round/node. It was preserved.");
  const winner = previous[0].winnerTeamId;
  return {
    ...bracket,
    size,
    rounds,
    conflicts,
    champion: winner && !conflicts.length ? {
      id: winner,
      name: roster.find((row) => row.id === winner)?.name || "Unavailable team"
    } : null
  };
}
export function assertBracketMatch(data, match, { creating = false, expectedRevision } = {}) {
  const link = readBracketLink(match);
  if (!link) return;
  if (link.detachedAt) bracketError("BRACKET_ARCHIVED", "This detached bracket match is archived. Its schedule/results remain read-only.");
  const game = data.collections.tournamentGames.find((row) => row.id === match.tournamentGameId);
  if (!game?.bracket || game.bracket.id !== link.bracketId || game.format !== "Single elimination") bracketError("BRACKET_CHANGED", "The active Single Elimination bracket changed. Reload before continuing.");
  if (creating && expectedRevision !== bracketRevision(data, game)) bracketError("BRACKET_CHANGED", "Bracket participants or matches changed. Reload before scheduling.");
  const view = projectBracket(data, game), node = view.rounds.flatMap((round) => round.nodes).find((row) => row.id === link.nodeId);
  if (!node || !node.homeTeamId || !node.awayTeamId) bracketError("UNRESOLVED_PARTICIPANTS", "Both bracket participants must be resolved before scheduling or entering results. Byes never receive schedules or scores.");
  if (node.state === "Conflict") bracketError("BRACKET_CONFLICT", "This bracket node has a downstream participant conflict. Review/detach the preserved match first.");
  if (creating && node.matchId) bracketError("BRACKET_MATCH_EXISTS", "This bracket node already has a linked match. Open its existing schedule/results instead.");
  if (!sameBracketPair(match, node.homeTeamId, node.awayTeamId)) bracketError("BRACKET_CONFLICT", "Match participants must equal the resolved bracket pairing.");
  if (!eligibleBracketTeams(data, game).some((row) => row.id === node.homeTeamId) || !eligibleBracketTeams(data, game).some((row) => row.id === node.awayTeamId)) bracketError("INVALID_PARTICIPANTS", "Both bracket teams must remain eligible and confirmed.");
}
export function reviewBracketResult(data, match, result, token) {
  if (!readBracketLink(match)) return;
  const changed = structuredClone(data), index = changed.collections.matches.findIndex((row) => row.id === match.id);
  changed.collections.matches[index] = {
    ...match,
    result
  };
  const game = changed.collections.tournamentGames.find((row) => row.id === match.tournamentGameId), view = projectBracket(changed, game);
  if (view.conflicts.length) {
    // Bind review to saved data, not the prospective finalization timestamp.
    const stableToken = JSON.stringify([bracketRevision(data, data.collections.tournamentGames.find((row) => row.id === match.tournamentGameId)), view.conflicts]);
    if (token !== stableToken) {
      const error = new DemoStorageError("BRACKET_CONFLICT_REVIEW_REQUIRED", `Finalizing changes downstream participants: ${view.conflicts.map((row) => `Round ${row.round}, ${row.nodeId}, match ${row.matchId}`).join("; ")}. Existing schedules/results will be preserved and flagged for conflict review, not overwritten.`);
      error.reviewToken = stableToken;
      error.conflicts = view.conflicts;
      throw error;
    }
  }
}
