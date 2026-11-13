export function organizerRouteInfo(route) {
  const segments = route.split("/").filter(Boolean);
  if (segments.length === 1 && segments[0] === "organizer-login") return { area: "login", path: "/organizer-login", label: "Organizer login" };
  if (segments[0] !== "organizer") return null;
  const path = `/${segments.join("/")}`;
  if (segments.length === 3 && segments[1] === "games") {
    try {
      const gameId = decodeURIComponent(segments[2]);
      if (/^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,127}$/.test(gameId)) return { area: "organizer", path, gameId, label: "Game details" };
    } catch { /* Malformed encoded IDs keep the existing organizer 404. */ }
  }
  return { area: "organizer", path, label: path === "/organizer" ? "Organizer dashboard" : "Page not found" };
}
