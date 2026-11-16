import test from "node:test";
import assert from "node:assert/strict";
import { createDemoStore } from "../src/services/demoStore.js";
import { createOrganizerAccounts, filterOrganizers } from "../src/features/organizers/accounts.js";
import { createOrganizerSession, ORGANIZER_SESSION_KEY } from "../src/features/organizers/session.js";
import { organizerRouteInfo } from "../src/features/organizers/navigation.js";
import { DEMO_SESSION_KEY, readDemoSession } from "../src/features/admin/session.js";

const input = { displayName: "Sample Organizer", username: "organizer1", password: "organizer123" };
const code = expected => error => error.code === expected;
function fixture() {
  let data = null, fail = false;
  const adapter = { async load() { return structuredClone(data); }, async save(next) { if (fail) throw Error("Failed save"); data = structuredClone(next); } };
  const store = createDemoStore(adapter), accounts = createOrganizerAccounts(store), values = new Map();
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
  return { store, accounts, storage, session: createOrganizerSession(accounts, () => storage), adapter, failWrites: () => { fail = true; } };
}

test("separate account factories cannot persist duplicate creates or renames on one store", async () => {
  const f = fixture(), other = createOrganizerAccounts(f.store);
  const attempts = await Promise.allSettled([f.accounts.create(input), other.create(input)]);
  assert.equal(attempts.filter(result => result.status === "fulfilled").length, 1);
  assert.equal(attempts.find(result => result.status === "rejected").reason.code, "DUPLICATE_USERNAME");
  const one = (await f.accounts.list())[0];
  const two = await other.create({ ...input, username: "organizer2" });
  const renames = await Promise.allSettled([
    f.accounts.update(one.id, { displayName: "First", username: "shared-name" }),
    other.update(two.id, { displayName: "Second", username: "shared-name" }),
  ]);
  assert.equal(renames.filter(result => result.status === "fulfilled").length, 1);
  assert.equal(renames.find(result => result.status === "rejected").reason.code, "DUPLICATE_USERNAME");
  assert.equal((await f.accounts.list()).length, 2);
  const before = JSON.stringify(await f.store.initialize());
  await assert.rejects(() => other.update("missing", { displayName: "Missing", username: "unused-name" }), code("NOT_FOUND"));
  assert.equal(JSON.stringify(await f.store.initialize()), before);
});

test("organizer creation uses the D1a users collection and returns no password fields", async () => {
  const f = fixture(), account = await f.accounts.create(input);
  assert.equal(account.role, "organizer"); assert.equal(account.active, true);
  assert.equal(account.displayName, "Sample Organizer"); assert.equal(account.username, "organizer1");
  assert.match(account.id, /^[a-f0-9-]{36}$/);
  assert(!JSON.stringify(account).includes("organizer123"));
  const reopened = createOrganizerAccounts(createDemoStore(f.adapter));
  assert.deepEqual(await reopened.list(), [account]);
  assert.equal((await f.store.read("users", account.id)).demoPassword, "organizer123");
  assert.equal((await f.store.read("tournamentGames")).length, 12);
});

test("case-insensitive usernames remain unique during create, edit and concurrent requests", async () => {
  const f = fixture(); await f.accounts.create({ ...input, username: " Organizer1 " });
  await assert.rejects(() => f.accounts.create({ ...input, username: "ORGANIZER1" }), code("DUPLICATE_USERNAME"));
  const two = await f.accounts.create({ ...input, username: "organizer2" });
  await assert.rejects(() => f.accounts.update(two.id, { displayName: "Other", username: "organizer1" }), code("DUPLICATE_USERNAME"));
  const results = await Promise.allSettled([1, 2].map(() => f.accounts.create({ ...input, username: "parallel" })));
  assert.equal(results.filter(result => result.status === "fulfilled").length, 1);
  assert.equal((await f.accounts.list()).length, 3);
});

