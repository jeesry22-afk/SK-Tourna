import { DemoStorageError, isPlainObject, validateJson } from "../../services/demoData.js";
import { organizerRecords } from "../organizers/accounts.js";
import { activeRegistrationRosters, assertPlayerRows, identity, playerIdentity, registrationSnapshot as snapshot, rosterRules } from "../lineups/roster.js";
import { registrationRecords } from "../registrations/registrations.js";

const fail = (code, message) => { throw new DemoStorageError(code, message); };
const revision = team => JSON.stringify([team.id, team.name, team.email, team.representativeName, team.players, team.captainId, team.lineupStatus, team.sourceSnapshot, team.reviewedDuplicateKeys]);
const sourceRevision = source => source ? JSON.stringify([source.tournamentGameId, source.status, snapshot(source)]) : "missing";
const managed = data => data.collections.teams.filter(team => Object.hasOwn(team, "registrationId"));

function scope(data, actor, gameId) {
  if (!isPlainObject(actor) || !["admin", "organizer"].includes(actor.role) || actor.role === "organizer" &&
      !organizerRecords(data.collections.users).some(row => row.id === actor.id && row.active)) fail("ACCESS_DENIED", "A demo Admin or active assigned organizer is required.");
  const games = data.collections.tournamentGames.filter(game => actor.role === "admin" || game.primaryOrganizerId === actor.id);
  if (gameId && !games.some(game => game.id === gameId)) fail("ACCESS_DENIED", "This competition is not assigned to your account or is unavailable.");
  return games;
}
function linked(data, team, requireApproved = false) {
  const game = data.collections.tournamentGames.find(game => game.id === team.tournamentGameId);
  const registration = data.collections.registrations.find(row => row.id === team.registrationId);
  const valid = game && registration && registration.tournamentGameId === game.id;
  if (requireApproved && (!valid || registration.status !== "Approved")) fail("SOURCE_NOT_APPROVED", "The source registration must still exist, belong to this competition and be Approved. The team was preserved.");
  return { game, registration, valid, changed: valid && JSON.stringify(snapshot(registration)) !== JSON.stringify(team.sourceSnapshot) };
}
function sourceFields(data, registration, old = null) {
  registrationRecords(data);
  if (!registration || registration.status !== "Approved") fail("SOURCE_NOT_APPROVED", "Only an approved registration can create a team.");
  const game = data.collections.tournamentGames.find(game => game.id === registration.tournamentGameId);
  if (!game) fail("SOURCE_NOT_APPROVED", "The source competition is unavailable.");
  rosterRules(game);
  if (!Array.isArray(registration.players)) fail("INVALID_LINEUP", "The source registration has no valid roster.");
  const used = new Set();
  const players = registration.players.map(player => {
    const previous = old?.players.find(row => !used.has(row.id) && playerIdentity(row, game.gameTypeId) && playerIdentity(row, game.gameTypeId) === playerIdentity(player, game.gameTypeId));
    const id = previous?.id || globalThis.crypto.randomUUID(); used.add(id); return { ...player, id };
  });
  return { name: registration.teamName, email: registration.email, representativeName: "", players, captainId: null,
    lineupStatus: "Draft", reviewedDuplicateKeys: [], sourceSnapshot: structuredClone(snapshot(registration)) };
}
function editableFields(data, team, patch, options = {}) {
  const value = { ...team, ...patch }, { game } = linked(data, team, true), rules = rosterRules(game);
  if (typeof value.name !== "string" || !value.name.trim() || value.name.length > 80 || typeof value.email !== "string" || value.email.length > 254 ||
      !/^[^\s@]+@gmail\.com$/i.test(value.email.trim()) || typeof value.representativeName !== "string" || value.representativeName.length > 80 || !Array.isArray(value.players) || value.players.length > 30 || value.players.length > rules.maxPlayers && !options.importing) {
    fail("INVALID_TEAM", "Enter a team name, representative Gmail and a roster within the configured maximum.");
  }
  const players = value.players.map(player => {
    if (!isPlainObject(player) || Object.keys(player).some(key => !["id", "name", "gameId", "zone", "birthDate", "jersey"].includes(key)) ||
        !["name", "gameId", "zone", "birthDate", "jersey"].every(key => typeof player[key] === "string" && player[key].length <= ({ name: 80, gameId: 80, zone: 20, birthDate: 10, jersey: 3 })[key]) ||
        player.id !== undefined && (!team.players.some(row => row.id === player.id) || typeof player.id !== "string")) fail("INVALID_LINEUP", "Use valid player fields and existing player IDs, or add a new player without an ID.");
    return { id: player.id || globalThis.crypto.randomUUID(), name: player.name.trim(), gameId: player.gameId.trim(), zone: player.zone.trim(), birthDate: player.birthDate, jersey: player.jersey };
  });
  if (new Set(players.map(player => player.id)).size !== players.length) fail("INVALID_LINEUP", "A player record cannot appear twice in a roster.");
  if (Object.hasOwn(patch, "players") && team.players.some(player => !players.some(row => row.id === player.id)) && options.confirmedRemoval !== true) fail("CONFIRMATION_REQUIRED", "Confirm removing saved players from this lineup.");
  if (value.captainId !== null && !players.some(player => player.id === value.captainId)) fail("INVALID_LINEUP", "Choose a captain in the current roster, or clear the captain before removing that player.");
  if (activeRegistrationRosters(data, game.id).some(row => row.id !== team.registrationId && identity(row.teamName) === identity(value.name))) fail("DUPLICATE_TEAM", "Another pending or approved team in this competition already uses that name.");
  const fields = { name: value.name.trim(), email: value.email.trim(), representativeName: value.representativeName.trim(), players, captainId: value.captainId };
  const keys = duplicateKeys(data, { ...team, ...fields });
  if (game.gameTypeId !== "basketball" && keys.length) fail("DUPLICATE_PLAYER", "A player already belongs to another pending/approved team, or appears twice in this lineup.");
  return fields;
}
function duplicateKeys(data, team) {
  const game = data.collections.tournamentGames.find(game => game.id === team.tournamentGameId);
  const other = activeRegistrationRosters(data, game.id).filter(row => row.id !== team.registrationId).flatMap(row => row.players);
  const used = new Set(other.map(player => playerIdentity(player, game.gameTypeId)).filter(Boolean)), duplicates = new Set();
  for (const player of team.players) { const key = playerIdentity(player, game.gameTypeId); if (key && used.has(key)) duplicates.add(key); if (key) used.add(key); }
  return [...duplicates].sort();
}
function confirmable(data, team, reviewedKeys = team.reviewedDuplicateKeys) {
  const { game, changed } = linked(data, team, true), { minPlayers, maxPlayers } = rosterRules(game);
  if (changed) fail("SOURCE_CHANGED", "The approved registration changed. Review and explicitly reimport it before confirming the lineup.");
  if (team.players.length < minPlayers || team.players.length > maxPlayers || !team.players.some(player => player.id === team.captainId)) fail("INVALID_LINEUP", `A confirmed lineup needs ${minPlayers}–${maxPlayers} players and a captain.`);
  const jerseys = new Set();
  for (const player of team.players) {
    if (!player.name.trim() || !playerIdentity(player, game.gameTypeId)) fail("INVALID_LINEUP", "Complete every player's name and required identity before confirmation.");
    if (game.gameTypeId === "basketball") {
      const date = new Date(player.birthDate);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(player.birthDate) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== player.birthDate || date > new Date() || !/^\d{1,3}$/.test(player.jersey) || jerseys.has(Number(player.jersey))) fail("INVALID_LINEUP", "Basketball needs valid birth dates and distinct jersey numbers.");
      jerseys.add(Number(player.jersey));
    }
  }
  const duplicates = duplicateKeys(data, team);
  if (duplicates.length && game.gameTypeId !== "basketball") fail("DUPLICATE_PLAYER", "Duplicate player identities prevent lineup confirmation.");
  if (duplicates.length && JSON.stringify(duplicates) !== JSON.stringify(reviewedKeys)) {
    const error = new DemoStorageError("POSSIBLE_DUPLICATE", "Matching basketball names and birth dates need human review. Confirm only after checking these are distinct players."); error.duplicates = duplicates; throw error;
  }
  return duplicates;
}
function project(data, team) {
  registrationRecords(data);
  const { game, registration, valid, changed } = linked(data, team);
  assertPlayerRows(team.players);
  if (typeof team.name !== "string" || !team.name.trim() || typeof team.email !== "string" || typeof team.representativeName !== "string" || !isPlainObject(team.sourceSnapshot) || !Array.isArray(team.reviewedDuplicateKeys) ||
      !["Draft", "Confirmed"].includes(team.lineupStatus) || team.players.some(player => typeof player.id !== "string" || !player.id) || new Set(team.players.map(player => player.id)).size !== team.players.length) fail("INVALID_TEAM", "Saved team data is invalid; it was not replaced.");
  let effectiveStatus = !valid || registration.status !== "Approved" ? "Unavailable" : changed ? "Needs review" : team.lineupStatus;
  if (effectiveStatus === "Confirmed") { try { confirmable(data, team); } catch { effectiveStatus = "Needs review"; } }
  return { ...team, revision: revision(team), sourceRevision: sourceRevision(registration), registrationStatus: valid ? registration.status : "Missing or mismatched",
    sourceChanged: Boolean(changed), effectiveStatus, registeredPlayers: registration?.players?.length || 0, confirmedPlayers: effectiveStatus === "Confirmed" ? team.players.length : 0,
    gameName: game?.name || "Missing competition", gameTypeId: game?.gameTypeId, rules: game ? rosterRules(game) : null,
    possibleDuplicates: valid ? duplicateKeys(data, team) : [] };
}
function expected(data, team, options) {
  const source = data.collections.registrations.find(row => row.id === team.registrationId);
  if (!options?.expected || options.expected.revision !== revision(team) || options.expected.sourceRevision !== sourceRevision(source)) fail("TEAM_CHANGED", "This team or its source changed since it was opened. Reload before saving.");
}
function find(data, actor, id) {
  const team = managed(data).find(team => team.id === id);
  if (!team) fail("ACCESS_DENIED", "This managed team is unavailable.");
  scope(data, actor, team.tournamentGameId); return team;
}

