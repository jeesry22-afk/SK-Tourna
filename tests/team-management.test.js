import test from "node:test";
import assert from "node:assert/strict";
import { createDemoStore } from "../src/services/demoStore.js";
import { createOrganizerAccounts } from "../src/features/organizers/accounts.js";
import { createTournamentGames } from "../src/features/tournaments/games.js";
import { createRegistrations } from "../src/features/registrations/registrations.js";
import { createTeams } from "../src/features/teams/teams.js";

const admin = { role: "admin" }, code = expected => error => error.code === expected;
const reviewed = { submittedAt: "2026-11-13T00:00:00.000Z", reviewedAt: "2026-11-13T01:00:00.000Z", reviewedBy: { role: "admin" }, rejectionReason: "" };
const input = (name = "Team Alpha", prefix = "a") => ({ teamName: name, email: "demo@gmail.com", logo: { name: "demo.png", type: "image/png", size: 100 },
  players: Array.from({ length: 5 }, (_, i) => ({ name: `Demo player ${i}`, gameId: `${prefix}${i}`, zone: "1234", birthDate: "", jersey: "" })) });
async function fixture() {
  let saved = null, fail = false;
  const adapter = { async load() { return structuredClone(saved); }, async save(data) { if (fail) throw Error("Write refused"); saved = structuredClone(data); } };
  const store = createDemoStore(adapter), accounts = createOrganizerAccounts(store), games = createTournamentGames(store), registrations = createRegistrations(store), teams = createTeams(store);
  const a = await accounts.create({ displayName: "Alpha", username: "alpha", password: "demo-only" });
  const b = await accounts.create({ displayName: "Beta", username: "beta", password: "demo-only" });
  await games.update("mlbb-2026", { visibility: "published", primaryOrganizerId: a.id });
  const registration = await registrations.submit("mlbb-2026", input()); await registrations.review(admin, registration.id, "Approved");
  return { store, adapter, games, registrations, teams, a, b, registration, actor: { role: "organizer", id: a.id }, other: { role: "organizer", id: b.id }, failWrites: () => { fail = true; } };
}
const save = (f, team, patch) => f.teams.update(f.actor, team.id, patch, { expected: team });

test("approved registration creates one stable linked team; repeated and simultaneous imports preserve edits and fixtures", async () => {
  const f = await fixture(), before = await f.store.initialize();
  const [one, two] = await Promise.all([f.teams.fromRegistration(f.actor, f.registration.id), f.teams.fromRegistration(f.actor, f.registration.id)]);
  assert.equal(one.id, two.id); assert.equal(one.registrationId, f.registration.id); assert.equal(one.tournamentGameId, "mlbb-2026");
  assert.equal(one.lineupStatus, "Draft"); assert.equal(one.players.length, 5); assert.equal(new Set(one.players.map(p => p.id)).size, 5);
  const edited = await save(f, one, { name: "Renamed", email: "edited@gmail.com", representativeName: "Demo captain" });
  assert.equal((await f.teams.fromRegistration(admin, f.registration.id)).name, "Renamed");
  const resumed = createTeams(createDemoStore(f.adapter)); assert.deepEqual(await resumed.get(admin, one.id), await f.teams.get(admin, one.id));
  assert.equal(edited.id, one.id); assert.equal(edited.createdAt, one.createdAt);
  const after = await f.store.initialize(); assert.deepEqual(after.collections.teams.slice(0, 48), before.collections.teams);
  for (const key of Object.keys(before.collections).filter(key => key !== "teams")) assert.deepEqual(after.collections[key], before.collections[key]);
});