test("input validation rejects reserved usernames, invalid details and caller-owned roles", async () => {
  const f = fixture();
  for (const fields of [null, {}, { ...input, displayName: " " }, { ...input, username: "admin" }, { ...input, username: "a b" }, { ...input, password: "x" }, { ...input, role: "admin" }, { ...input, active: false }]) {
    await assert.rejects(() => f.accounts.create(fields), code("INVALID_ACCOUNT"));
  }
  assert.deepEqual(await f.accounts.list(), []);
});

test("editing preserves identity and status; blank password keeps the existing demo credential", async () => {
  const f = fixture(), one = await f.accounts.create(input);
  const edited = await f.accounts.update(one.id, { displayName: "Edited Organizer", username: "renamed", password: "" });
  assert.equal(edited.id, one.id); assert.equal(edited.createdAt, one.createdAt); assert.equal(edited.active, true);
  assert.equal((await f.accounts.authenticate(" RENAMED ", "organizer123")).displayName, "Edited Organizer");
  await assert.rejects(() => f.accounts.authenticate("organizer1", "organizer123"), code("INVALID_CREDENTIALS"));
  await f.accounts.update(one.id, { displayName: "Edited Organizer", username: "renamed", password: "changed-demo" });
  await assert.rejects(() => f.accounts.authenticate("renamed", "organizer123"), code("INVALID_CREDENTIALS"));
  assert.equal((await f.accounts.authenticate("renamed", "changed-demo")).id, one.id);
  await assert.rejects(() => f.accounts.update(one.id, { ...input, role: "admin" }), code("INVALID_ACCOUNT"));
});

test("deactivation requires explicit confirmation and prevents login until reactivated", async () => {
  const f = fixture(), one = await f.accounts.create(input);
  for (const options of [undefined, {}, { confirmed: false }, { confirmed: "true" }]) {
    await assert.rejects(() => f.accounts.setActive(one.id, false, options), code("CONFIRMATION_REQUIRED"));
    assert.equal((await f.accounts.get(one.id)).active, true);
  }
  await f.accounts.setActive(one.id, false, { confirmed: true });
  await assert.rejects(() => f.accounts.authenticate("organizer1", "organizer123"), code("ACCOUNT_INACTIVE"));
  await f.accounts.setActive(one.id, true);
  assert.equal((await f.accounts.authenticate("organizer1", "organizer123")).id, one.id);
});

test("search and status filters combine without exposing demo passwords", async () => {
  const f = fixture(), one = await f.accounts.create(input);
  await f.accounts.create({ ...input, displayName: "Second Person", username: "second" });
  await f.accounts.setActive(one.id, false, { confirmed: true });
  const rows = await f.accounts.list();
  assert.equal(filterOrganizers(rows, " SAMPLE ", "inactive")[0].id, one.id);
  assert.equal(filterOrganizers(rows, "second", "active").length, 1);
  assert.deepEqual(filterOrganizers(rows, "sample", "active"), []);
  assert(!JSON.stringify(rows).includes("organizer123"));
});

test("failed persistence emits no change event and leaves existing organizer data unchanged", async () => {
  const f = fixture(), one = await f.accounts.create(input); let notifications = 0;
  const stop = f.accounts.subscribe(() => { notifications++; });
  await f.accounts.update(one.id, { ...input, displayName: "Saved" });
  assert.equal(notifications, 1); f.failWrites();
  await assert.rejects(() => f.accounts.setActive(one.id, false, { confirmed: true }), /Failed save/);
  assert.equal(notifications, 1); assert.equal((await f.accounts.get(one.id)).active, true);
  assert.equal((await f.accounts.get(one.id)).displayName, "Saved"); stop();
});

