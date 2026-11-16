import test from "node:test";
import assert from "node:assert/strict";
import { createDemoStore } from "../src/services/demoStore.js";
import { createOrganizerAccounts } from "../src/features/organizers/accounts.js";
import { createTournamentGames } from "../src/features/tournaments/games.js";
import { organizerRouteInfo } from "../src/features/organizers/navigation.js";

const code = expected => error => error.code === expected;
const draft = { name: "Test competition", seasonId: "season-2026", gameTypeId: "mlbb", status: "Upcoming", format: "Double elimination", date: "November 20", venue: "Demo venue", visibility: "draft", primaryOrganizerId: null };
async function fixture(storeOptions = {}) {
  let saved = null, fail = false;
  const adapter = { async load() { return structuredClone(saved); }, async save(data) { if (fail) throw Error("Write refused"); saved = structuredClone(data); } };
  const store = createDemoStore(adapter, storeOptions), accounts = createOrganizerAccounts(store), games = createTournamentGames(store);
  const a = await accounts.create({ displayName: "Organizer A", username: "organizer-a", password: "demo-only" });
  const b = await accounts.create({ displayName: "Organizer B", username: "organizer-b", password: "demo-only" });
  return { store, accounts, games, a, b, adapter, failWrites: () => { fail = true; } };
}
const confirmation = ownerId => ({ confirmedReassignment: true, expectedOrganizerId: ownerId });

test("existing competition IDs, titles, seasons and unrelated fixture records remain unchanged on reads", async () => {
  const f = await fixture(), before = await f.store.initialize(), rows = await f.games.list();
  assert.equal(rows.length, 12);
  const game = rows.find(game => game.id === "mlbb-2026");
  assert.equal(game.name, "SK MLBB 2026"); assert.equal(game.seasonId, "season-2026"); assert.equal(game.gameTypeId, "mlbb");
  assert.equal(game.seasonName, "Season 2026"); assert.equal(game.legacyId, "2026");
  assert.deepEqual(await f.store.initialize(), before);
});

test("new competitions and edits persist under stable identities without moving existing associations", async () => {
  const f = await fixture(), game = await f.games.create(draft);
  const edited = await f.games.update(game.id, { name: "Edited game", venue: "Changed venue" });
  assert.equal(edited.id, game.id); assert.equal(edited.createdAt, game.createdAt);
  assert.equal(edited.name, "Edited game"); assert.equal(edited.seasonId, "season-2026");
  const reopened = createTournamentGames(createDemoStore(f.adapter));
  assert.equal((await reopened.list()).find(row => row.id === game.id).venue, "Changed venue");
  for (const patch of [{ seasonId: "season-2025" }, { gameTypeId: "codm" }, { id: "other" }]) {
    await assert.rejects(() => f.games.update(game.id, patch), code("INVALID_GAME"));
  }
});

test("invalid titles, seasons, types, statuses and multiple-primary values never create records", async () => {
  const f = await fixture();
  for (const patch of [{ name: " " }, { seasonId: "missing" }, { gameTypeId: "missing" }, { status: "nonsense" }, { visibility: "public-ish" }, { primaryOrganizerId: [f.a.id, f.b.id] }, { unknown: "field" }]) {
    await assert.rejects(() => f.games.create({ ...draft, ...patch }), code("INVALID_GAME"));
  }
  assert.equal((await f.games.list()).length, 12);
});

test("assignments reject missing, inactive and non-organizer identities", async () => {
  const f = await fixture(); await f.accounts.setActive(f.b.id, false, { confirmed: true });
  const other = await f.store.create("users", { role: "admin", username: "other-admin" });
  for (const id of ["missing", f.b.id, other.id]) await assert.rejects(() => f.games.create({ ...draft, primaryOrganizerId: id }), code("INVALID_ORGANIZER"));
});

test("publishing requires exactly one active owner and rejects invalid edits without changing saved records", async () => {
  const f = await fixture(), game = await f.games.create(draft);
  await assert.rejects(() => f.games.update(game.id, { visibility: "published" }), code("ORGANIZER_REQUIRED"));
  assert.equal((await f.games.list()).find(row => row.id === game.id).visibility, "draft");
  const published = await f.games.update(game.id, { visibility: "published", primaryOrganizerId: f.a.id });
  assert.equal(published.primaryOrganizerId, f.a.id);
  await assert.rejects(() => f.games.update(game.id, { primaryOrganizerId: null }), code("ORGANIZER_REQUIRED"));
});

