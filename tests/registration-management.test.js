import test from "node:test";
import assert from "node:assert/strict";
import { createDemoStore } from "../src/services/demoStore.js";
import { createOrganizerAccounts } from "../src/features/organizers/accounts.js";
import { createTournamentGames } from "../src/features/tournaments/games.js";
import { createRegistrations } from "../src/features/registrations/registrations.js";

const code = expected => error => error.code === expected;
const admin = { role: "admin" };
const submission = (name = "Demo team", prefix = "p") => ({ teamName: name, email: "demo@gmail.com",
  logo: { name: "demo.png", type: "image/png", size: 100 },
  players: Array.from({ length: 5 }, (_, i) => ({ name: `Player ${i}`, gameId: `${prefix}${i}`, zone: "1234", birthDate: "", jersey: "" })) });
async function fixture() {
  let saved = null, fail = false, clock = "2026-11-13T12:00:00.000Z";
  const adapter = { async load() { return structuredClone(saved); }, async save(data) { if (fail) throw Error("Write refused"); saved = structuredClone(data); } };
  const store = createDemoStore(adapter), accounts = createOrganizerAccounts(store), games = createTournamentGames(store);
  const a = await accounts.create({ displayName: "Alpha", username: "alpha", password: "demo-only" });
  const b = await accounts.create({ displayName: "Beta", username: "beta", password: "demo-only" });
  const game = await games.update("mlbb-2026", { visibility: "published", primaryOrganizerId: a.id });
  const registrations = createRegistrations(store, { now: () => clock });
  return { store, accounts, games, a, b, game, registrations, adapter,
    actor: { role: "organizer", id: a.id }, other: { role: "organizer", id: b.id },
    failWrites: () => { fail = true; }, time: value => { clock = value; } };
}

test("valid public submission persists metadata and roster through a fresh adapter instance", async () => {
  const f = await fixture(), before = await f.store.initialize();
  const row = await f.registrations.submit(f.game.id, submission());
  assert(row.id); assert.equal(row.tournamentGameId, f.game.id); assert.equal(row.status, "Pending");
  assert.equal(row.submittedAt, "2026-11-13T12:00:00.000Z"); assert.equal(row.reviewedAt, null);
  assert.equal(row.players.length, 5); assert.equal(row.logo.name, "demo.png");
  const resumed = createRegistrations(createDemoStore(f.adapter));
  assert.deepEqual((await resumed.queue(admin)).registrations[0], (await f.registrations.queue(admin)).registrations[0]);
  const after = await f.store.initialize();
  for (const key of Object.keys(before.collections).filter(key => key !== "registrations")) assert.deepEqual(after.collections[key], before.collections[key]);
});

test("invalid form data never saves and raw caller objects are captured defensively", async () => {
  const f = await fixture(), before = await f.store.initialize();
  for (const patch of [{ email: "bad@example.org" }, { teamName: " " }, { players: [] }, { players: null }, { logo: null }, { status: "Approved" }, { id: "caller-id" }]) {
    await assert.rejects(() => f.registrations.submit(f.game.id, { ...submission(), ...patch }), code("INVALID_REGISTRATION"));
  }
  assert.deepEqual(await f.store.initialize(), before);
  const input = submission(); const saving = f.registrations.submit(f.game.id, input); input.teamName = "Tampered";
  assert.equal((await saving).teamName, "Demo team");
});

test("active team names and esports identities cannot register twice, including concurrent requests", async () => {
  const f = await fixture(); await f.registrations.submit(f.game.id, submission("  Demo   Team  "));
  await assert.rejects(() => f.registrations.submit(f.game.id, submission("demo team", "other")), code("DUPLICATE_REGISTRATION"));
  await assert.rejects(() => f.registrations.submit(f.game.id, submission("Other team")), code("DUPLICATE_REGISTRATION"));
  const outcomes = await Promise.allSettled([f.registrations.submit(f.game.id, submission("Race", "r")), f.registrations.submit(f.game.id, submission("RACE", "s"))]);
  assert.equal(outcomes.filter(row => row.status === "fulfilled").length, 1);
  assert.equal((await f.registrations.queue(admin)).registrations.length, 2);
});