test("pending/rejected sources cannot create teams; source rejection never cascades deletes or leaks public data", async () => {
  const f = await fixture(), pending = await f.registrations.submit("mlbb-2026", input("Pending team", "b"));
  await assert.rejects(() => f.teams.fromRegistration(admin, pending.id), code("SOURCE_NOT_APPROVED"));
  await f.registrations.review(admin, pending.id, "Rejected"); await assert.rejects(() => f.teams.fromRegistration(admin, pending.id), code("SOURCE_NOT_APPROVED"));
  const team = await f.teams.fromRegistration(admin, f.registration.id);
  await f.store.update("registrations", f.registration.id, { status: "Rejected" });
  assert.equal((await f.teams.get(admin, team.id)).registrationStatus, "Rejected");
  await assert.rejects(() => f.teams.update(admin, team.id, { name: "Changed" }, { expected: team }), code("SOURCE_NOT_APPROVED"));
  assert.equal((await f.store.read("teams", team.id)).name, team.name); assert.deepEqual(await f.teams.publicLineups("mlbb-2026"), []);
});

test("draft roster supports add/edit/remove with stable IDs and confirmed changes return to Draft", async () => {
  const f = await fixture(); let team = await f.teams.fromRegistration(f.actor, f.registration.id);
  team = await save(f, team, { players: [...team.players, { name: "Substitute", gameId: "sub", zone: "1234", birthDate: "", jersey: "" }] });
  const extra = team.players[5].id; assert(extra);
  team = await save(f, team, { players: team.players.map(p => p.id === extra ? { ...p, name: "Edited substitute" } : p), captainId: team.players[0].id });
  team = await f.teams.confirm(f.actor, team.id, { expected: team }); assert.equal(team.effectiveStatus, "Confirmed");
  team = await f.teams.update(f.actor, team.id, { players: team.players.filter(p => p.id !== extra) }, { expected: team, confirmedRemoval: true });
  assert.equal(team.lineupStatus, "Draft"); assert.equal(team.confirmedPlayers, 0); assert.equal(team.players[0].id, team.captainId);
  await assert.rejects(() => save(f, team, { players: team.players.slice(1) }), code("CONFIRMATION_REQUIRED"));
  team = await f.teams.update(f.actor, team.id, { players: team.players.slice(1), captainId: null }, { expected: team, confirmedRemoval: true });
  assert.equal(team.players.length, 4); assert.equal(team.captainId, null);
});

test("confirmation requires complete players, a captain and current configurable bounds", async () => {
  const f = await fixture(); let team = await f.teams.fromRegistration(f.actor, f.registration.id);
  await assert.rejects(() => f.teams.confirm(f.actor, team.id, { expected: team }), code("INVALID_LINEUP"));
  team = await save(f, team, { captainId: team.players[0].id, players: team.players.map((p, i) => i ? p : { ...p, gameId: "" }) });
  await assert.rejects(() => f.teams.confirm(f.actor, team.id, { expected: team }), code("INVALID_LINEUP"));
  team = await save(f, team, { players: team.players.map((p, i) => i ? p : { ...p, gameId: "a0" }) });
  await f.games.update("mlbb-2026", { minPlayers: 6, maxPlayers: 8 });
  team = await f.teams.get(f.actor, team.id); await assert.rejects(() => f.teams.confirm(f.actor, team.id, { expected: team }), code("INVALID_LINEUP"));
  team = await save(f, team, { players: [...team.players, { name: "Sixth", gameId: "six", zone: "1234", birthDate: "", jersey: "" }] });
  team = await f.teams.confirm(f.actor, team.id, { expected: team }); assert.equal(team.confirmedPlayers, 6);
  await f.games.update("mlbb-2026", { minPlayers: 7, maxPlayers: 8 });
  assert.equal((await f.teams.get(f.actor, team.id)).effectiveStatus, "Needs review");
  assert.deepEqual(await f.teams.publicLineups("mlbb-2026"), []);
});

