import test from "node:test";
import assert from "node:assert/strict";
import { createDemoStore } from "../src/services/demoStore.js";
import { createLocalStorageAdapter, DEMO_STORAGE_KEY } from "../src/services/localStorageAdapter.js";
import { createDemoSeed } from "../src/services/demoSeed.js";
import { createOrganizerAccounts } from "../src/features/organizers/accounts.js";
import { createTournamentGames } from "../src/features/tournaments/games.js";
import { createRegistrations } from "../src/features/registrations/registrations.js";

function lockManager() {
  let pending = Promise.resolve();
  return { request(name, operation) {
    assert.equal(name, DEMO_STORAGE_KEY);
    const result = pending.then(operation);
    pending = result.catch(() => {});
    return result;
  } };
}

test("independent browser stores preserve concurrent unrelated writes and enforce current-data checks", async () => {
  let bytes = JSON.stringify(createDemoSeed());
  const storage = { getItem: () => bytes, setItem: (key, value) => { bytes = value; } };
  const locks = lockManager();
  const store = () => createDemoStore(createLocalStorageAdapter(() => storage, () => locks));
  const a = store(), b = store();
  await Promise.all([a.create("news", { title: "Concurrent A" }), b.create("highlights", { title: "Concurrent B" })]);
  const data = await a.initialize();
  assert(data.collections.news.some(row => row.title === "Concurrent A"));
  assert(data.collections.highlights.some(row => row.title === "Concurrent B"));
  const reservation = data => {
    if (data.collections.highlights.some(row => row.slot === "final")) throw Error("Slot held");
    return { slot: "final" };
  };
  const attempts = await Promise.allSettled([a.create("highlights", reservation), b.create("highlights", reservation)]);
  assert.equal(attempts.filter(row => row.status === "fulfilled").length, 1);
  assert.equal(attempts.find(row => row.status === "rejected").reason.message, "Slot held");
  const accounts = [createOrganizerAccounts(a), createOrganizerAccounts(b)];
  const duplicate = await Promise.allSettled(accounts.map(service => service.create({ displayName: "Test", username: "same-user", password: "demo-only" })));
  assert.equal(duplicate.filter(row => row.status === "fulfilled").length, 1);
  assert.equal(duplicate.find(row => row.status === "rejected").reason.code, "DUPLICATE_USERNAME");
});

test("absent-data seeding is locked and failed writes release the lock for retry", async () => {
  let bytes = null, writes = 0, refuse = false;
  const storage = { getItem: () => bytes, setItem: (key, value) => { if (refuse) throw Error("Quota"); writes++; bytes = value; } };
  const locks = lockManager(), store = () => createDemoStore(createLocalStorageAdapter(() => storage, () => locks));
  const a = store(), b = store();
  await Promise.all([a.initialize(), b.initialize()]);
  assert.equal(writes, 1);
  const before = bytes; refuse = true;
  await assert.rejects(() => a.create("news", { title: "Refused" }), error => error.code === "WRITE_FAILED");
  assert.equal(bytes, before); refuse = false;
  await b.create("news", { title: "Retry after rejected lock callback" });
  assert((await a.read("news")).some(row => row.title === "Retry after rejected lock callback"));
});

test("independent registration stores cannot both claim the final available team slot", async () => {
  let bytes = JSON.stringify(createDemoSeed());
  const storage = { getItem: () => bytes, setItem: (key, value) => { bytes = value; } }, locks = lockManager();
  const makeStore = () => createDemoStore(createLocalStorageAdapter(() => storage, () => locks));
  const a = makeStore(), b = makeStore();
  const organizer = await createOrganizerAccounts(a).create({ displayName: "Slot test", username: "slot-test", password: "demo-only" });
  await createTournamentGames(a).update("mlbb-2026", { primaryOrganizerId: organizer.id, visibility: "published", capacity: 1 });
  const submission = prefix => ({ teamName: `Team ${prefix}`, email: "demo@gmail.com", logo: { name: "test.png", type: "image/png", size: 100 },
    players: Array.from({ length: 5 }, (_, i) => ({ name: `Player ${i}`, gameId: `${prefix}-${i}`, zone: "1234", birthDate: "", jersey: "" })) });
  const attempts = await Promise.allSettled([
    createRegistrations(a).submit("mlbb-2026", submission("a")),
    createRegistrations(b).submit("mlbb-2026", submission("b")),
  ]);
  assert.equal(attempts.filter(result => result.status === "fulfilled").length, 1);
  assert.equal(attempts.find(result => result.status === "rejected").reason.code, "REGISTRATION_FULL");
  assert.equal((await a.read("registrations")).length, 1);
});

test("unsupported lock capability permits existing reads but refuses writes and absent-data seeding", async () => {
  let bytes = JSON.stringify(createDemoSeed());
  const storage = { getItem: () => bytes, setItem() { assert.fail("Must not write unlocked"); } };
  const store = createDemoStore(createLocalStorageAdapter(() => storage, () => undefined));
  assert.equal((await store.read("gameTypes")).length, 4);
  const before = bytes;
  for (const operation of [
    () => store.create("news", { title: "No" }),
    () => store.update("news", "new-season", { title: "No" }),
    () => store.remove("news", "new-season"),
    () => store.reset({ confirmed: true }),
  ]) await assert.rejects(operation, error => error.code === "LOCK_UNAVAILABLE");
  assert.equal(bytes, before); bytes = null;
  await assert.rejects(() => store.initialize(), error => error.code === "LOCK_UNAVAILABLE");
});

test("denied lock requests never mutate and remain retryable without masking domain errors", async () => {
  let bytes = JSON.stringify(createDemoSeed()), denied = true;
  const storage = { getItem: () => bytes, setItem: (key, value) => { bytes = value; } };
  const locks = { request(name, operation) { if (denied) return Promise.reject(Error("Denied")); return operation(); } };
  const store = createDemoStore(createLocalStorageAdapter(() => storage, () => locks)), before = bytes;
  await assert.rejects(() => store.create("news", { title: "Denied" }), error => error.code === "LOCK_UNAVAILABLE");
  assert.equal(bytes, before); denied = false;
  await assert.rejects(() => store.update("news", "missing", { title: "Missing" }), error => error.code === "NOT_FOUND");
  const saved = await store.create("news", { title: "After permission recovery" });
  assert.equal(saved.title, "After permission recovery");
});
