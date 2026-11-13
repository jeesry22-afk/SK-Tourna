export function seasonStatus(status) {
  if (status === "Registration open")
    return { label: status, tone: "registration-open" };
  if (status === "In progress" || status === "Starting")
    return { label: "Starting", tone: "starting" };
  if (status === "Coming soon" || status === "Upcoming")
    return { label: "Coming soon", tone: "coming-soon" };
  if (status === "Completed") return { label: "Completed", tone: "completed" };
  return { label: status || "Not announced", tone: "unannounced" };
}
