import { DemoStorageError, isPlainObject } from "../../services/demoData.js";
import { isScheduleInstant } from "./time.js";

const fail = message => { throw new DemoStorageError("INVALID_RESULT", message); };
export function resultFormat(match, game) {
  if (game.gameTypeId === "basketball" && match.series === "Single game") return { bestOf: 1, target: 1, basketball: true };
  const bestOf = { "Best of 1": 1, "Best of 3": 3, "Best of 5": 5 }[match.series];
  if (!["mlbb", "codm", "valorant"].includes(game.gameTypeId) || !bestOf) fail("This competition and match format do not support demo result entry.");
  return { bestOf, target: (bestOf + 1) / 2, basketball: false };
}

export function scoreResult(match, game, games, final = false) {
  const format = resultFormat(match, game), wins = [0, 0];
  if (!Array.isArray(games) || games.length > format.bestOf) fail(`Enter at most ${format.bestOf} games for this format.`);
  for (const pair of games) {
    if (!Array.isArray(pair) || pair.length !== 2 || pair.some(value => value !== null && (!Number.isInteger(value) || value < 0 || value > (format.basketball ? 999 : 1)))) fail(format.basketball ? "Use whole basketball point scores from 0 to 999." : "Each esports game records a winner: 1:0 or 0:1. Blank scores may be saved as drafts.");
    if (wins.some(value => value === format.target)) fail("The series already has a winner. Remove games after the deciding game.");
    if (pair.includes(null)) { if (final) fail("Complete both scores for every played game before finalizing."); continue; }
    if (pair[0] === pair[1]) { if (final || !format.basketball) fail("A final game needs a winner; tied scores cannot be finalized."); continue; }
    wins[pair[0] > pair[1] ? 0 : 1]++;
  }
  const winner = wins[0] === format.target ? 0 : wins[1] === format.target ? 1 : null;
  if (final && winner === null) fail("The result is incomplete: record enough played games for a series winner.");
  return { homeScore: format.basketball ? games[0]?.[0] ?? null : wins[0], awayScore: format.basketball ? games[0]?.[1] ?? null : wins[1], winnerTeamId: winner === null ? null : winner === 0 ? match.homeTeamId : match.awayTeamId };
}

export const resultIdentity = (match, game) => ({ matchId: match.id, tournamentGameId: match.tournamentGameId, homeTeamId: match.homeTeamId, awayTeamId: match.awayTeamId, series: match.series, gameTypeId: game.gameTypeId });
const actorValid = actor => isPlainObject(actor) && (actor.role === "admin" && Object.keys(actor).length === 1 || actor.role === "organizer" && typeof actor.id === "string" && actor.id.length > 0 && Object.keys(actor).length === 2);
const reasonValid = (reason, correction) => typeof reason === "string" && reason.length <= 500 && (!correction || reason.trim().length > 0);
const keysOnly = (value, keys) => isPlainObject(value) && Object.keys(value).every(key => keys.includes(key));

export function readResult(match, game) {
  if (!Object.hasOwn(match, "result")) return { draft: null, history: [] };
  const result = match.result;
  if (!keysOnly(result, ["draft", "history"]) || !Array.isArray(result.history) || !(result.draft === null || isPlainObject(result.draft))) fail("Saved result data is invalid; it was preserved.");
  const identity = resultIdentity(match, game);
  for (const [i, entry] of result.history.entries()) {
    if (!keysOnly(entry, [...Object.keys(identity), "version", "games", "homeScore", "awayScore", "winnerTeamId", "finalizedAt", "reviewedBy", "correctionReason"]) ||
        Object.entries(identity).some(([key, value]) => entry[key] !== value) || entry.version !== i + 1 || !isScheduleInstant(entry.finalizedAt) || !actorValid(entry.reviewedBy) || !reasonValid(entry.correctionReason, i > 0)) fail("Saved result history is invalid or belongs to a different match; it was preserved.");
    const scores = scoreResult(match, game, entry.games, true);
    if (Object.entries(scores).some(([key, value]) => entry[key] !== value)) fail("Saved scores and winner disagree. No result was replaced.");
  }
  if (result.draft) {
    if (!keysOnly(result.draft, ["games", "savedAt", "savedBy", "correctionReason"]) || !isScheduleInstant(result.draft.savedAt) || !actorValid(result.draft.savedBy) || !reasonValid(result.draft.correctionReason, result.history.length > 0)) fail("Saved draft result is invalid; it was preserved.");
    scoreResult(match, game, result.draft.games);
  }
  return result;
}
