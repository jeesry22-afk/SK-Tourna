import { DemoStorageError, isPlainObject } from "../../services/demoData.js";

const issue = (code, message) => new DemoStorageError(code, message);
const usernameKey = value => typeof value === "string" ? value.trim().toLowerCase() : "";
const validPassword = value => typeof value === "string" && value.trim().length > 0 && value.length >= 6 && value.length <= 64;

function accountFields(input, editing = false) {
  if (!isPlainObject(input) || Object.keys(input).some(key => !["displayName", "username", "password"].includes(key)) ||
      typeof input.displayName !== "string" || !input.displayName.trim() || input.displayName.trim().length > 80 ||
      !/^[a-z0-9][a-z0-9._-]{2,31}$/.test(usernameKey(input.username)) || usernameKey(input.username) === "admin" ||
      (!(editing && (input.password === undefined || input.password === "")) && !validPassword(input.password))) {
    throw issue("INVALID_ACCOUNT", "Enter a display name (1–80 characters), a unique username (3–32 letters, numbers, dots, underscores or hyphens), and a demo password (6–64 characters). The username admin is reserved.");
  }
  return { displayName: input.displayName.trim(), username: usernameKey(input.username),
    ...(input.password ? { demoPassword: input.password } : {}) };
}

function validateAccount(row) {
  if (row.role !== "organizer" || typeof row.active !== "boolean" ||
      typeof row.displayName !== "string" || !row.displayName.trim() || row.displayName.length > 80 ||
      row.username !== usernameKey(row.username) || !/^[a-z0-9][a-z0-9._-]{2,31}$/.test(row.username) ||
      row.username === "admin" || !validPassword(row.demoPassword)) {
    throw issue("INVALID_ACCOUNT", "Saved organizer account data is invalid. No account changes were made.");
  }
}

const publicAccount = ({ id, displayName, username, role, active, createdAt, updatedAt }) =>
  ({ id, displayName, username, role, active, createdAt, updatedAt });

export function organizerRecords(rows) {
  const organizers = rows.filter(row => row.role === "organizer");
  organizers.forEach(validateAccount);
  const seen = new Set();
  for (const row of rows) {
    const key = usernameKey(row.username);
    if (key && seen.has(key)) throw issue("INVALID_ACCOUNT", "Saved account usernames are ambiguous. No account was selected or changed.");
    if (key) seen.add(key);
  }
  return organizers;
}

export function filterOrganizers(rows, search = "", status = "all") {
  const query = search.trim().toLowerCase();
  return rows.filter(row => `${row.displayName} ${row.username}`.toLowerCase().includes(query) &&
    (status === "all" || row.active === (status === "active")));
}

export function createOrganizerAccounts(store) {
  const listeners = new Set();
  let pending = Promise.resolve();
  function enqueue(operation) {
    const result = pending.then(operation);
    pending = result.catch(() => {});
    return result;
  }
  async function users() {
    const rows = await store.read("users");
    organizerRecords(rows);
    return rows;
  }
  function find(rows, id) {
    const row = rows.find(row => row.id === id && row.role === "organizer");
    if (!row) throw issue("NOT_FOUND", "This organizer account no longer exists.");
    return row;
  }
  function unique(rows, username, exceptId) {
    if (rows.some(row => row.id !== exceptId && usernameKey(row.username) === username)) {
      throw issue("DUPLICATE_USERNAME", "That username is already in use. Choose another demo username.");
    }
  }
  function notify() {
    for (const listener of listeners) {
      try { listener(); } catch { /* A UI listener cannot undo an already saved change. */ }
    }
  }
  return {
    list() { return enqueue(async () => (await users()).filter(row => row.role === "organizer").map(publicAccount)); },
    get(id) { return enqueue(async () => publicAccount(find(await users(), id))); },
    async create(input) {
      const fields = accountFields(input);
      return enqueue(async () => {
        const row = await store.create("users", data => {
          const rows = data.collections.users; organizerRecords(rows); unique(rows, fields.username);
          return { ...fields, role: "organizer", active: true };
        });
        notify(); return publicAccount(row);
      });
    },
    async update(id, input) {
      const fields = accountFields(input, true);
      return enqueue(async () => {
        const row = await store.update("users", id, data => {
          const rows = data.collections.users; organizerRecords(rows); find(rows, id); unique(rows, fields.username, id);
          return fields;
        });
        notify(); return publicAccount(row);
      });
    },
    async setActive(id, active, options = {}) {
      if (typeof active !== "boolean") throw issue("INVALID_ACCOUNT", "Choose active or inactive account status.");
      if (!active && options?.confirmed !== true) throw issue("CONFIRMATION_REQUIRED", "Confirm deactivation of this demo organizer account.");
      return enqueue(async () => {
        const row = await store.update("users", id, data => {
          organizerRecords(data.collections.users);
          find(data.collections.users, id);
          if (!active && data.collections.tournamentGames.some(game => game.primaryOrganizerId === id && game.visibility === "published")) {
            throw issue("PUBLISHED_GAMES_ASSIGNED", "Reassign this organizer's published games, or change them to drafts, before deactivation. Existing assignments were preserved.");
          }
          return { active };
        });
        notify(); return publicAccount(row);
      });
    },
    authenticate(username, password) {
      return enqueue(async () => {
        const row = (await users()).find(row => row.role === "organizer" && row.username === usernameKey(username));
        if (!row || typeof password !== "string" || row.demoPassword !== password) {
          throw issue("INVALID_CREDENTIALS", "Incorrect demo organizer username or password.");
        }
        if (!row.active) throw issue("ACCOUNT_INACTIVE", "This organizer account is inactive. Ask the demo Admin to activate it.");
        return publicAccount(row);
      });
    },
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
  };
}