test("reassignment requires confirmation tied to the current owner and preserves stale-preview safety", async () => {
  const f = await fixture(), game = await f.games.create({ ...draft, primaryOrganizerId: f.a.id, visibility: "published" });
  await assert.rejects(() => f.games.update(game.id, { primaryOrganizerId: f.b.id }), code("REASSIGNMENT_CONFIRMATION_REQUIRED"));
  assert.equal((await f.games.forOrganizer(f.a.id)).length, 1);
  await f.games.update(game.id, { primaryOrganizerId: f.b.id }, confirmation(f.a.id));
  await assert.rejects(() => f.games.update(game.id, { primaryOrganizerId: f.a.id }, confirmation(f.a.id)), code("ASSIGNMENT_CHANGED"));
  assert.equal((await f.games.forOrganizer(f.b.id)).length, 1);
  assert.deepEqual(await f.games.forOrganizer(f.a.id), []);
});

test("organizers see multiple own games and cannot retrieve another organizer's detail record", async () => {
  const f = await fixture();
  const one = await f.games.create({ ...draft, primaryOrganizerId: f.a.id });
  await f.games.create({ ...draft, name: "Second own game", primaryOrganizerId: f.a.id });
  const other = await f.games.create({ ...draft, name: "Other organizer's private view", primaryOrganizerId: f.b.id });
  assert.equal((await f.games.forOrganizer(f.a.id)).length, 2);
  assert.equal((await f.games.getAssigned(f.a.id, one.id)).name, "Test competition");
  await assert.rejects(() => f.games.getAssigned(f.a.id, other.id), code("ACCESS_DENIED"));
  await assert.rejects(() => f.games.getAssigned(f.a.id, "missing"), code("ACCESS_DENIED"));
  assert(!JSON.stringify(await f.games.forOrganizer(f.a.id)).includes("demo-only"));
});

test("published ownership blocks deactivation without dropping relationships", async () => {
  const f = await fixture(), game = await f.games.create({ ...draft, primaryOrganizerId: f.a.id, visibility: "published" });
  await assert.rejects(() => f.accounts.setActive(f.a.id, false, { confirmed: true }), code("PUBLISHED_GAMES_ASSIGNED"));
  assert.equal((await f.accounts.get(f.a.id)).active, true);
  assert.equal((await f.games.list()).find(row => row.id === game.id).primaryOrganizerId, f.a.id);
  await f.games.update(game.id, { primaryOrganizerId: f.b.id }, confirmation(f.a.id));
  await f.accounts.setActive(f.a.id, false, { confirmed: true });
});

test("deactivated draft owners remain linked but cannot receive new games or publish until reassigned", async () => {
  const f = await fixture(), game = await f.games.create({ ...draft, primaryOrganizerId: f.a.id });
  await f.accounts.setActive(f.a.id, false, { confirmed: true });
  const rows = await f.games.list(); assert.equal(rows.find(row => row.id === game.id).primaryOrganizerId, f.a.id);
  assert.equal(rows.find(row => row.id === game.id).organizerActive, false);
  await f.games.update(game.id, { name: "Still linked draft" });
  await assert.rejects(() => f.games.update(game.id, { visibility: "published" }), code("INVALID_ORGANIZER"));
  await assert.rejects(() => f.games.forOrganizer(f.a.id), code("INVALID_ORGANIZER"));
  await f.games.update(game.id, { primaryOrganizerId: null }, confirmation(f.a.id));
  assert.equal((await f.games.list()).find(row => row.id === game.id).primaryOrganizerId, null);
});

test("organizer, season and assignment filters combine against saved competition records", async () => {
  const f = await fixture();
  await f.games.update("mlbb-2026", { primaryOrganizerId: f.a.id });
  assert.equal((await f.games.list({ seasonId: "season-2026" })).length, 4);
  assert.equal((await f.games.list({ organizerId: f.a.id, seasonId: "season-2026", assignment: "assigned" })).length, 1);
  assert.equal((await f.games.list({ assignment: "unassigned" })).length, 11);
  const catalog = await f.games.catalog(); assert.equal(catalog.seasons.length, 3); assert.equal(catalog.gameTypes.length, 4);
  assert.equal(catalog.organizers.length, 2); assert(!JSON.stringify(catalog).includes("demo-only"));
});

test("queued publication and deactivation cannot jointly commit an invalid published assignment", async () => {
  const f = await fixture(), game = await f.games.create(draft);
  await Promise.allSettled([
    f.games.update(game.id, { primaryOrganizerId: f.a.id, visibility: "published" }),
    f.accounts.setActive(f.a.id, false, { confirmed: true }),
  ]);
  const saved = (await f.games.list()).find(row => row.id === game.id), account = await f.accounts.get(f.a.id);
  assert(saved.visibility !== "published" || account.active);
  const second = await fixture(), another = await second.games.create(draft);
  await Promise.allSettled([
    second.accounts.setActive(second.a.id, false, { confirmed: true }),
    second.games.update(another.id, { primaryOrganizerId: second.a.id, visibility: "published" }),
  ]);
  const secondSaved = (await second.games.list()).find(row => row.id === another.id);
  assert(secondSaved.visibility !== "published" || (await second.accounts.get(second.a.id)).active);
});

