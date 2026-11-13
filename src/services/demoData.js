export const DEMO_SCHEMA_VERSION = 1;
export const DEMO_COLLECTIONS = Object.freeze([
  "users", "seasons", "gameTypes", "tournamentGames", "registrations", "teams",
  "teamMembers", "matches", "highlights", "news", "activityEvents",
]);

export class DemoStorageError extends Error {
  constructor(code, message, cause) {
    super(message, { cause });
    this.name = "DemoStorageError";
    this.code = code;
  }
}

export function isPlainObject(value) {
  return value !== null && typeof value === "object" &&
    [Object.prototype, null].includes(Object.getPrototypeOf(value));
}

// Reject values JSON would silently drop or change before reaching an adapter.
export function validateJson(value, ancestors = new Set()) {
  if (value === null || typeof value === "string" || typeof value === "boolean") return;
  if (typeof value === "number" && Number.isFinite(value)) return;
  if ((!Array.isArray(value) && !isPlainObject(value)) || ancestors.has(value) || Object.getOwnPropertySymbols(value).length) {
    throw new DemoStorageError("INVALID_DATA", "Demo fields must contain only JSON-compatible values.");
  }
  ancestors.add(value);
  for (const item of Array.isArray(value) ? value : Object.values(value)) validateJson(item, ancestors);
  ancestors.delete(value);
}

const validId = value => typeof value === "string" && /^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,127}$/.test(value);
const validTimestamp = value => typeof value === "string" && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value;

export function validateDemoData(data) {
  validateJson(data);
  if (!isPlainObject(data)) throw new DemoStorageError("INVALID_DATA", "The saved demo document must be an object.");
  if (data.schemaVersion !== DEMO_SCHEMA_VERSION) {
    throw new DemoStorageError("UNSUPPORTED_VERSION", "This demo data version is unsupported. Saved data was not replaced.");
  }
  if (Object.keys(data).sort().join() !== "collections,schemaVersion" || !isPlainObject(data.collections) ||
      Object.keys(data.collections).sort().join() !== [...DEMO_COLLECTIONS].sort().join()) {
    throw new DemoStorageError("INVALID_DATA", "The demo document has missing or unexpected collections.");
  }
  for (const name of DEMO_COLLECTIONS) {
    const rows = data.collections[name];
    if (!Array.isArray(rows)) throw new DemoStorageError("INVALID_DATA", `Demo collection ${name} must be an array.`);
    const ids = new Set();
    for (const row of rows) {
      if (!isPlainObject(row) || !validId(row.id) || ids.has(row.id) || !validTimestamp(row.createdAt) || !validTimestamp(row.updatedAt)) {
        throw new DemoStorageError("INVALID_DATA", `Demo collection ${name} has invalid or duplicate record metadata.`);
      }
      ids.add(row.id);
    }
  }
  return data;
}
