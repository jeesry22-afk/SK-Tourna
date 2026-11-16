import { DemoStorageError, isPlainObject, validateJson } from "../../services/demoData.js";
import { organizerRecords } from "../organizers/accounts.js";
import { validateRegistration } from "./registration.js";
import { holdsSlot, REGISTRATION_STATUSES, registrationConfiguration } from "./policy.js";
import { activeRegistrationRosters, rosterRules } from "../lineups/roster.js";

const fail = (code, message) => { throw new DemoStorageError(code, message); };
const identity = value => value.trim().normalize("NFC").replace(/\s+/g, " ").toLowerCase();
const playerKey = (player, category) => category === "mlbb" ? `${identity(player.gameId)}:${identity(player.zone)}` : identity(player.gameId);
const publicGame = (data, game) => ({ id: game.id, name: game.name, status: game.status, format: game.format, date: game.date, gameTypeId: game.gameTypeId,
  seasonName: data.collections.seasons.find(row => row.id === game.seasonId)?.name || "Unknown season",
  gameTypeName: data.collections.gameTypes.find(row => row.id === game.gameTypeId)?.name || "Unknown game type" });

function fields(input, category, rules = { minPlayers: 5, maxPlayers: 6 }) {
  if (!isPlainObject(rules) || !Number.isInteger(rules.minPlayers) || !Number.isInteger(rules.maxPlayers) || rules.minPlayers < 1 || rules.maxPlayers < rules.minPlayers || rules.maxPlayers > 30) fail("INVALID_REGISTRATION", "Saved registration roster bounds are invalid. No registration was replaced.");
  if (!isPlainObject(input) || Object.keys(input).some(key => !["teamName", "email", "logo", "players"].includes(key))) fail("INVALID_REGISTRATION", "Provide team, representative, logo and lineup details only.");
  validateJson(input);
  const text = (value, max) => typeof value === "string" && value.length <= max;
  if (!text(input.teamName, 80) || !text(input.email, 254) || !Array.isArray(input.players) || input.players.length > rules.maxPlayers ||
      input.players.some(player => !isPlainObject(player) || !text(player.name, 80) || !text(player.gameId, 80) || !text(player.zone, 20) ||
        !text(player.birthDate, 10) || !text(player.jersey, 3)) ||
      !isPlainObject(input.logo) || !text(input.logo.name, 255) || !input.logo.name.trim() || !["image/png", "image/jpeg", "image/webp"].includes(input.logo.type) ||
      !Number.isInteger(input.logo.size) || input.logo.size < 1 || input.logo.size > 2 * 1024 * 1024) {
    fail("INVALID_REGISTRATION", "Complete the team, Gmail, lineup and PNG, JPG or WebP logo details (up to 2 MB).");
  }
  const issue = validateRegistration({ ...input, category, ...rules });
  if (issue) fail("INVALID_REGISTRATION", issue);
  return { teamName: input.teamName.trim(), email: input.email.trim(),
    logo: { name: input.logo.name.trim(), type: input.logo.type, size: input.logo.size },
    players: input.players.map(({ name, gameId, zone, birthDate, jersey }) => ({ name: name.trim(), gameId: gameId.trim(), zone: zone.trim(), birthDate, jersey })) };
}

export function registrationRecords(data) {
  for (const row of data.collections.registrations) {
    const game = data.collections.tournamentGames.find(game => game.id === row.tournamentGameId);
    if (!game || !REGISTRATION_STATUSES.includes(row.status) || typeof row.submittedAt !== "string" || !Number.isFinite(Date.parse(row.submittedAt)) ||
        !(row.reviewedAt === null || typeof row.reviewedAt === "string" && Number.isFinite(Date.parse(row.reviewedAt))) ||
        typeof row.rejectionReason !== "string" || row.rejectionReason.length > 500 ||
        (row.status === "Pending" ? row.reviewedAt !== null || row.reviewedBy !== null : !row.reviewedAt || !isPlainObject(row.reviewedBy) ||
          !["admin", "organizer"].includes(row.reviewedBy.role) || row.reviewedBy.role === "organizer" && typeof row.reviewedBy.id !== "string")) {
      fail("INVALID_REGISTRATION", "Saved registration data is invalid. No submissions were replaced or reset.");
    }
    fields({ teamName: row.teamName, email: row.email, logo: row.logo, players: row.players }, game.gameTypeId, row.rosterRules || { minPlayers: 5, maxPlayers: 6 });
  }
  return data.collections.registrations;
}

function scopedGames(data, actor, gameId = "") {
  if (!isPlainObject(actor) || !["admin", "organizer"].includes(actor.role)) fail("ACCESS_DENIED", "A demo Admin or assigned organizer is required.");
  if (actor.role === "organizer" && !organizerRecords(data.collections.users).some(row => row.id === actor.id && row.active)) fail("ACCESS_DENIED", "An active assigned organizer is required.");
  const games = data.collections.tournamentGames.filter(game => actor.role === "admin" || game.primaryOrganizerId === actor.id);
  if (gameId && !games.some(game => game.id === gameId)) fail("ACCESS_DENIED", "This competition is not assigned to your account or is unavailable.");
  return games;
}

function published(data, game) {
  return game?.visibility === "published" && typeof game.name === "string" && game.name.trim().length > 0 && game.name.length <= 120 && data.collections.seasons.some(row => row.id === game.seasonId) &&
    data.collections.gameTypes.some(row => row.id === game.gameTypeId) && organizerRecords(data.collections.users).some(row => row.id === game.primaryOrganizerId && row.active);
}