export function createTeams(store) {
  const listeners = new Set();
  const notify = () => { for (const listener of listeners) { try { listener(); } catch { /* A listener cannot undo persisted data. */ } } };
  async function change(actor, id, options, operation) {
    const caller = structuredClone(actor), approval = structuredClone(options || {});
    const row = await store.update("teams", id, data => {
      const team = find(data, caller, id); registrationRecords(data); linked(data, team, true); expected(data, team, approval);
      return operation(data, team, approval);
    });
    notify(); return project(await store.initialize(), row);
  }
  return {
    async fromRegistration(actor, registrationId) {
      const caller = structuredClone(actor);
      try {
        const row = await store.create("teams", data => {
          const source = data.collections.registrations.find(row => row.id === registrationId);
          if (!source) fail("SOURCE_NOT_APPROVED", "The source registration is unavailable.");
          scope(data, caller, source.tournamentGameId);
          const fields = sourceFields(data, source);
          const existing = managed(data).find(team => team.registrationId === registrationId);
          if (existing) { const error = new DemoStorageError("TEAM_EXISTS", "A team already exists for this registration."); error.teamId = existing.id; throw error; }
          const provisional = { ...fields, registrationId, tournamentGameId: source.tournamentGameId, id: "new" };
          const validated = editableFields(data, provisional, {}, { importing: true });
          return { ...fields, ...validated, registrationId, tournamentGameId: source.tournamentGameId };
        });
        notify(); return project(await store.initialize(), row);
      } catch (error) { if (error.code !== "TEAM_EXISTS") throw error; const data = await store.initialize(); return project(data, find(data, caller, error.teamId)); }
    },
    async get(actor, id) { const data = await store.initialize(); return project(data, find(data, actor, id)); },
    async list(actor, { gameId = "", organizerId = "", search = "", status = "" } = {}) {
      const data = await store.initialize(), games = scope(data, actor, gameId).filter(game => (!gameId || game.id === gameId) && (!organizerId || game.primaryOrganizerId === organizerId));
      const belongs = row => games.some(game => game.id === row.tournamentGameId);
      const all = managed(data).filter(belongs).map(team => project(data, team));
      return { games: scope(data, actor).map(({ id, name }) => ({ id, name })),
        organizers: organizerRecords(data.collections.users).filter(row => actor.role === "admin" || row.id === actor.id).map(({ id, displayName }) => ({ id, displayName })),
        registrations: data.collections.registrations.filter(row => belongs(row) && row.status === "Approved" && !managed(data).some(team => team.registrationId === row.id)).map(({ id, teamName, tournamentGameId }) => ({ id, teamName, tournamentGameId })),
        teams: all.filter(team => (!status || team.effectiveStatus === status) && identity(`${team.name} ${team.representativeName} ${team.email}`).includes(identity(search))) };
    },
    async update(actor, id, patch, options = {}) {
      if (!isPlainObject(patch) || Object.keys(patch).some(key => !["name", "email", "representativeName", "players", "captainId"].includes(key))) fail("INVALID_TEAM", "Only team, representative, roster and captain fields can be edited.");
      validateJson(patch); const input = structuredClone(patch);
      return change(actor, id, options, (data, team, approval) => {
        if (linked(data, team).changed) fail("SOURCE_CHANGED", "Review and explicitly reimport the changed registration first.");
        return { ...editableFields(data, team, input, approval), lineupStatus: "Draft", reviewedDuplicateKeys: [] };
      });
    },
    confirm(actor, id, options = {}) {
      return change(actor, id, options, (data, team, approval) => ({ lineupStatus: "Confirmed", reviewedDuplicateKeys: confirmable(data, team, approval.reviewedDuplicateKeys) }));
    },
    reimport(actor, id, options = {}) {
      if (options.confirmedReplacement !== true) return Promise.reject(new DemoStorageError("CONFIRMATION_REQUIRED", "Confirm replacing team edits and returning the lineup to Draft."));
      return change(actor, id, options, (data, team) => {
        const fields = sourceFields(data, linked(data, team, true).registration, team);
        return { ...fields, ...editableFields(data, { ...team, ...fields }, {}, { importing: true }) };
      });
    },
    async publicLineups(gameId) {
      const data = await store.initialize(), game = data.collections.tournamentGames.find(row => row.id === gameId);
      if (!game || game.visibility !== "published" || !organizerRecords(data.collections.users).some(row => row.id === game.primaryOrganizerId && row.active)) return [];
      return managed(data).filter(team => team.tournamentGameId === gameId).map(team => project(data, team)).filter(team => team.effectiveStatus === "Confirmed")
        .map(team => ({ id: team.id, name: team.name, tag: team.name.slice(0, 2).toUpperCase(), color: "#173d96",
          players: team.players.map(player => ({ name: player.name, captain: player.id === team.captainId, ...(game.gameTypeId === "basketball" ? { jersey: player.jersey } : {}) })) }));
    },
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
  };
}

export { scope as teamScope, project as teamView };