test("only valid published open free competitions accept submissions", async () => {
  const f = await fixture();
  for (const id of ["missing", "codm-2026", "basketball-2026"]) await assert.rejects(() => f.registrations.submit(id, submission()), code("REGISTRATION_UNAVAILABLE"));
  await f.games.update(f.game.id, { status: "Completed" });
  await assert.rejects(() => f.registrations.submit(f.game.id, submission()), code("REGISTRATION_UNAVAILABLE"));
  await f.games.update(f.game.id, { status: "Registration open" });
  await f.store.update("users", f.a.id, { active: false });
  await assert.rejects(() => f.registrations.submit(f.game.id, submission()), code("REGISTRATION_UNAVAILABLE"));
});

test("pending and approved hold slots, rejection releases capacity and duplicate identities", async () => {
  const f = await fixture(); await f.games.update(f.game.id, { capacity: 1 });
  const one = await f.registrations.submit(f.game.id, submission());
  assert.equal((await f.registrations.publicGame(f.game.id)).settings.remaining, 0);
  await assert.rejects(() => f.registrations.submit(f.game.id, submission("Other", "o")), code("REGISTRATION_FULL"));
  await f.registrations.review(f.actor, one.id, "Rejected", "Incomplete test details");
  assert.equal((await f.registrations.publicGame(f.game.id)).settings.remaining, 1);
  const replacement = await f.registrations.submit(f.game.id, submission());
  await f.registrations.review(admin, replacement.id, "Approved");
  const queue = await f.registrations.queue(admin);
  assert.equal(queue.totals.Approved, 1); assert.equal(queue.totals.Rejected, 1); assert.equal(queue.totals.Pending, 0);
  await assert.rejects(() => f.registrations.submit(f.game.id, submission("Next", "n")), code("REGISTRATION_FULL"));
});

test("registration windows and capacity configuration are validated and enforced", async () => {
  const f = await fixture();
  for (const patch of [{ capacity: 0 }, { capacity: null }, { capacity: 1.5 }, { registrationOpensAt: "bad" }, { registrationOpensAt: "2026-02-30T00:00:00.000Z" }, { registrationOpensAt: "2026-11-15T00:00:00.000Z", registrationClosesAt: "2026-11-14T00:00:00.000Z" }]) {
    await assert.rejects(() => f.games.update(f.game.id, patch), code("INVALID_GAME"));
  }
  await f.games.update(f.game.id, { capacity: 2, registrationOpensAt: "2026-11-14T00:00:00.000Z", registrationClosesAt: "2026-11-16T00:00:00.000Z" });
  await assert.rejects(() => f.registrations.submit(f.game.id, submission()), code("REGISTRATION_UNAVAILABLE"));
  f.time("2026-11-14T00:00:00.000Z"); await f.registrations.submit(f.game.id, submission());
  f.time("2026-11-16T00:00:00.000Z"); await assert.rejects(() => f.registrations.submit(f.game.id, submission("Late", "l")), code("REGISTRATION_UNAVAILABLE"));
});

test("organizer reads and review are scoped to current active ownership; Admin sees all", async () => {
  const f = await fixture(), row = await f.registrations.submit(f.game.id, submission());
  assert.equal((await f.registrations.queue(f.actor, { gameId: f.game.id })).registrations.length, 1);
  assert.equal((await f.registrations.queue(f.other)).registrations.length, 0);
  await assert.rejects(() => f.registrations.queue(f.other, { gameId: f.game.id }), code("ACCESS_DENIED"));
  await assert.rejects(() => f.registrations.review(f.other, row.id, "Approved"), code("ACCESS_DENIED"));
  await f.games.update(f.game.id, { primaryOrganizerId: f.b.id }, { confirmedReassignment: true, expectedOrganizerId: f.a.id });
  await assert.rejects(() => f.registrations.review(f.actor, row.id, "Approved"), code("ACCESS_DENIED"));
  await f.registrations.review(f.other, row.id, "Approved");
  assert.equal((await f.registrations.queue(admin, { organizerId: f.b.id, status: "Approved" })).registrations.length, 1);
  assert.equal((await f.registrations.queue(admin, { organizerId: f.a.id })).registrations.length, 0);
  await assert.rejects(() => f.registrations.queue({ role: "visitor" }), code("ACCESS_DENIED"));
});

