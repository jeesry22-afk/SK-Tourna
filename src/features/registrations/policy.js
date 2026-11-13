import { DemoStorageError } from "../../services/demoData.js";
import { rosterRules } from "../lineups/roster.js";

export const REGISTRATION_STATUSES = Object.freeze(["Pending", "Approved", "Rejected"]);
export const holdsSlot = row => row.status === "Pending" || row.status === "Approved";

export function registrationConfiguration(game) {
  const capacity = game.capacity === undefined ? 8 : game.capacity;
  const registrationOpensAt = game.registrationOpensAt === undefined ? "" : game.registrationOpensAt;
  const registrationClosesAt = game.registrationClosesAt === undefined ? "" : game.registrationClosesAt;
  const validDate = value => typeof value === "string" && (value === "" || Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value);
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 1024 || !validDate(registrationOpensAt) || !validDate(registrationClosesAt) ||
      registrationOpensAt && registrationClosesAt && Date.parse(registrationOpensAt) >= Date.parse(registrationClosesAt)) {
    throw new DemoStorageError("INVALID_GAME", "Use a team capacity from 1 to 1024 and valid registration dates with closing after opening.");
  }
  return { capacity, registrationOpensAt, registrationClosesAt, ...rosterRules(game) };
}
