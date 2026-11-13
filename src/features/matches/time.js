import { DemoStorageError } from "../../services/demoData.js";

export const SCHEDULE_TIME_ZONE = "Asia/Manila";
export const SCHEDULE_ZONE_LABEL = "PHT · Asia/Manila · UTC+08:00";
export const isScheduleInstant = value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value;
export const isScheduleDate = value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(`${value}T00:00:00.000Z`).toISOString().slice(0, 10) === value;
export const scheduleInput = value => isScheduleInstant(value) ? new Date(Date.parse(value) + 8 * 60 * 60 * 1000).toISOString().slice(0, 16) : "";
export const scheduleDate = value => scheduleInput(value).slice(0, 10);
export function scheduleInstant(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) throw new DemoStorageError("INVALID_MATCH", "Enter a valid Philippine date and time.");
  const time = Date.parse(`${value}:00+08:00`);
  if (!Number.isFinite(time) || scheduleInput(new Date(time).toISOString()) !== value) throw new DemoStorageError("INVALID_MATCH", "Enter a valid Philippine calendar date and time.");
  return new Date(time).toISOString();
}
const clock = new Intl.DateTimeFormat("en-PH", { timeZone: SCHEDULE_TIME_ZONE, dateStyle: "medium", timeStyle: "short", hour12: true });
export const scheduleTime = value => `${clock.format(new Date(value))} (PHT, UTC+08:00)`;
