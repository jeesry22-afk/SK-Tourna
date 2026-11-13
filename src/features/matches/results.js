import { DemoStorageError, isPlainObject, validateJson } from "../../services/demoData.js";
import { teamScope, teamView } from "../teams/teams.js";
import { organizerRecords } from "../organizers/accounts.js";
import { matchRecords, matchView } from "./scheduling.js";
import { readResult, resultFormat, resultIdentity, scoreResult } from "./resultRules.js";
import { deriveStandings } from "./standings.js";
import { assertBracketMatch, publicBracketMatch, reviewBracketResult } from "../brackets/engine.js";

const fail = (code, message) => { throw new DemoStorageError(code, message); };
function project(data, row) {
  const game = data.collections.tournamentGames.find(game => game.id === row.tournamentGameId), result = readResult(row, game);
  return { ...matchView(data, row), gameTypeId: game.gameTypeId, scoring: resultFormat(row, game), result, finalResult: result.history.at(-1) || null,
    resultStatus: result.draft ? result.history.length ? "Correction draft" : "Draft" : result.history.length ? "Finalized" : "Not recorded" };
}
function selected(data, actor, gameId = "") {
  const games = teamScope(data, actor, gameId).filter(game => !gameId || game.id === gameId);
  return { games, matches: matchRecords(data).filter(row => games.some(game => game.id === row.tournamentGameId)).map(row => project(data, row)) };
}
function standings(data, game, matches) {
  const teams = data.collections.teams.filter(team => team.registrationId && team.tournamentGameId === game.id).map(team => teamView(data, team)).filter(team => team.effectiveStatus === "Confirmed");
  return deriveStandings(game, teams, matches);
}

export function createMatchResults(store, { now = () => new Date().toISOString() } = {}) {
  const listeners = new Set();
  const notify = () => { for (const listener of listeners) { try { listener(); } catch { /* Saved changes survive UI listener failures. */ } } };
  async function write(actor, id, options, operation) {
    const caller = structuredClone(actor), approval = structuredClone(options || {}); let snapshot;
    const saved = await store.update("matches", id, data => {
      const row = matchRecords(data).find(row => row.id === id);
      if (!row) fail("ACCESS_DENIED", "Only an existing managed match can receive results.");
      teamScope(data, caller, row.tournamentGameId);
      assertBracketMatch(data,row);
      const current = project(data, row);
      if (!approval.expected || approval.expected.revision !== current.revision) fail("RESULT_CHANGED", "The match or result changed since opening. Reload the saved result before editing.");
      if (row.scheduleStatus !== "Scheduled") fail("INVALID_TRANSITION", "Cancelled matches retain their history and cannot receive result changes.");
      if (!current.participantsEligible) fail("INVALID_PARTICIPANTS", "Both original match teams must have eligible confirmed lineups. The schedule still needs review.");
      snapshot = data;
      const result = operation(current, data.collections.tournamentGames.find(game => game.id === row.tournamentGameId), caller, approval);
      if(result.history.length>current.result.history.length)reviewBracketResult(data,row,result,approval.reviewedBracketConflicts);
      readResult({ ...row, result }, data.collections.tournamentGames.find(game => game.id === row.tournamentGameId));
      return { result };
    });
    notify(); return project(snapshot, saved);
  }
  return {
    async list(actor, { gameId = "", status = "" } = {}) {
      if (status && !["Not recorded", "Draft", "Finalized", "Correction draft"].includes(status)) fail("INVALID_FILTER", "Choose a supported result status.");
      const data = await store.initialize(), chosen = selected(data, actor, gameId);
      return { games: teamScope(data, actor).map(({ id, name }) => ({ id, name })), matches: chosen.matches.filter(row => !status || row.resultStatus === status).sort((a,b) => a.startsAt.localeCompare(b.startsAt) || a.id.localeCompare(b.id)) };
    },
    async saveDraft(actor, id, input, options = {}) {
      if (!isPlainObject(input) || Object.keys(input).some(key => !["games", "correctionReason"].includes(key))) fail("INVALID_RESULT", "Provide game scores and an optional correction reason only. Match identity and winner are derived.");
      validateJson(input); const captured = structuredClone(input);
      return write(actor, id, options, (row, game, caller, approval) => {
        scoreResult(row, game, captured.games);
        const correctionReason = captured.correctionReason ?? "";
        if (typeof correctionReason !== "string" || correctionReason.length > 500 || row.finalResult && !correctionReason.trim()) fail("INVALID_RESULT", "A finalized result correction requires a reason up to 500 characters.");
        if (row.finalResult && approval.confirmedCorrection !== true) fail("CONFIRMATION_REQUIRED", "Explicitly review and confirm editing a finalized result. The current final remains public until replaced.");
        return { history: row.result.history, draft: { games: captured.games, correctionReason: correctionReason.trim(), savedAt: now(), savedBy: caller.role === "admin" ? { role: "admin" } : { role: "organizer", id: caller.id } } };
      });
    },
    async finalize(actor, id, options = {}) {
      if (options?.confirmed !== true) fail("CONFIRMATION_REQUIRED", "Review the saved scores and explicitly confirm finalization.");
      return write(actor, id, options, (row, game, caller) => {
        if (!row.result.draft) fail("INVALID_TRANSITION", "Save a result draft before finalizing. Existing history was preserved.");
        const draft = row.result.draft, scores = scoreResult(row, game, draft.games, true);
        return { draft: null, history: [...row.result.history, { ...resultIdentity(row, game), version: row.result.history.length + 1, games: draft.games, ...scores, correctionReason: draft.correctionReason, finalizedAt: now(), reviewedBy: caller.role === "admin" ? { role: "admin" } : { role: "organizer", id: caller.id } }] };
      });
    },
    async standings(actor, gameId) {
      const data = await store.initialize(), chosen = selected(data, actor, gameId), game = chosen.games.find(game => game.id === gameId);
      if (!game) fail("ACCESS_DENIED", "Choose an available assigned competition for standings.");
      return standings(data, game, chosen.matches);
    },
    async publicCompetition(gameId) {
      const data = await store.initialize(), game = data.collections.tournamentGames.find(game => game.id === gameId);
      if (!game || game.visibility !== "published" || !organizerRecords(data.collections.users).some(row => row.id === game.primaryOrganizerId && row.active)) return { game: null, hasDemoSchedule: false, matches: [], standings: null };
      const all = matchRecords(data).filter(row => row.tournamentGameId === gameId).map(row => project(data, row));
      return { game: { id: game.id, name: game.name, format: game.format }, hasDemoSchedule: all.length > 0, standings: standings(data, game, all),
        matches: all.filter(row => row.participantsEligible&&!row.archived&&!row.bracketBlocked&&publicBracketMatch(data,row)).sort((a,b) => a.startsAt.localeCompare(b.startsAt)).map(row => ({ id: row.id, homeName: row.homeName, awayName: row.awayName, startsAt: row.startsAt, endsAt: row.endsAt, venue: row.venue, series: row.series, scheduleStatus: row.scheduleStatus,
          result: row.scheduleStatus === "Scheduled" && row.finalResult ? { homeScore: row.finalResult.homeScore, awayScore: row.finalResult.awayScore, winner: row.finalResult.winnerTeamId === row.homeTeamId ? row.homeName : row.awayName, games: row.finalResult.games } : null })) };
    },
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
  };
}
