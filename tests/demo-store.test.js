import test from "node:test";
import assert from "node:assert/strict";
import { createDemoStore } from "../src/services/demoStore.js";
import { createLocalStorageAdapter, DEMO_STORAGE_KEY } from "../src/services/localStorageAdapter.js";
import { createDemoSeed } from "../src/services/demoSeed.js";
import { validateDemoData } from "../src/services/demoData.js";

const stamp = "2026-11-13T12:00:00.000Z";
const testLocks = { request: (name, operation) => operation() };
function browserStorage() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
  };
}
function setup(storage = browserStorage(), options = {}) {
  const adapter = createLocalStorageAdapter(() => storage, () => testLocks);
  return { storage, adapter, store: createDemoStore(adapter, options) };
}
const code = expected => error => error.code === expected;

test("seed gives repeated fixture teams and matches distinct game-scoped identities", () => {
  const seed = createDemoSeed();
  assert.deepEqual(seed, createDemoSeed());
  validateDemoData(seed);
  const c = seed.collections;
  assert.equal(c.gameTypes.length, 4);
  assert.equal(c.seasons.length, 3);
  assert.equal(c.tournamentGames.length, 12);
  assert.equal(c.teams.length, 48);
  assert.equal(c.matches.length, 60);
  assert.equal(c.news.length, 3);
  for (const rows of Object.values(c)) assert.equal(new Set(rows.map(row => row.id)).size, rows.length);
  const game = c.tournamentGames.find(row => row.id === "mlbb-2026");
  assert.equal(game.seasonId, "season-2026");
  assert.equal(game.gameTypeId, "mlbb");
  assert.equal(game.legacyId, "2026");
  assert.equal(game.visibility, "draft");
  assert.equal(game.primaryOrganizerId, null);
  const match = c.matches.find(row => row.id === "mlbb-2026:u1");
  assert.equal(match.homeTeamId, "mlbb-2026:raiders");
  assert.equal(match.awayTeamId, "mlbb-2026:eastside");
  assert.deepEqual(match.score, [2, 1]);
  for (const match of c.matches) {
    assert(c.tournamentGames.some(game => game.id === match.tournamentGameId));
    for (const id of [match.homeTeamId, match.awayTeamId]) {
      assert(c.teams.some(team => team.id === id && team.tournamentGameId === match.tournamentGameId));
    }
  }
  for (const name of ["users", "registrations", "teamMembers", "highlights", "activityEvents"]) assert.deepEqual(c[name], []);
  seed.collections.gameTypes[0].mark[0] = "Changed";
  assert.deepEqual(createDemoSeed().collections.gameTypes[0].mark, ["ML", "BB"]);
});

test("construction is lazy and initialization seeds only an absent key", async () => {
  let access = 0;
  const storage = browserStorage();
  const store = createDemoStore(createLocalStorageAdapter(() => { access++; return storage; }, () => testLocks));
  assert.equal(access, 0);
  await store.initialize();
  await store.update("gameTypes", "mlbb", { name: "Edited locally" });
  const bytes = storage.getItem(DEMO_STORAGE_KEY);
  const reopened = setup(storage).store;
  await reopened.initialize();
  assert.equal((await reopened.read("gameTypes", "mlbb")).name, "Edited locally");
  assert.equal(storage.getItem(DEMO_STORAGE_KEY), bytes);
});

test("CRUD persists stable IDs, timestamps and defensive copies across adapter instances", async () => {
  const f = setup(undefined, { now: () => stamp });
  const fields = { title: "Demo only", details: { tags: ["sample"] } };
  const created = await f.store.create("news", fields);
  assert.match(created.id, /^[a-f0-9-]{36}$/);
  assert.equal(created.createdAt, stamp);
  assert.equal(created.updatedAt, stamp);
  fields.details.tags.push("caller mutation");
  created.details.tags.push("result mutation");
  const reopened = setup(f.storage, { now: () => "2026-11-14T12:00:00.000Z" }).store;
  assert.deepEqual((await reopened.read("news", created.id)).details.tags, ["sample"]);
  const updated = await reopened.update("news", created.id, { title: "Edited" });
  assert.equal(updated.id, created.id);
  assert.equal(updated.createdAt, stamp);
  assert.equal(updated.updatedAt, "2026-11-14T12:00:00.000Z");
  assert.equal((await f.store.read("news", created.id)).title, "Edited");
  assert.equal((await reopened.remove("news", created.id)).id, created.id);
  await assert.rejects(() => f.store.read("news", created.id), code("NOT_FOUND"));
});

test("an asynchronous memory adapter replaces browser storage without changing CRUD callers", async () => {
  let saved = null;
  const adapter = {
    async load() { await Promise.resolve(); return structuredClone(saved); },
    async save(data) { await Promise.resolve(); saved = structuredClone(data); },
  };
  const store = createDemoStore(adapter);
  const [one, two] = await Promise.all([
    store.create("news", { title: "One" }), store.create("news", { title: "Two" }),
  ]);
  const reopened = createDemoStore(adapter);
  assert.equal((await reopened.read("news")).length, 5);
  assert.notEqual(one.id, two.id);
  await reopened.update("news", one.id, { title: "Updated" });
  assert.equal((await store.read("news", one.id)).title, "Updated");
  await reopened.remove("news", two.id);
  assert.equal((await store.read("news")).length, 4);
});

