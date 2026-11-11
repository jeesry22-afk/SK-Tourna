// Sample availability only. The backend must enforce capacity and uniqueness atomically.
export function registrationFor(season) {
  return {
    mode: season.category === "basketball" ? "paid" : "free",
    state:
      season.status !== "Registration open"
        ? "closed"
        : season.category === "valorant"
          ? "full"
          : "open",
    capacity: 8,
    remaining: season.category === "valorant" ? 0 : 2,
    minPlayers: 5,
    maxPlayers: 6,
  };
}

export function validateRegistration({
  email,
  teamName,
  players,
  category,
  minPlayers,
  maxPlayers,
}) {
  if (!/^[^\s@]+@gmail\.com$/i.test(email.trim()))
    return "Enter a valid Gmail address for the team representative.";
  if (!teamName.trim()) return "Enter your team name.";
  if (players.length < minPlayers || players.length > maxPlayers)
    return `Your lineup must contain ${minPlayers} to ${maxPlayers} players.`;
  const ids = new Set();
  for (const player of players) {
    if (!player.name.trim()) return "Complete every player's name.";
    if (category === "basketball") {
      if (!player.birthDate) return "Complete every player's date of birth.";
    } else {
      const id = player.gameId.trim().toLowerCase();
      const zone = player.zone.trim().toLowerCase();
      if (!id || (category === "mlbb" && !zone))
        return "Complete every player's in-game ID and required server or zone.";
      const key = category === "mlbb" ? `${id}:${zone}` : id;
      if (ids.has(key))
        return "Each player must have a unique in-game ID in this lineup.";
      ids.add(key);
    }
  }
  return "";
}