test("duplicate esports identities span drafts, pending registrations and public submissions after roster edits", async () => {
  const f = await fixture(); let team = await f.teams.fromRegistration(f.actor, f.registration.id);
  await assert.rejects(() => save(f, team, { players: team.players.map((p, i) => i ? p : { ...p, gameId: "a1" }) }), code("DUPLICATE_PLAYER"));
  await f.registrations.submit("mlbb-2026", input("Other team", "b"));
  await assert.rejects(() => save(f, team, { players: team.players.map((p, i) => i ? p : { ...p, gameId: "b0" }) }), code("DUPLICATE_PLAYER"));
  team = await save(f, team, { players: team.players.map((p, i) => i ? p : { ...p, gameId: "new-id" }) });
  const incoming = input("Incoming", "c"); incoming.players[0].gameId = "new-id";
  await assert.rejects(() => f.registrations.submit("mlbb-2026", incoming), code("DUPLICATE_REGISTRATION"));
  incoming.players[0].gameId = "a0"; await f.registrations.submit("mlbb-2026", incoming);
});

test("ownership follows reassignment on all reads and writes and queued stale decisions are refused", async () => {
  const f = await fixture(), team = await f.teams.fromRegistration(f.actor, f.registration.id);
  for (const action of [() => f.teams.get(f.other, team.id), () => f.teams.fromRegistration(f.other, f.registration.id), () => f.teams.update(f.other, team.id, {}, { expected: team }), () => f.teams.confirm(f.other, team.id, { expected: team })]) await assert.rejects(action, code("ACCESS_DENIED"));
  assert.equal((await f.teams.list(f.other)).teams.length, 0);
  const reassign = f.games.update("mlbb-2026", { primaryOrganizerId: f.b.id }, { confirmedReassignment: true, expectedOrganizerId: f.a.id });
  const edit = save(f, team, { name: "Stale owner" }); await reassign; await assert.rejects(() => edit, code("ACCESS_DENIED"));
  assert.equal((await f.teams.list(admin, { organizerId: f.b.id })).teams.length, 1);
  await assert.rejects(() => f.teams.get({ role: "visitor" }, team.id), code("ACCESS_DENIED"));
});

test("changed approved sources require explicit reimport, preserving teams and stable relationships", async () => {
  const f = await fixture(); let team = await f.teams.fromRegistration(admin, f.registration.id);
  await f.store.update("registrations", f.registration.id, { teamName: "Source correction", email: "corrected@gmail.com" });
  team = await f.teams.get(admin, team.id); assert.equal(team.sourceChanged, true); assert.equal(team.name, "Team Alpha");
  await assert.rejects(() => f.teams.confirm(admin, team.id, { expected: team }), code("SOURCE_CHANGED"));
  await assert.rejects(() => f.teams.reimport(admin, team.id, { expected: team }), code("CONFIRMATION_REQUIRED"));
  const reset = await f.teams.reimport(admin, team.id, { expected: team, confirmedReplacement: true });
  assert.equal(reset.name, "Source correction"); assert.equal(reset.email, "corrected@gmail.com"); assert.equal(reset.id, team.id);
  assert.deepEqual(reset.players.map(p => p.id), team.players.map(p => p.id)); assert.equal(reset.sourceChanged, false);
});

test("public projections contain confirmed published lineups only and never private identities or contact", async () => {
  const f = await fixture(); let team = await f.teams.fromRegistration(admin, f.registration.id);
  assert.deepEqual(await f.teams.publicLineups("mlbb-2026"), []);
  team = await f.teams.update(admin, team.id, { captainId: team.players[0].id }, { expected: team });
  await f.teams.confirm(admin, team.id, { expected: team });
  const rows = await f.teams.publicLineups("mlbb-2026"); assert.equal(rows.length, 1); assert.equal(rows[0].players[0].name, "Demo player 0"); assert.equal(rows[0].players[0].captain, true);
  const json = JSON.stringify(rows); for (const privateValue of ["demo@gmail.com", "1234", '"gameId"', '"birthDate"', '"registrationId"']) assert(!json.includes(privateValue));
  await f.games.update("mlbb-2026", { visibility: "draft" }); assert.deepEqual(await f.teams.publicLineups("mlbb-2026"), []);
});

