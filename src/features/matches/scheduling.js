import { DemoStorageError, isPlainObject, validateJson } from "../../services/demoData.js";
import { teamScope, teamView } from "../teams/teams.js";
import { organizerRecords } from "../organizers/accounts.js";
import { rosterRules } from "../lineups/roster.js";
import { isScheduleDate, isScheduleInstant, scheduleDate, SCHEDULE_TIME_ZONE } from "./time.js";
import { readResult } from "./resultRules.js";
import { archivedBracketMatch, assertBracketMatch, projectBracket, publicBracketMatch, readBracketLink, sameBracketPair } from "../brackets/engine.js";

const fail = (code, message) => { throw new DemoStorageError(code, message); };
const editFields = ["homeTeamId", "awayTeamId", "startsAt", "endsAt", "venue", "series"];
const fields = (input, creating = false) => {
  if (!isPlainObject(input) || Object.keys(input).some(key => ![...editFields, ...(creating ? ["tournamentGameId"] : [])].includes(key))) fail("INVALID_MATCH", "Provide supported scheduling fields only. Game identity, scores and statuses cannot be replaced.");
  validateJson(input); return structuredClone(input);
};
function formats(game) { rosterRules(game); return game.gameTypeId === "basketball" ? ["Single game"] : ["Best of 3", "Best of 5", "Best of 1"]; }
function managed(data) {
  const rows = data.collections.matches.filter(row => Object.hasOwn(row, "scheduleStatus"));
  for (const row of rows) {
    if (!data.collections.tournamentGames.some(game => game.id === row.tournamentGameId) || !["Scheduled", "Cancelled"].includes(row.scheduleStatus) ||
        row.timeZone !== SCHEDULE_TIME_ZONE || !isScheduleInstant(row.startsAt) || !isScheduleInstant(row.endsAt) || row.endsAt <= row.startsAt ||
        typeof row.homeTeamId !== "string" || !row.homeTeamId || typeof row.awayTeamId !== "string" || !row.awayTeamId || row.homeTeamId === row.awayTeamId ||
        typeof row.venue !== "string" || !row.venue.trim() || row.venue.length > 160 || !["Single game", "Best of 1", "Best of 3", "Best of 5"].includes(row.series) ||
        (row.scheduleStatus === "Scheduled" ? row.cancelledAt !== null : !isScheduleInstant(row.cancelledAt))) fail("INVALID_MATCH", "Saved schedule data is invalid. No fixture or schedule was replaced.");
    if (Object.hasOwn(row, "result")) readResult(row, data.collections.tournamentGames.find(game => game.id === row.tournamentGameId));
    readBracketLink(row);
  }
  return rows;
}
function participants(data, gameId, homeId, awayId) {
  const rows = [homeId, awayId].map(id => data.collections.teams.find(team => team.id === id && team.tournamentGameId === gameId && team.registrationId));
  return { rows, eligible: homeId !== awayId && rows.every(team => team && teamView(data, team).effectiveStatus === "Confirmed") };
}
function view(data, row) {
  const game = data.collections.tournamentGames.find(game => game.id === row.tournamentGameId), { rows, eligible } = participants(data, game.id, row.homeTeamId, row.awayTeamId);
  const link = readBracketLink(row), archived = archivedBracketMatch(row);
  const node = link && !archived ? projectBracket(data,game)?.rounds.flatMap(round=>round.nodes).find(node=>node.id===link.nodeId) : null;
  const bracketBlocked = Boolean(link && !archived && (game.bracket?.id!==link.bracketId || !node || ["Conflict","Needs review"].includes(node.state)));
  return { ...row, revision: JSON.stringify(row), gameName: game.name,
    seasonName: data.collections.seasons.find(season => season.id === game.seasonId)?.name || "Unknown season",
    homeName: rows[0]?.name || "Unavailable team", awayName: rows[1]?.name || "Unavailable team", participantsEligible: eligible,
    bracketBlocked, archived,
    eligibilityIssue: bracketBlocked ? node?.issue || "Bracket linkage needs review." : eligible ? "" : "Both participants must still have valid confirmed lineups in this competition. Correct the participants or cancel this schedule.",
    effectiveStatus: archived ? "Archived bracket match" : row.scheduleStatus === "Scheduled" && (!eligible || bracketBlocked) ? "Needs review" : row.scheduleStatus };
}
function expected(row, options) {
  if (!options?.expected || options.expected.revision !== JSON.stringify(row)) fail("MATCH_CHANGED", "This schedule changed since it was opened. Reload it before saving.");
}
function find(data, actor, id) {
  const row = managed(data).find(row => row.id === id);
  if (!row) fail("ACCESS_DENIED", "This managed match schedule is unavailable.");
  teamScope(data, actor, row.tournamentGameId); return row;
}
function checked(data, input, current, timestamp) {
  const value = { ...current, ...input }, game = data.collections.tournamentGames.find(game => game.id === value.tournamentGameId);
  if (!game) fail("INVALID_MATCH", "Choose an existing competition.");
  const supported = formats(game);
  if(current?.bracketLink)assertBracketMatch(data,current);
  if (current && Object.hasOwn(current, "result")) {
    readResult(current, game);
    if (["homeTeamId", "awayTeamId", "series"].some(key => value[key] !== current[key])) fail("RESULT_IDENTITY_LOCKED", "Result work exists. Preserve the original participants and format; create another match for a different pairing.");
  }
  if (typeof value.homeTeamId !== "string" || typeof value.awayTeamId !== "string" || value.homeTeamId === value.awayTeamId ||
      !participants(data, game.id, value.homeTeamId, value.awayTeamId).eligible) fail("INVALID_PARTICIPANTS", "Choose two distinct eligible confirmed teams from this competition.");
  if(current?.bracketLink)assertBracketMatch(data,value);
  const changesParticipantsOrTime = !current || ["homeTeamId", "awayTeamId", "startsAt", "endsAt"].some(key => current[key] !== value[key]);
  if (!isScheduleInstant(value.startsAt) || !isScheduleInstant(value.endsAt) || value.endsAt <= value.startsAt || changesParticipantsOrTime && value.startsAt <= timestamp ||
      typeof value.venue !== "string" || !value.venue.trim() || value.venue.length > 160 || !supported.includes(value.series)) fail("INVALID_MATCH", "Enter a future start, an end after start, a venue/lobby up to 160 characters and a supported match format.");
  if (managed(data).some(row => row.id !== current?.id && row.scheduleStatus === "Scheduled" && !archivedBracketMatch(row) &&
      [row.homeTeamId, row.awayTeamId].some(id => id === value.homeTeamId || id === value.awayTeamId) && value.startsAt < row.endsAt && value.endsAt > row.startsAt)) fail("SCHEDULE_CONFLICT", "A selected team already has an overlapping schedule. Adjacent intervals are allowed; cancelled matches do not reserve time.");
  return { tournamentGameId: game.id, homeTeamId: value.homeTeamId, awayTeamId: value.awayTeamId, startsAt: value.startsAt, endsAt: value.endsAt, venue: value.venue.trim(), series: value.series };
}

