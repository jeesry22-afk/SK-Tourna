import test from "node:test";
import assert from "node:assert/strict";
import { createDemoStore } from "../src/services/demoStore.js";
import { createOrganizerAccounts } from "../src/features/organizers/accounts.js";
import { createTournamentGames } from "../src/features/tournaments/games.js";
import { createRegistrations } from "../src/features/registrations/registrations.js";
import { createTeams } from "../src/features/teams/teams.js";
import { createMatchScheduling } from "../src/features/matches/scheduling.js";
import { scheduleInput, scheduleInstant, scheduleDate, scheduleTime } from "../src/features/matches/time.js";

const admin = { role: "admin" }, code = expected => error => error.code === expected;
const submission = prefix => ({ teamName: `Demo ${prefix}`, email: "demo@gmail.com", logo: { name: "demo.png", type: "image/png", size: 100 }, players: Array.from({ length: 5 }, (_, i) => ({ name: `${prefix} player ${i}`, gameId: `${prefix}-${i}`, zone: "1234", birthDate: "", jersey: "" })) });
async function fixture() {
  let saved = null, blocked = false, clock = "2026-11-14T00:00:00.000Z";
  const adapter = { async load() { return structuredClone(saved); }, async save(data) { if (blocked) throw Error("Write refused"); saved = structuredClone(data); } };
  const store = createDemoStore(adapter), accounts = createOrganizerAccounts(store), games = createTournamentGames(store), registrations = createRegistrations(store), teams = createTeams(store);
  const a = await accounts.create({ displayName: "Alpha", username: "alpha", password: "demo-only" }), b = await accounts.create({ displayName: "Beta", username: "beta", password: "demo-only" });
  await games.update("mlbb-2026", { visibility: "published", primaryOrganizerId: a.id });
  const roster = [];
  for (const prefix of ["Alpha", "Beta", "Gamma"]) {
    const registration = await registrations.submit("mlbb-2026", submission(prefix)); await registrations.review(admin, registration.id, "Approved");
    let team = await teams.fromRegistration(admin, registration.id); team = await teams.update(admin, team.id, { captainId: team.players[0].id }, { expected: team }); roster.push(await teams.confirm(admin, team.id, { expected: team }));
  }
  const matches = createMatchScheduling(store, { now: () => clock });
  const input = { tournamentGameId: "mlbb-2026", homeTeamId: roster[0].id, awayTeamId: roster[1].id, startsAt: "2026-11-20T02:00:00.000Z", endsAt: "2026-11-20T03:00:00.000Z", venue: "Demo online lobby", series: "Best of 3" };
  return { store, adapter, games, teams, registrations, roster, a, b, matches, input, actor: { role: "organizer", id: a.id }, other: { role: "organizer", id: b.id }, block: () => { blocked = true; }, time: value => { clock = value; } };
}

test("new schedules preserve fixture matches and unrelated records, stable IDs and refresh persistence", async () => {
  const f = await fixture(), before = await f.store.initialize(), match = await f.matches.create(f.actor, f.input);
  assert(match.id); assert.equal(match.scheduleStatus, "Scheduled"); assert.equal(match.timeZone, "Asia/Manila"); assert.equal(match.homeName, "Demo Alpha");
  const after = await f.store.initialize(); assert.deepEqual(after.collections.matches.slice(0, 60), before.collections.matches);
  for (const key of Object.keys(before.collections).filter(key => key !== "matches")) assert.deepEqual(after.collections[key], before.collections[key]);
  assert.equal(Object.hasOwn(after.collections.matches.at(-1), "score"), false);
  const resumed = createMatchScheduling(createDemoStore(f.adapter)); assert.equal((await resumed.list(admin)).matches.find(row => row.id === match.id).venue, f.input.venue);
});

