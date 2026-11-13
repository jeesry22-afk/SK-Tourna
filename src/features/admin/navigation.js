export const adminNavigation = [
  { path: "/admin", label: "Dashboard", icon: "dashboard", section: "Overview" },
  { path: "/admin/tournaments", label: "Tournaments", icon: "trophy", section: "Competition" },
  { path: "/admin/seasons", label: "Seasons", icon: "calendar", section: "Competition" },
  { path: "/admin/registrations", label: "Registrations", icon: "clipboard", section: "Competition" },
  { path: "/admin/teams", label: "Teams", icon: "teams", section: "Competition" },
  { path: "/admin/matches", label: "Matches", icon: "calendar", section: "Competition" },
  { path: "/admin/highlights", label: "Highlights", icon: "play", section: "Content" },
  { path: "/admin/news", label: "News", icon: "news", section: "Content" },
  { path: "/admin/organizers", label: "Organizers", icon: "teams", section: "Workspace" },
  { path: "/admin/settings", label: "Settings", icon: "settings", section: "Workspace" },
];

// Match whole segments so /administrator and /admin-login-extra stay public 404s.
export function adminRouteInfo(route) {
  const segments = route.split("/").filter(Boolean);
  if (segments.length === 1 && segments[0] === "admin-login") return { area: "login", label: "Admin login" };
  if (segments[0] !== "admin") return null;
  const path = `/${segments.join("/")}`;
  return { area: "admin", path, label: adminNavigation.find(item => item.path === path)?.label || "Page not found" };
}