test("stale saves, immutable references and failed persistence preserve existing bytes", async () => {
  const f = await fixture(), team = await f.teams.fromRegistration(admin, f.registration.id);
  await f.teams.update(admin, team.id, { name: "New name" }, { expected: team });
  await assert.rejects(() => f.teams.update(admin, team.id, { email: "old@gmail.com" }, { expected: team }), code("TEAM_CHANGED"));
  const latest = await f.teams.get(admin, team.id);
  for (const patch of [{ registrationId: "other" }, { tournamentGameId: "other" }, { id: "other" }, { lineupStatus: "Confirmed" }]) await assert.rejects(() => f.teams.update(admin, team.id, patch, { expected: latest }), code("INVALID_TEAM"));
  const before = await f.store.initialize(); let notifications = 0; f.teams.subscribe(() => notifications++); f.failWrites();
  await assert.rejects(() => f.teams.update(admin, team.id, { name: "Unsaved" }, { expected: latest }));
  assert.equal(notifications, 0); assert.deepEqual(await f.store.initialize(), before);
});

test("basketball identity matches are flagged for review and birth dates remain private", async () => {
  const f = await fixture(); await f.games.update("basketball-2026", { visibility: "published", primaryOrganizerId: f.a.id });
  const body = input("Court team"); body.players = body.players.map((p, i) => ({ ...p, gameId: "", zone: "", birthDate: "2000-01-01", jersey: String(i + 1) }));
  const registration = await f.store.create("registrations", { ...body, ...reviewed, tournamentGameId: "basketball-2026", status: "Approved" });
  let team = await f.teams.fromRegistration(admin, registration.id);
  team = await f.teams.update(admin, team.id, { captainId: team.players[0].id, players: team.players.map((p, i) => i === 1 ? { ...p, name: team.players[0].name } : p) }, { expected: team });
  await assert.rejects(() => f.teams.confirm(admin, team.id, { expected: team }), code("POSSIBLE_DUPLICATE"));
  team = await f.teams.confirm(admin, team.id, { expected: team, reviewedDuplicateKeys: team.possibleDuplicates });
  assert.equal(team.effectiveStatus, "Confirmed"); const json = JSON.stringify(await f.teams.publicLineups("basketball-2026"));
  assert(json.includes('"jersey":"1"')); assert(!json.includes("2000-01-01"));
});

test("unknown or explicitly individual competitions do not receive team behavior", async () => {
  const f = await fixture(); await f.store.update("tournamentGames", "mlbb-2026", { participantType: "individual" });
  await assert.rejects(() => f.teams.fromRegistration(admin, f.registration.id), code("UNSUPPORTED_COMPETITION"));
});

test("older oversized approved rosters import as drafts so managers can correct them without changing the registration", async () => {
  const f = await fixture(); await f.games.update("mlbb-2026", { minPlayers: 2, maxPlayers: 3 });
  const source = await f.store.read("registrations", f.registration.id);
  let team = await f.teams.fromRegistration(admin, f.registration.id);
  assert.equal(team.players.length, 5); assert.equal(team.lineupStatus, "Draft");
  team = await f.teams.update(admin, team.id, { players: team.players.slice(0, 3), captainId: team.players[0].id }, { expected: team, confirmedRemoval: true });
  team = await f.teams.confirm(admin, team.id, { expected: team }); assert.equal(team.confirmedPlayers, 3);
  assert.deepEqual(await f.store.read("registrations", f.registration.id), source);
  assert.equal((await f.registrations.queue(admin)).registrations.length, 1);
  const next = input("New bounds", "b"); next.players = next.players.slice(0, 2);
  const saved = await f.registrations.submit("mlbb-2026", next); assert.deepEqual(saved.rosterRules, { minPlayers: 2, maxPlayers: 3 });
  await f.games.update("mlbb-2026", { minPlayers: 5, maxPlayers: 6 });
  assert.equal((await f.registrations.queue(admin)).registrations.length, 2);
});