test("confirmed same-game participants are required; fixtures, same teams and individual formats are refused", async () => {
  const f = await fixture();
  await assert.rejects(() => f.matches.create(admin, { ...f.input, awayTeamId: f.input.homeTeamId }), code("INVALID_PARTICIPANTS"));
  for (const id of ["missing", "mlbb-2026:raiders"]) await assert.rejects(() => f.matches.create(admin, { ...f.input, awayTeamId: id }), code("INVALID_PARTICIPANTS"));
  await assert.rejects(() => f.matches.create(admin, { ...f.input, tournamentGameId: "codm-2026" }), code("INVALID_PARTICIPANTS"));
  await f.teams.update(admin, f.roster[1].id, { name: "Draft Beta" }, { expected: f.roster[1] });
  await assert.rejects(() => f.matches.create(admin, f.input), code("INVALID_PARTICIPANTS"));
  await f.store.update("tournamentGames", "mlbb-2026", { participantType: "individual" });
  await assert.rejects(() => f.matches.create(admin, f.input), code("UNSUPPORTED_COMPETITION"));
});

test("overlaps are rejected symmetrically and adjacent intervals are allowed", async () => {
  const f = await fixture(); await f.matches.create(admin, f.input);
  for (const patch of [{ startsAt: "2026-11-20T02:30:00.000Z", endsAt: "2026-11-20T03:30:00.000Z" }, { startsAt: "2026-11-20T01:30:00.000Z", endsAt: "2026-11-20T02:30:00.000Z" }]) {
    await assert.rejects(() => f.matches.create(admin, { ...f.input, homeTeamId: f.roster[2].id, awayTeamId: f.roster[0].id, ...patch }), code("SCHEDULE_CONFLICT"));
  }
  await f.matches.create(admin, { ...f.input, startsAt: f.input.endsAt, endsAt: "2026-11-20T04:00:00.000Z" });
  assert.equal((await f.matches.list(admin)).matches.length, 2);
});

test("queued competing schedules admit only one overlap and one rejection does not poison later writes", async () => {
  const f = await fixture(), results = await Promise.allSettled([f.matches.create(admin, f.input), f.matches.create(admin, { ...f.input, awayTeamId: f.roster[2].id })]);
  assert.equal(results.filter(row => row.status === "fulfilled").length, 1); assert.equal(results.find(row => row.status === "rejected").reason.code, "SCHEDULE_CONFLICT");
  await f.matches.create(admin, { ...f.input, startsAt: "2026-11-21T02:00:00.000Z", endsAt: "2026-11-21T03:00:00.000Z" });
});

test("editing and rescheduling preserve identity and reject stale or invalid changes", async () => {
  const f = await fixture(), match = await f.matches.create(admin, f.input);
  const edited = await f.matches.update(admin, match.id, { venue: "Changed demo venue" }, { expected: match });
  assert.equal(edited.id, match.id); assert.equal(edited.createdAt, match.createdAt);
  await assert.rejects(() => f.matches.update(admin, match.id, { venue: "Stale" }, { expected: match }), code("MATCH_CHANGED"));
  const moved = await f.matches.update(admin, match.id, { startsAt: "2026-11-21T02:00:00.000Z", endsAt: "2026-11-21T03:00:00.000Z" }, { expected: edited });
  assert.equal(moved.scheduleStatus, "Scheduled"); assert.equal(moved.id, match.id);
  for (const patch of [{ tournamentGameId: "codm-2026" }, { score: [2, 0] }, { scheduleStatus: "Completed" }, { id: "caller-id" }]) await assert.rejects(() => f.matches.update(admin, match.id, patch, { expected: moved }), code("INVALID_MATCH"));
});

test("confirmed cancellation is terminal, releases reservations and preserves the saved match", async () => {
  const f = await fixture(), match = await f.matches.create(admin, f.input);
  await assert.rejects(() => f.matches.cancel(admin, match.id, { expected: match }), code("CONFIRMATION_REQUIRED"));
  const cancelled = await f.matches.cancel(f.actor, match.id, { expected: match, confirmed: true }); assert.equal(cancelled.scheduleStatus, "Cancelled"); assert(cancelled.cancelledAt);
  await assert.rejects(() => f.matches.update(admin, match.id, { venue: "Reopen" }, { expected: cancelled }), code("INVALID_TRANSITION"));
  await assert.rejects(() => f.matches.cancel(admin, match.id, { expected: cancelled, confirmed: true }), code("INVALID_TRANSITION"));
  await f.matches.create(admin, f.input); assert.equal((await f.matches.list(admin)).matches.length, 2);
});