export function createMatchScheduling(store, { now = () => new Date().toISOString() } = {}) {
  const listeners = new Set();
  const notify = () => { for (const listener of listeners) { try { listener(); } catch { /* Saved changes cannot be undone by a UI listener. */ } } };
  return {
    async list(actor, { gameId = "", date = "", status = "", upcoming = false } = {}) {
      if (date && !isScheduleDate(date) || status && !["Scheduled", "Cancelled", "Needs review"].includes(status) || typeof upcoming !== "boolean") fail("INVALID_FILTER", "Choose a valid Philippine calendar date and schedule status.");
      const data = await store.initialize(), available = teamScope(data, actor, gameId), selected = available.filter(game => !gameId || game.id === gameId);
      const games = available.map(game => ({ id: game.id, name: game.name, gameTypeId: game.gameTypeId, formats: formats(game) }));
      const teams = data.collections.teams.filter(team => team.registrationId && available.some(game => game.id === team.tournamentGameId))
        .map(team => teamView(data, team)).filter(team => team.effectiveStatus === "Confirmed").map(team => ({ id: team.id, name: team.name, tournamentGameId: team.tournamentGameId }));
      const rows = managed(data).filter(row => selected.some(game => game.id === row.tournamentGameId)).map(row => view(data, row));
      return { games, teams, matches: rows.filter(row => (!date || scheduleDate(row.startsAt) === date) && (!status || row.effectiveStatus === status) &&
        (!upcoming || row.scheduleStatus === "Scheduled" && row.startsAt >= now())).sort((a, b) => a.startsAt.localeCompare(b.startsAt) || a.id.localeCompare(b.id)) };
    },
    async create(actor, input, options = {}) {
      const caller = structuredClone(actor), captured = fields(input, true), approval = structuredClone(options); let snapshot;
      const row = await store.create("matches", data => {
        teamScope(data, caller, captured.tournamentGameId); snapshot = data;
        if(approval.bracketLink){
          assertBracketMatch(data,{...captured,bracketLink:approval.bracketLink},{creating:true,expectedRevision:approval.expectedBracketRevision});
          if(data.collections.matches.some(row=>row.tournamentGameId===captured.tournamentGameId&&row.scheduleStatus==="Scheduled"&&!readBracketLink(row)&&sameBracketPair(row,captured.homeTeamId,captured.awayTeamId)))fail("EXISTING_MATCH","An existing unlinked schedule already has this pairing. Review and link it instead of creating a duplicate.");
        }
        return { ...checked(data, captured, null, now()), timeZone: SCHEDULE_TIME_ZONE, scheduleStatus: "Scheduled", cancelledAt: null, ...(approval.bracketLink?{bracketLink:approval.bracketLink}:{}) };
      });
      notify(); return view(snapshot, row);
    },
    async update(actor, id, patch, options = {}) {
      const caller = structuredClone(actor), captured = fields(patch), approval = structuredClone(options); let snapshot;
      const row = await store.update("matches", id, data => {
        const current = find(data, caller, id); expected(current, approval);
        if (current.scheduleStatus !== "Scheduled") fail("INVALID_TRANSITION", "Cancelled schedules cannot be edited or reopened. Create a new match if needed.");
        snapshot = data; return checked(data, captured, current, now());
      });
      notify(); return view(snapshot, row);
    },
    async cancel(actor, id, options = {}) {
      if (options.confirmed !== true) fail("CONFIRMATION_REQUIRED", "Confirm cancellation of this local demo match schedule.");
      const caller = structuredClone(actor), approval = structuredClone(options); let snapshot;
      const row = await store.update("matches", id, data => {
        const current = find(data, caller, id); expected(current, approval);
        if (current.scheduleStatus !== "Scheduled") fail("INVALID_TRANSITION", "This schedule has already been cancelled.");
        if(archivedBracketMatch(current))fail("BRACKET_ARCHIVED","Detached bracket matches are archived and remain read-only.");
        if (readResult(current, data.collections.tournamentGames.find(game => game.id === current.tournamentGameId)).history.length) fail("RESULT_FINALIZED", "A finalized result exists. Review results separately; this match cannot be cancelled through schedule editing.");
        view(data, current); snapshot = data; return { scheduleStatus: "Cancelled", cancelledAt: now() };
      });
      notify(); return view(snapshot, row);
    },
    async publicSchedule(gameId) {
      const data = await store.initialize(), game = data.collections.tournamentGames.find(game => game.id === gameId);
      if (!game || game.visibility !== "published" || !organizerRecords(data.collections.users).some(row => row.id === game.primaryOrganizerId && row.active)) return { game: null, hasDemoSchedule: false, matches: [] };
      formats(game);
      const rows = managed(data).filter(row => row.tournamentGameId === gameId);
      return { game: { id: game.id, name: game.name }, hasDemoSchedule: rows.length > 0,
        matches: rows.map(row => view(data, row)).filter(row => row.participantsEligible&&!row.archived&&!row.bracketBlocked&&publicBracketMatch(data,row)).sort((a, b) => a.startsAt.localeCompare(b.startsAt))
          .map(({ id, homeName, awayName, startsAt, endsAt, timeZone, venue, series, scheduleStatus }) => ({ id, homeName, awayName, startsAt, endsAt, timeZone, venue, series, scheduleStatus })) };
    },
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    invalidate() { notify(); },
  };
}

export { managed as matchRecords, view as matchView };
