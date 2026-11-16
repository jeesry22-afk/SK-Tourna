import { useEffect, useState } from "react";
import { confirmUnsavedChanges } from "../forms/unsavedChanges.js";

// Only selected operational identifiers belong in a URL, never form contents.
const keys = new Set(["game", "status", "organizer", "date", "upcoming", "rstatus"]);

export function readWorkspaceFilters(hash = window.location.hash) {
  const query = new URLSearchParams(hash.split("?")[1] || "");
  return Object.fromEntries([...keys].map(key => [key, query.get(key) || ""]));
}

export function workspaceFilterHash(hash, patch) {
  const path = hash.split("?")[0] || "#/admin";
  const values = readWorkspaceFilters(hash);
  for (const [key, value] of Object.entries(patch)) {
    if (keys.has(key)) values[key] = String(value ?? "");
  }
  const query = new URLSearchParams(Object.entries(values).filter(([, value]) => value));
  return `${path}${query.size ? `?${query}` : ""}`;
}

export function useWorkspaceFilters() {
  const [filters, setFilters] = useState(() => readWorkspaceFilters());
  useEffect(() => {
    const accepted = () => setFilters(readWorkspaceFilters());
    window.addEventListener("workspace-navigation", accepted);
    return () => window.removeEventListener("workspace-navigation", accepted);
  }, []);
  const update = patch => {
    const next = workspaceFilterHash(window.location.hash, patch);
    if (next !== window.location.hash && confirmUnsavedChanges()) {
      window.dispatchEvent(new CustomEvent("workspace-navigation-approved", { detail: next }));
      window.location.hash = next;
      // Controlled checkboxes/selects need the accepted value during this input event.
      window.dispatchEvent(new Event("workspace-navigation"));
    }
  };
  return [filters, update];
}