test("dates, timezones, intervals, venue and formats are validated without saving bad records", async () => {
  const f = await fixture(), before = await f.store.initialize();
  for (const patch of [{ startsAt: "2026-11-20T10:00" }, { startsAt: "2026-02-30T02:00:00.000Z" }, { endsAt: f.input.startsAt }, { startsAt: "2025-01-01T00:00:00.000Z" }, { venue: " " }, { series: "Automatic bracket" }, { timeZone: "UTC" }]) await assert.rejects(() => f.matches.create(admin, { ...f.input, ...patch }), code("INVALID_MATCH"));
  assert.deepEqual(await f.store.initialize(), before);
  assert.equal(scheduleInstant("2026-11-21T00:30"), "2026-11-20T16:30:00.000Z");
  assert.equal(scheduleInput("2026-11-20T16:30:00.000Z"), "2026-11-21T00:30");
  assert.equal(scheduleDate("2026-11-20T16:30:00.000Z"), "2026-11-21");
  assert.match(scheduleTime(f.input.startsAt), /10:00.*UTC\+08:00/);
  assert.throws(() => scheduleInstant("2026-02-30T12:00"));
});

test("organizer ownership and queued reassignment are checked on reads and writes", async () => {
  const f = await fixture(), match = await f.matches.create(f.actor, f.input);
  assert.equal((await f.matches.list(f.other)).matches.length, 0);
  await assert.rejects(() => f.matches.list(f.other, { gameId: "mlbb-2026" }), code("ACCESS_DENIED"));
  for (const action of [() => f.matches.create(f.other, f.input), () => f.matches.update(f.other, match.id, { venue: "Other" }, { expected: match }), () => f.matches.cancel(f.other, match.id, { expected: match, confirmed: true })]) await assert.rejects(action, code("ACCESS_DENIED"));
  const reassign = f.games.update("mlbb-2026", { primaryOrganizerId: f.b.id }, { confirmedReassignment: true, expectedOrganizerId: f.a.id });
  const write = f.matches.update(f.actor, match.id, { venue: "Stale owner" }, { expected: match }); await reassign; await assert.rejects(() => write, code("ACCESS_DENIED"));
  assert.equal((await f.matches.list(f.other)).matches.length, 1);
  await assert.rejects(() => f.matches.list({ role: "visitor" }), code("ACCESS_DENIED"));
});

test("loss of team eligibility flags and withholds schedules but retains reservations until explicit correction", async () => {
  const f = await fixture(), match = await f.matches.create(admin, f.input), stored = await f.store.read("matches", match.id);
  await f.teams.update(admin, f.roster[1].id, { name: "Draft Beta" }, { expected: f.roster[1] });
  const row = (await f.matches.list(f.actor)).matches[0]; assert.equal(row.effectiveStatus, "Needs review");
  assert.deepEqual(await f.store.read("matches", match.id), stored);
  const publicData = await f.matches.publicSchedule("mlbb-2026"); assert.equal(publicData.hasDemoSchedule, true); assert.equal(publicData.matches.length, 0);
  await assert.rejects(() => f.matches.create(admin, { ...f.input, awayTeamId: f.roster[2].id }), code("SCHEDULE_CONFLICT"));
  const corrected = await f.matches.update(admin, match.id, { awayTeamId: f.roster[2].id }, { expected: row });
  assert.equal(corrected.effectiveStatus, "Scheduled"); assert.equal(corrected.id, match.id);
});

test("date and status filters use Philippine calendar days and upcoming uses the injected clock", async () => {
  const f = await fixture(), match = await f.matches.create(admin, { ...f.input, startsAt: "2026-11-20T16:30:00.000Z", endsAt: "2026-11-20T17:30:00.000Z" });
  assert.equal((await f.matches.list(admin, { date: "2026-11-21", status: "Scheduled", gameId: "mlbb-2026", upcoming: true })).matches.length, 1);
  assert.equal((await f.matches.list(admin, { date: "2026-11-20" })).matches.length, 0);
  f.time("2026-11-22T00:00:00.000Z"); assert.equal((await f.matches.list(admin, { upcoming: true })).matches.length, 0);
  const edited = await f.matches.update(admin, match.id, { venue: "Past schedule correction" }, { expected: match }); assert.equal(edited.venue, "Past schedule correction");
  await assert.rejects(() => f.matches.list(admin, { date: "2026-02-30" }), code("INVALID_FILTER"));
});

