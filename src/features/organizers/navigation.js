export function organizerRouteInfo(route) {
  const segments = route.split("/").filter(Boolean);
  if (segments.length === 1 && segments[0] === "organizer-login") return { area: "login", path: "/organizer-login", label: "Organizer login" };
  if (segments[0] !== "organizer") return null;
  const path = `/${segments.join("/")}`;
  return { area: "organizer", path, label: path === "/organizer" ? "Organizer dashboard" : "Page not found" };
}