test("wrong, missing and disabled organizer credentials never create a session", async () => {
  const f = fixture(), one = await f.accounts.create(input);
  for (const credentials of [["", ""], ["organizer1", "wrong"], ["admin", "admin123"]]) {
    await assert.rejects(() => f.session.login(...credentials), code("INVALID_CREDENTIALS"));
    assert.equal(f.storage.getItem(ORGANIZER_SESSION_KEY), null);
  }
  await f.accounts.setActive(one.id, false, { confirmed: true });
  await assert.rejects(() => f.session.login("organizer1", "organizer123"), code("ACCOUNT_INACTIVE"));
  assert.equal(await f.session.resume(), null);
});

test("organizer sessions survive fresh service instances and contain only role and account ID", async () => {
  const f = fixture(), one = await f.accounts.create(input);
  await f.session.login("organizer1", "organizer123");
  assert.deepEqual(JSON.parse(f.storage.getItem(ORGANIZER_SESSION_KEY)), { role: "organizer", id: one.id });
  const restarted = createOrganizerSession(f.accounts, () => f.storage);
  assert.equal((await restarted.resume()).id, one.id);
  f.session.logout(); assert.equal(await restarted.resume(), null);
});

test("Admin and organizer markers never substitute for each other's session", async () => {
  const f = fixture(); await f.accounts.create(input);
  f.storage.setItem(DEMO_SESSION_KEY, "active"); assert.equal(await f.session.resume(), null);
  f.storage.removeItem(DEMO_SESSION_KEY); await f.session.login("organizer1", "organizer123");
  assert.equal(readDemoSession(f.storage), false);
  f.storage.setItem(DEMO_SESSION_KEY, "active"); f.session.logout(); assert.equal(readDemoSession(f.storage), true);
  for (const marker of ["active", "bad-json", JSON.stringify({ role: "admin", id: "organizer1" })]) {
    f.storage.setItem(ORGANIZER_SESSION_KEY, marker);
    assert.equal(await createOrganizerSession(f.accounts, () => f.storage).resume(), null);
  }
});

test("session resume rejects deleted or deactivated accounts and never restores them on reactivation", async () => {
  const f = fixture(), one = await f.accounts.create(input); await f.session.login("organizer1", "organizer123");
  await f.accounts.setActive(one.id, false, { confirmed: true }); assert.equal(await f.session.resume(), null);
  await f.accounts.setActive(one.id, true); assert.equal(await f.session.resume(), null);
  await f.session.login("organizer1", "organizer123"); await f.store.remove("users", one.id);
  assert.equal(await f.session.resume(), null);
});

test("blocked session storage and corrupt account data fail closed", async () => {
  const f = fixture(), one = await f.accounts.create(input);
  const blocked = createOrganizerSession(f.accounts, () => { throw Error("Blocked"); });
  await assert.rejects(() => blocked.login("organizer1", "organizer123"), code("SESSION_UNAVAILABLE"));
  await assert.rejects(() => blocked.resume(), code("SESSION_UNAVAILABLE"));
  assert.doesNotThrow(() => blocked.logout());
  await f.session.login("organizer1", "organizer123");
  await f.store.update("users", one.id, { active: "yes" });
  await assert.rejects(() => f.session.resume(), code("INVALID_ACCOUNT"));
});

test("ambiguous stored usernames cannot authenticate whichever matching account appears first", async () => {
  const f = fixture(); await f.accounts.create(input);
  await f.store.create("users", { role: "organizer", active: true, displayName: "Conflicting stored account", username: "organizer1", demoPassword: "other-demo" });
  await assert.rejects(() => f.accounts.authenticate("organizer1", "organizer123"), code("INVALID_ACCOUNT"));
});

test("organizer route classification respects whole namespace boundaries", () => {
  assert.equal(organizerRouteInfo("/organizer/").path, "/organizer");
  assert.equal(organizerRouteInfo("/organizer-login").area, "login");
  assert.equal(organizerRouteInfo("/organizer/missing").label, "Page not found");
  for (const path of ["/organizers", "/organizer-login-extra", "/organizer-login/extra", "/admin", "/news"]) assert.equal(organizerRouteInfo(path), null);
});