function settings(game, rows, timestamp) {
  const config = registrationConfiguration(game);
  const remaining = Math.max(0, config.capacity - rows.filter(row => row.tournamentGameId === game.id && holdsSlot(row)).length);
  const time = Date.parse(timestamp);
  const closed = game.status !== "Registration open" || config.registrationOpensAt && time < Date.parse(config.registrationOpensAt) ||
    config.registrationClosesAt && time >= Date.parse(config.registrationClosesAt);
  return { ...config, remaining, mode: game.gameTypeId === "basketball" ? "paid" : "free",
    state: closed ? "closed" : remaining === 0 ? "full" : "open" };
}

export function createRegistrations(store, { now = () => new Date().toISOString() } = {}) {
  const listeners = new Set();
  const notify = () => { for (const listener of listeners) { try { listener(); } catch { /* A saved change cannot be undone by a UI listener. */ } } };
  const projectPublic = (data, game, rows) => ({ ...publicGame(data, game), settings: settings(game, rows, now()) });
  return {
    async publicGames() {
      const data = await store.initialize(), rows = registrationRecords(data);
      return data.collections.tournamentGames.filter(game => published(data, game)).map(game => projectPublic(data, game, rows));
    },
    async publicGame(id) {
      const data = await store.initialize(), game = data.collections.tournamentGames.find(game => game.id === id), rows = registrationRecords(data);
      return published(data, game) ? projectPublic(data, game, rows) : null;
    },
    async submit(gameId, input) {
      // Capture caller input before the queued read; rules still use current saved data.
      validateJson(input); const captured = structuredClone(input);
      const row = await store.create("registrations", data => {
        const game = data.collections.tournamentGames.find(game => game.id === gameId);
        if (!published(data, game)) fail("REGISTRATION_UNAVAILABLE", "Only published competitions with an active organizer accept demo registrations.");
        const rows = registrationRecords(data), timestamp = now(), availability = settings(game, rows, timestamp);
        if (availability.state === "closed" || availability.mode !== "free") fail("REGISTRATION_UNAVAILABLE", "This competition is not accepting online demo registrations now.");
        const value = fields(captured, game.gameTypeId, rosterRules(game));
        const active = activeRegistrationRosters(data, gameId);
        if (active.some(row => identity(row.teamName) === identity(value.teamName) || game.gameTypeId !== "basketball" &&
            row.players.some(player => value.players.some(other => playerKey(player, game.gameTypeId) === playerKey(other, game.gameTypeId))))) {
          fail("DUPLICATE_REGISTRATION", "This team or a player already has a pending or approved registration in this competition.");
        }
        if (availability.state === "full") fail("REGISTRATION_FULL", "All available team slots are held or approved. This demo submission was not saved.");
        return { ...value, rosterRules: rosterRules(game), tournamentGameId: gameId, status: "Pending", submittedAt: timestamp, reviewedAt: null, reviewedBy: null, rejectionReason: "" };
      });
      notify(); return row;
    },
    async queue(actor, { gameId = "", organizerId = "", status = "" } = {}) {
      const data = await store.initialize();
      const available = scopedGames(data, actor, gameId);
      if (status && !REGISTRATION_STATUSES.includes(status)) fail("INVALID_REVIEW", "Choose a supported registration status.");
      const games = available.filter(game => (!gameId || game.id === gameId) && (!organizerId || game.primaryOrganizerId === organizerId));
      const selected = registrationRecords(data).filter(row => games.some(game => game.id === row.tournamentGameId));
      const totals = Object.fromEntries(REGISTRATION_STATUSES.map(status => [status, selected.filter(row => row.status === status).length]));
      const organizers = organizerRecords(data.collections.users).filter(row => actor.role === "admin" || row.id === actor.id)
        .map(({ id, displayName }) => ({ id, displayName }));
      return { totals, games: available.map(game => publicGame(data, game)), organizers,
        registrations: selected.filter(row => !status || row.status === status).sort((a, b) => a.submittedAt.localeCompare(b.submittedAt) || a.id.localeCompare(b.id))
          .map(row => { const game = games.find(game => game.id === row.tournamentGameId); return { ...row, competitionName: game.name,
            organizerName: organizers.find(organizer => organizer.id === game.primaryOrganizerId)?.displayName || "Unassigned" }; }) };
    },
    async review(actor, id, status, reason = "") {
      const caller = isPlainObject(actor) ? { ...actor } : actor;
      if (!["Approved", "Rejected"].includes(status) || typeof reason !== "string" || reason.length > 500) fail("INVALID_REVIEW", "Choose Approve or Reject and an optional reason up to 500 characters.");
      const row = await store.update("registrations", id, data => {
        const current = registrationRecords(data).find(row => row.id === id);
        scopedGames(data, caller, current.tournamentGameId);
        if (current.status !== "Pending") fail("INVALID_TRANSITION", "Only pending registrations can be reviewed. Refresh to see the saved decision.");
        return { status, reviewedAt: now(), reviewedBy: caller.role === "admin" ? { role: "admin" } : { role: "organizer", id: caller.id },
          rejectionReason: status === "Rejected" ? reason.trim() : "" };
      });
      notify(); return row;
    },
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
  };
}
