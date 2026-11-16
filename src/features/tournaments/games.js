import { DemoStorageError, isPlainObject, validateJson } from "../../services/demoData.js";
import { organizerRecords } from "../organizers/accounts.js";
import { registrationConfiguration } from "../registrations/policy.js";

export const GAME_STATUSES = Object.freeze(["Upcoming", "Registration open", "In progress", "Completed"]);
export const GAME_FORMATS = Object.freeze(["Double elimination", "Single elimination", "Round robin"]);
const fail = (code, message) => { throw new DemoStorageError(code, message); };
const allowedFields = ["name", "seasonId", "gameTypeId", "status", "format", "date", "venue", "visibility", "primaryOrganizerId", "capacity", "registrationOpensAt", "registrationClosesAt", "minPlayers", "maxPlayers"];

function inputFields(input) {
  if (!isPlainObject(input) || Object.keys(input).some(key => !allowedFields.includes(key))) fail("INVALID_GAME", "Provide supported competition fields; identity and metadata cannot be replaced.");
  validateJson(input);
  return structuredClone(input);
}

function checkedFields(data, input, current = null, options = {}) {
  const value = { status: "Upcoming", format: "Double elimination", date: "", venue: "", visibility: "draft", primaryOrganizerId: null, ...current, ...input };
  const season = data.collections.seasons.find(row => row.id === value.seasonId);
  const type = data.collections.gameTypes.find(row => row.id === value.gameTypeId);
  if (!season || !type || typeof value.name !== "string" || !value.name.trim() || value.name.trim().length > 120 ||
      !GAME_STATUSES.includes(value.status) || !GAME_FORMATS.includes(value.format) || !["draft", "published"].includes(value.visibility) ||
      typeof value.date !== "string" || value.date.length > 120 || typeof value.venue !== "string" || value.venue.length > 160 ||
      !(value.primaryOrganizerId === null || typeof value.primaryOrganizerId === "string" && value.primaryOrganizerId.length > 0)) {
    fail("INVALID_GAME", "Enter a game title, an existing season/game type, a supported status/format and one organizer or Unassigned. Check dates and venue lengths.");
  }
  if (current && (current.seasonId !== value.seasonId || current.gameTypeId !== value.gameTypeId)) fail("INVALID_GAME", "A saved game's season and game type stay fixed. Create a new competition to use a different association.");
  if(current?.bracket&&value.format!=="Single elimination")fail("BRACKET_FORMAT_LOCKED","A generated Single Elimination bracket fixes this competition's format. Existing bracket/match relationships were preserved.");
  const organizers = organizerRecords(data.collections.users);
  if (value.visibility === "published" && value.primaryOrganizerId === null) fail("ORGANIZER_REQUIRED", "Assign one active primary organizer before publishing this competition.");
  if (value.primaryOrganizerId !== null) {
    const organizer = organizers.find(row => row.id === value.primaryOrganizerId);
    const retainedDraft = current && value.visibility === "draft" && current.primaryOrganizerId === value.primaryOrganizerId;
    if (!organizer || !organizer.active && !retainedDraft) fail("INVALID_ORGANIZER", "Choose an existing active organizer. Inactive organizers cannot receive new assignments or published games.");
  }
  if (current?.primaryOrganizerId && current.primaryOrganizerId !== value.primaryOrganizerId) {
    if (options.confirmedReassignment !== true) {
      const error = new DemoStorageError("REASSIGNMENT_CONFIRMATION_REQUIRED", "Confirm changing the primary organizer. The previous organizer will lose access to this competition.");
      error.currentOrganizerId = current.primaryOrganizerId;
      throw error;
    }
    if (options.expectedOrganizerId !== current.primaryOrganizerId) fail("ASSIGNMENT_CHANGED", "The organizer assignment changed during review. Reload the game before trying again.");
  }
  return { name: value.name.trim(), seasonId: season.id, gameTypeId: type.id, status: value.status, format: value.format,
    date: value.date.trim(), venue: value.venue.trim(), visibility: value.visibility, primaryOrganizerId: value.primaryOrganizerId,
    category: type.id, year: season.year, ...registrationConfiguration(value) };
}

function project(data, game) {
  const organizer = data.collections.users.find(row => row.id === game.primaryOrganizerId && row.role === "organizer");
  return { ...game, revision: JSON.stringify(game), seasonName: data.collections.seasons.find(row => row.id === game.seasonId)?.name || "Unknown season",
    gameTypeName: data.collections.gameTypes.find(row => row.id === game.gameTypeId)?.name || "Unknown game type",
    organizerName: organizer?.displayName || (game.primaryOrganizerId ? "Missing organizer" : "Unassigned"), organizerActive: organizer?.active === true };
}

function requireOrganizer(data, id) {
  const organizer = organizerRecords(data.collections.users).find(row => row.id === id && row.active);
  if (!organizer) fail("INVALID_ORGANIZER", "An active organizer account is required to open assigned games.");
}

export function createTournamentGames(store) {
  const listeners = new Set();
  function notify() { for (const listener of listeners) { try { listener(); } catch { /* Saved data remains committed if a UI listener fails. */ } } }
  return {
    async catalog() {
      const data = await store.initialize();
      return { seasons: data.collections.seasons, gameTypes: data.collections.gameTypes,
        organizers: organizerRecords(data.collections.users).map(({ id, displayName, active }) => ({ id, displayName, active })) };
    },
    async list({ organizerId = "", seasonId = "", assignment = "all" } = {}) {
      const data = await store.initialize();
      return data.collections.tournamentGames.filter(game => (!organizerId || game.primaryOrganizerId === organizerId) &&
        (!seasonId || game.seasonId === seasonId) && (assignment === "all" || Boolean(game.primaryOrganizerId) === (assignment === "assigned"))).map(game => project(data, game));
    },
    async create(input) {
      const fields = inputFields(input); let snapshot;
      const row = await store.create("tournamentGames", data => { snapshot = data; return checkedFields(data, fields); });
      notify(); return project(snapshot, row);
    },
    async update(id, input, options = {}) {
      const fields = inputFields(input), approval = { ...options }; let snapshot;
      const expectedRevision = approval.expected?.revision;
      const row = await store.update("tournamentGames", id, data => {
        snapshot = data;
        const current = data.collections.tournamentGames.find(row => row.id === id);
        // Editor snapshots are checked in the same queue as the write; direct patches remain supported.
        if (Object.hasOwn(approval, "expected") && expectedRevision !== JSON.stringify(current)) {
          fail("GAME_CHANGED", "This competition changed since it was opened. Reload the saved competition before saving again.");
        }
        return checkedFields(data, fields, current, approval);
      });
      notify(); return project(snapshot, row);
    },
    async forOrganizer(id) {
      const data = await store.initialize(); requireOrganizer(data, id);
      return data.collections.tournamentGames.filter(game => game.primaryOrganizerId === id).map(game => project(data, game));
    },
    async getAssigned(id, gameId) {
      const data = await store.initialize(); requireOrganizer(data, id);
      const game = data.collections.tournamentGames.find(game => game.id === gameId && game.primaryOrganizerId === id);
      if (!game) fail("ACCESS_DENIED", "This competition is not assigned to your organizer account, or is no longer available.");
      return project(data, game);
    },
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
  };
}
