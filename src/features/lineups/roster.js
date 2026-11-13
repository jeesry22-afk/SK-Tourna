import { DemoStorageError } from "../../services/demoData.js";

export const identity = value => value.trim().normalize("NFC").replace(/\s+/g, " ").toLowerCase();
export const registrationSnapshot = registration => ({ teamName: registration.teamName, email: registration.email, players: registration.players });
export function assertPlayerRows(players) {
  if (!Array.isArray(players) || players.some(player => !player || !["name", "gameId", "zone", "birthDate", "jersey"].every(key => typeof player[key] === "string"))) {
    throw new DemoStorageError("INVALID_TEAM", "Saved roster data is invalid. No team or registration was replaced.");
  }
}
export function rosterRules(game) {
  if (!["mlbb", "codm", "valorant", "basketball"].includes(game.gameTypeId) || game.participantType && game.participantType !== "team") {
    throw new DemoStorageError("UNSUPPORTED_COMPETITION", "Team lineups are supported only for the existing team competitions. Individual formats need a separate workflow.");
  }
  const minPlayers = game.minPlayers === undefined ? 5 : game.minPlayers, maxPlayers = game.maxPlayers === undefined ? 6 : game.maxPlayers;
  if (!Number.isInteger(minPlayers) || !Number.isInteger(maxPlayers) || minPlayers < 1 || maxPlayers < minPlayers || maxPlayers > 30) {
    throw new DemoStorageError("INVALID_GAME", "Use whole-number roster bounds from 1 to 30, with maximum at least minimum.");
  }
  return { minPlayers, maxPlayers };
}
export function playerIdentity(player, category) {
  if (category === "basketball") return player.name?.trim() && player.birthDate ? `${identity(player.name)}:${player.birthDate}` : "";
  if (!player.gameId?.trim() || category === "mlbb" && !player.zone?.trim()) return "";
  return category === "mlbb" ? `${identity(player.gameId)}:${identity(player.zone)}` : identity(player.gameId);
}

// Managed rosters supersede their source's player reservations; fixtures do not.
export function activeRegistrationRosters(data, gameId) {
  return data.collections.registrations.filter(row => row.tournamentGameId === gameId && ["Pending", "Approved"].includes(row.status)).flatMap(registration => {
    const team = registration.status === "Approved" && data.collections.teams.find(team => team.registrationId === registration.id && team.tournamentGameId === gameId);
    const players = team ? team.players : registration.players;
    assertPlayerRows(players);
    if (team && typeof team.name !== "string") throw new DemoStorageError("INVALID_TEAM", "Saved team identity is invalid.");
    const current = { ...registration, teamName: team ? team.name : registration.teamName, players };
    // An unresolved correction cannot release either version's reserved identities.
    return team && JSON.stringify(team.sourceSnapshot) !== JSON.stringify(registrationSnapshot(registration)) ? [registration, current] : [current];
  });
}