test("basketball source reimport matches identical identities to distinct stable player IDs", async () => {
  const f = await fixture(); await f.games.update("basketball-2026", { primaryOrganizerId: f.a.id });
  const body = input("Court team"); body.players = body.players.map((p, i) => ({ ...p, name: i < 2 ? "Matching name" : p.name, gameId: "", zone: "", birthDate: "2000-01-01", jersey: String(i + 1) }));
  const registration = await f.store.create("registrations", { ...body, ...reviewed, tournamentGameId: "basketball-2026", status: "Approved" });
  const team = await f.teams.fromRegistration(admin, registration.id);
  await f.store.update("registrations", registration.id, { email: "changed@gmail.com" });
  const preview = await f.teams.get(admin, team.id);
  const reimported = await f.teams.reimport(admin, team.id, { expected: preview, confirmedReplacement: true });
  assert.deepEqual(reimported.players.map(player => player.id), team.players.map(player => player.id));
});

test("team names cannot collide with pending registrations and saved corruption cannot bypass identity checks", async () => {
  const f = await fixture(), team = await f.teams.fromRegistration(admin, f.registration.id);
  await f.registrations.submit("mlbb-2026", input("Pending name", "b"));
  await assert.rejects(() => f.teams.update(admin, team.id, { name: " PENDING NAME " }, { expected: team }), code("DUPLICATE_TEAM"));
  await f.store.update("teams", team.id, { players: null });
  const before = await f.store.initialize();
  await assert.rejects(() => f.registrations.submit("mlbb-2026", input("Next", "c")), code("INVALID_TEAM"));
  assert.deepEqual(await f.store.initialize(), before);
});

test("invalid roster configuration and lost/mismatched source references never overwrite linked records", async () => {
  const f = await fixture();
  for (const patch of [{ minPlayers: 0 }, { maxPlayers: 31 }, { minPlayers: 7, maxPlayers: 6 }, { minPlayers: 2.5 }]) await assert.rejects(() => f.games.update("mlbb-2026", patch), code("INVALID_GAME"));
  const team = await f.teams.fromRegistration(admin, f.registration.id);
  await f.store.update("registrations", f.registration.id, { tournamentGameId: "codm-2026" });
  const latest = await f.teams.get(admin, team.id); assert.equal(latest.effectiveStatus, "Unavailable");
  await assert.rejects(() => f.teams.reimport(admin, team.id, { expected: latest, confirmedReplacement: true }), code("SOURCE_NOT_APPROVED"));
  assert.equal((await f.store.read("teams", team.id)).tournamentGameId, "mlbb-2026");
  assert.deepEqual(await f.teams.publicLineups("mlbb-2026"), []);
});

test("incomplete approved source records cannot create teams or pretend to be valid paid-event registrations", async () => {
  const f = await fixture();
  const source = await f.store.create("registrations", { teamName: "Incomplete", tournamentGameId: "mlbb-2026", status: "Approved", players: [] });
  const before = await f.store.initialize();
  await assert.rejects(() => f.teams.fromRegistration(admin, source.id), code("INVALID_REGISTRATION"));
  assert.deepEqual(await f.store.initialize(), before);
});

test("an unresolved source correction reserves both corrected and managed identities until explicit reimport", async () => {
  const f = await fixture(), team = await f.teams.fromRegistration(admin, f.registration.id);
  const corrected = input().players; corrected[0].gameId = "corrected-id";
  await f.store.update("registrations", f.registration.id, { players: corrected });
  for (const key of ["a0", "corrected-id"]) {
    const next = input("Incoming", "z"); next.players[0].gameId = key;
    await assert.rejects(() => f.registrations.submit("mlbb-2026", next), code("DUPLICATE_REGISTRATION"));
  }
  const preview = await f.teams.get(admin, team.id);
  await f.teams.reimport(admin, team.id, { expected: preview, confirmedReplacement: true });
  const released = input("Incoming", "z"); released.players[0].gameId = "a0";
  await f.registrations.submit("mlbb-2026", released);
});