test("malformed and incompatible stored data is preserved, never treated as absent", async () => {
  for (const value of ["{broken", "null", "", JSON.stringify({ schemaVersion: 99 }), JSON.stringify({ schemaVersion: 1, collections: {} })]) {
    const f = setup(); f.storage.setItem(DEMO_STORAGE_KEY, value);
    await assert.rejects(() => f.store.initialize(), error => ["INVALID_DATA", "UNSUPPORTED_VERSION"].includes(error.code));
    await assert.rejects(() => f.store.create("news", { title: "Cannot replace corruption" }));
    assert.equal(f.storage.getItem(DEMO_STORAGE_KEY), value);
  }
});

test("blocked access, failed reads and quota failures reject without a successful in-memory fallback", async () => {
  const blocked = createDemoStore(createLocalStorageAdapter(() => { throw Error("Blocked"); }));
  await assert.rejects(() => blocked.initialize(), code("STORAGE_UNAVAILABLE"));
  const unreadable = setup({ getItem() { throw Error("Read denied"); }, setItem() { assert.fail("Must not seed"); } });
  await assert.rejects(() => unreadable.store.initialize(), code("STORAGE_UNAVAILABLE"));
  const f = setup(); await f.store.initialize();
  const bytes = f.storage.getItem(DEMO_STORAGE_KEY), write = f.storage.setItem;
  f.storage.setItem = () => { throw Error("Quota exceeded"); };
  for (const operation of [
    () => f.store.create("news", { title: "Not saved" }),
    () => f.store.update("news", "new-season", { title: "Not saved" }),
    () => f.store.remove("news", "new-season"),
    () => f.store.reset({ confirmed: true }),
  ]) await assert.rejects(operation, code("WRITE_FAILED"));
  assert.equal(f.storage.getItem(DEMO_STORAGE_KEY), bytes);
  f.storage.setItem = write;
  assert.notEqual((await f.store.read("news", "new-season")).title, "Not saved");
  assert.equal((await f.store.create("news", { title: "Retry works" })).title, "Retry works");
});

test("reset needs literal confirmation and replaces only the owned demo document", async () => {
  const f = setup();
  f.storage.setItem("other-project", "Keep");
  f.storage.setItem("sk-tourna:admin-demo-session", "Keep this too");
  await f.store.update("gameTypes", "mlbb", { name: "Test edit" });
  const before = f.storage.getItem(DEMO_STORAGE_KEY);
  for (const options of [undefined, null, {}, { confirmed: false }, { confirmed: "true" }]) {
    await assert.rejects(() => f.store.reset(options), code("CONFIRMATION_REQUIRED"));
    assert.equal(f.storage.getItem(DEMO_STORAGE_KEY), before);
  }
  await f.store.reset({ confirmed: true });
  assert.equal((await f.store.read("gameTypes", "mlbb")).name, "Mobile Legends");
  assert.equal(f.storage.getItem("other-project"), "Keep");
  assert.equal(f.storage.getItem("sk-tourna:admin-demo-session"), "Keep this too");
  f.storage.setItem(DEMO_STORAGE_KEY, "broken");
  await assert.rejects(() => f.store.initialize());
  await f.store.reset({ confirmed: true });
  assert.equal((await f.store.read("gameTypes")).length, 4);
});

test("bad collections, immutable metadata, invalid JSON and missing records cannot change saved data", async () => {
  const f = setup(); await f.store.initialize();
  const before = f.storage.getItem(DEMO_STORAGE_KEY), cyclic = {}; cyclic.self = cyclic;
  for (const operation of [
    () => f.store.create("unknown", { name: "No" }),
    () => f.store.read("__proto__"),
    () => f.store.create("news", null),
    () => f.store.create("news", { id: "caller-id", title: "No" }),
    () => f.store.update("news", "new-season", { id: "changed" }),
    () => f.store.update("news", "new-season", { createdAt: stamp }),
    () => f.store.update("news", "new-season", { updatedAt: stamp }),
    ...[{ n: NaN }, { n: Infinity }, { missing: undefined }, { fn() {} }, { when: new Date() }, cyclic].map(fields => () => f.store.create("news", fields)),
    () => f.store.update("news", "missing", { title: "No" }),
    () => f.store.remove("news", "missing"),
  ]) await assert.rejects(operation);
  assert.equal(f.storage.getItem(DEMO_STORAGE_KEY), before);
});

test("duplicate generated identities are rejected without overwriting an existing record", async () => {
  const f = setup(undefined, { createId: () => "new-season" });
  await f.store.initialize(); const before = f.storage.getItem(DEMO_STORAGE_KEY);
  await assert.rejects(() => f.store.create("news", { title: "Collision" }), code("CONFLICT"));
  assert.equal(f.storage.getItem(DEMO_STORAGE_KEY), before);
});

test("complete-document validation rejects duplicate IDs and damaged metadata before persistence", async () => {
  for (const mutate of [
    data => data.collections.news.push(structuredClone(data.collections.news[0])),
    data => { data.collections.news[0].id = ""; },
    data => { data.collections.news[0].updatedAt = "not a date"; },
    data => { delete data.collections.news[0].createdAt; },
    data => { data.collections.news = {}; },
    data => { data.collections.surprise = []; },
  ]) {
    const f = setup(), data = createDemoSeed(); mutate(data);
    await assert.rejects(() => f.adapter.save(data), code("INVALID_DATA"));
    assert.equal(f.storage.getItem(DEMO_STORAGE_KEY), null);
  }
});