test("public projections include cancellation but no private contact, roster or score data, and respect publication", async () => {
  const f = await fixture(), match = await f.matches.create(admin, f.input);
  let data = await f.matches.publicSchedule("mlbb-2026"); assert.equal(data.matches[0].homeName, "Demo Alpha");
  const json = JSON.stringify(data); for (const hidden of ['"score"', '"players"', '"registrationId"', "demo@gmail.com", "1234"]) assert(!json.includes(hidden));
  await f.matches.cancel(admin, match.id, { expected: match, confirmed: true }); data = await f.matches.publicSchedule("mlbb-2026"); assert.equal(data.matches[0].scheduleStatus, "Cancelled");
  await f.games.update("mlbb-2026", { visibility: "draft" }); data = await f.matches.publicSchedule("mlbb-2026"); assert.equal(data.game, null); assert.equal(data.matches.length, 0);
});

test("failed schedule writes preserve bytes and never emit successful notifications", async () => {
  const f = await fixture(), match = await f.matches.create(admin, f.input), before = await f.store.initialize(); let events = 0;
  f.matches.subscribe(() => events++); f.block();
  await assert.rejects(() => f.matches.update(admin, match.id, { venue: "Unsaved" }, { expected: match }));
  await assert.rejects(() => f.matches.cancel(admin, match.id, { expected: match, confirmed: true }));
  await assert.rejects(() => f.matches.create(admin, { ...f.input, startsAt: "2026-11-21T02:00:00.000Z", endsAt: "2026-11-21T03:00:00.000Z" }));
  assert.equal(events, 0); assert.deepEqual(await f.store.initialize(), before);
});

test("Basketball schedules use confirmed court teams and Single game without score fields", async () => {
  const f = await fixture(); await f.games.update("basketball-2026", { primaryOrganizerId: f.a.id, visibility: "published" });
  const court = [];
  for (const prefix of ["Court Alpha", "Court Beta"]) {
    const input = submission(prefix); input.players = input.players.map((player, i) => ({ ...player, gameId: "", zone: "", birthDate: "2000-01-01", jersey: String(i + 1) }));
    const source = await f.store.create("registrations", { ...input, tournamentGameId: "basketball-2026", status: "Approved", submittedAt: "2026-11-14T00:00:00.000Z", reviewedAt: "2026-11-14T00:00:00.000Z", reviewedBy: admin, rejectionReason: "" });
    let team = await f.teams.fromRegistration(admin, source.id); team = await f.teams.update(admin, team.id, { captainId: team.players[0].id }, { expected: team }); court.push(await f.teams.confirm(admin, team.id, { expected: team }));
  }
  const input = { ...f.input, tournamentGameId: "basketball-2026", homeTeamId: court[0].id, awayTeamId: court[1].id, series: "Single game" };
  await assert.rejects(() => f.matches.create(admin, { ...input, series: "Best of 3" }), code("INVALID_MATCH"));
  const row = await f.matches.create(f.actor, input); assert.equal(row.series, "Single game");
  const publicData = await f.matches.publicSchedule("basketball-2026"); assert.equal(publicData.matches.length, 1); assert(!JSON.stringify(publicData).includes("2000-01-01")); assert(!Object.hasOwn(row, "score"));
});

test("malformed saved schedules fail closed without overwriting fixtures or saved bytes", async () => {
  const f = await fixture(), row = await f.matches.create(admin, f.input);
  await f.store.update("matches", row.id, { startsAt: "invalid stored date" }); const before = await f.store.initialize();
  await assert.rejects(() => f.matches.list(admin), code("INVALID_MATCH"));
  await assert.rejects(() => f.matches.publicSchedule("mlbb-2026"), code("INVALID_MATCH"));
  await assert.rejects(() => f.matches.create(admin, { ...f.input, startsAt: "2026-11-21T02:00:00.000Z", endsAt: "2026-11-21T03:00:00.000Z" }), code("INVALID_MATCH"));
  assert.deepEqual(await f.store.initialize(), before);
});