test("failed game writes preserve previous bytes and emit no successful change notification", async () => {
  const f = await fixture(), before = await f.store.initialize(); let notified = 0;
  f.games.subscribe(() => { notified++; }); f.failWrites();
  await assert.rejects(() => f.games.update("mlbb-2026", { primaryOrganizerId: f.a.id }), /Write refused/);
  await assert.rejects(() => f.games.create(draft), /Write refused/);
  assert.deepEqual(await f.store.initialize(), before); assert.equal(notified, 0);
});

test("stale full competition edits cannot restore older settings even when timestamps are identical", async () => {
  const f = await fixture({ now: () => "2026-11-15T01:00:00.000Z" });
  const original = await f.games.create({ ...draft, capacity: 8, primaryOrganizerId: f.a.id, visibility: "published" });
  const oldForm = { ...draft, name: original.name, capacity: 8, primaryOrganizerId: f.a.id, visibility: "published" };
  const latest = await f.games.update(original.id, { name: "Newer saved title", capacity: 3, visibility: "draft" }, { expected: original });
  assert.equal(latest.updatedAt, original.updatedAt);
  const before = JSON.stringify(await f.store.initialize()); let notified = 0;
  f.games.subscribe(() => { notified++; });
  await assert.rejects(() => f.games.update(original.id, oldForm, { expected: original }), code("GAME_CHANGED"));
  assert.equal(JSON.stringify(await f.store.initialize()), before);
  assert.equal(notified, 0);
  const saved = (await f.games.list()).find(row => row.id === original.id);
  assert.equal(saved.name, "Newer saved title"); assert.equal(saved.capacity, 3); assert.equal(saved.visibility, "draft");
});

test("competing editor saves compare revisions inside the shared store queue", async () => {
  const f = await fixture(), original = await f.games.create(draft); let notified = 0;
  f.games.subscribe(() => { notified++; });
  const attempts = await Promise.allSettled([
    f.games.update(original.id, { name: "First editor" }, { expected: original }),
    f.games.update(original.id, { name: "Second editor" }, { expected: original }),
  ]);
  assert.equal(attempts.filter(result => result.status === "fulfilled").length, 1);
  assert.equal(attempts.find(result => result.status === "rejected").reason.code, "GAME_CHANGED");
  assert.equal((await f.games.list()).find(row => row.id === original.id).name, "First editor");
  assert.equal(notified, 1);
});

test("explicit expected snapshots must be valid while omitted snapshots retain the existing patch API", async () => {
  const f = await fixture(), original = await f.games.create(draft);
  const before = JSON.stringify(await f.store.initialize()); let notified = 0;
  f.games.subscribe(() => { notified++; });
  for (const expected of [undefined, null, {}, { revision: "" }, { revision: 123 }, { revision: "stale" }]) {
    await assert.rejects(() => f.games.update(original.id, { name: "Must not save" }, { expected }), code("GAME_CHANGED"));
    assert.equal(JSON.stringify(await f.store.initialize()), before);
  }
  assert.equal(notified, 0);
  const patched = await f.games.update(original.id, { venue: "Existing patch caller" });
  assert.equal(patched.name, original.name); assert.equal(patched.venue, "Existing patch caller");
  const raw = await f.store.read("tournamentGames", original.id);
  assert.equal(patched.revision, JSON.stringify(raw));
  assert(!Object.hasOwn(raw, "revision"));
});

test("current editor revision preserves organizer reassignment confirmation and rejects a stale retry", async () => {
  const f = await fixture(), original = await f.games.create({ ...draft, primaryOrganizerId: f.a.id, visibility: "published" });
  await assert.rejects(() => f.games.update(original.id, { primaryOrganizerId: f.b.id }, { expected: original }), code("REASSIGNMENT_CONFIRMATION_REQUIRED"));
  const reassigned = await f.games.update(original.id, { primaryOrganizerId: f.b.id }, { expected: original, ...confirmation(f.a.id) });
  assert.equal(reassigned.primaryOrganizerId, f.b.id);
  const before = JSON.stringify(await f.store.initialize());
  await assert.rejects(() => f.games.update(original.id, { primaryOrganizerId: f.a.id }, { expected: original, ...confirmation(f.b.id) }), code("GAME_CHANGED"));
  assert.equal(JSON.stringify(await f.store.initialize()), before);
});

test("assigned-game routes match one complete ID and reject malformed or extra path segments", () => {
  assert.equal(organizerRouteInfo("/organizer/games/mlbb-2026").gameId, "mlbb-2026");
  assert.equal(organizerRouteInfo("/organizer/games/mlbb-2026%3Ademo").gameId, "mlbb-2026:demo");
  for (const route of ["/organizer/games", "/organizer/games/id/edit", "/organizer/games/%E0%A4%A", "/organizer/games/id%2Fother"]) {
    assert.equal(organizerRouteInfo(route).gameId, undefined);
  }
});