test("review timestamps, optional reasons and terminal status transitions cannot be forged", async () => {
  const f = await fixture(), row = await f.registrations.submit(f.game.id, submission());
  for (const [status, reason] of [["Pending", ""], ["Waitlisted", ""], ["Rejected", "x".repeat(501)], ["Approved", {}]]) {
    await assert.rejects(() => f.registrations.review(admin, row.id, status, reason), code("INVALID_REVIEW"));
  }
  f.time("2026-11-14T13:00:00.000Z");
  const reviewed = await f.registrations.review(f.actor, row.id, "Rejected", "  Demo reason  ");
  assert.equal(reviewed.reviewedAt, "2026-11-14T13:00:00.000Z"); assert.deepEqual(reviewed.reviewedBy, f.actor);
  assert.equal(reviewed.rejectionReason, "Demo reason"); assert.equal(reviewed.submittedAt, row.submittedAt);
  assert.equal(reviewed.id, row.id); assert.equal(reviewed.createdAt, row.createdAt);
  await assert.rejects(() => f.registrations.review(admin, row.id, "Approved"), code("INVALID_TRANSITION"));
});

test("queued review rechecks assignment and failed writes never announce success", async () => {
  const f = await fixture(), row = await f.registrations.submit(f.game.id, submission());
  const reassign = f.games.update(f.game.id, { primaryOrganizerId: f.b.id }, { confirmedReassignment: true, expectedOrganizerId: f.a.id });
  const review = f.registrations.review(f.actor, row.id, "Approved");
  await reassign; await assert.rejects(() => review, code("ACCESS_DENIED"));
  const before = await f.store.initialize(); let notifications = 0; f.registrations.subscribe(() => notifications++); f.failWrites();
  await assert.rejects(() => f.registrations.review(admin, row.id, "Approved"));
  await assert.rejects(() => f.registrations.submit(f.game.id, submission("Another", "o")));
  assert.equal(notifications, 0); assert.deepEqual(await f.store.initialize(), before);
});

test("public projections do not expose registration contacts and malformed saved submissions fail safely", async () => {
  const f = await fixture(); await f.registrations.submit(f.game.id, submission());
  const published = JSON.stringify(await f.registrations.publicGames());
  assert(!published.includes("demo@gmail.com")); assert(!published.includes("demo-only"));
  await f.store.create("registrations", { tournamentGameId: f.game.id, status: "Approved" });
  const before = await f.store.initialize();
  await assert.rejects(() => f.registrations.submit(f.game.id, submission("Other", "o")), code("INVALID_REGISTRATION"));
  assert.deepEqual(await f.store.initialize(), before);
});

test("one remaining slot admits exactly one queued submission and identities remain game-scoped", async () => {
  const f = await fixture(); await f.games.update(f.game.id, { capacity: 1 });
  const outcomes = await Promise.allSettled([f.registrations.submit(f.game.id, submission("First", "f")), f.registrations.submit(f.game.id, submission("Second", "s"))]);
  assert.equal(outcomes.filter(row => row.status === "fulfilled").length, 1);
  assert.equal(outcomes.find(row => row.status === "rejected").reason.code, "REGISTRATION_FULL");
  const first = outcomes.find(row => row.status === "fulfilled").value;
  const other = await f.games.create({ name: "Another competition", seasonId: "season-2026", gameTypeId: "mlbb", status: "Registration open", visibility: "published", primaryOrganizerId: f.a.id });
  await f.registrations.submit(other.id, { teamName: first.teamName, email: first.email, players: first.players, logo: first.logo });
  assert.equal((await f.registrations.queue(admin)).registrations.length, 2);
});
