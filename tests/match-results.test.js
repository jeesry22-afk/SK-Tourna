import test from "node:test";
import assert from "node:assert/strict";
import { createDemoStore } from "../src/services/demoStore.js";
import { createOrganizerAccounts } from "../src/features/organizers/accounts.js";
import { createTournamentGames } from "../src/features/tournaments/games.js";
import { createRegistrations } from "../src/features/registrations/registrations.js";
import { createTeams } from "../src/features/teams/teams.js";
import { createMatchScheduling } from "../src/features/matches/scheduling.js";
import { createMatchResults } from "../src/features/matches/results.js";
import { deriveStandings } from "../src/features/matches/standings.js";

const admin = { role: "admin" }, code = value => error => error.code === value;
async function fixture(category = "mlbb") {
  let saved = null, blocked = false;
  const adapter = { async load() { return structuredClone(saved); }, async save(data) { if (blocked) throw Error("Demo write refused"); saved = structuredClone(data); } };
  const store = createDemoStore(adapter), accounts = createOrganizerAccounts(store), games = createTournamentGames(store), registrations = createRegistrations(store), teams = createTeams(store);
  const a = await accounts.create({ displayName: "Alpha", username: "alpha", password: "demo-only" }), b = await accounts.create({ displayName: "Beta", username: "beta", password: "demo-only" });
  const gameId = `${category}-2026`;
  await games.update(gameId, { visibility: "published", primaryOrganizerId: a.id, format: "Round robin", status: "Registration open" });
  const roster = [];
  for (const prefix of ["Alpha", "Beta", "Gamma"]) {
    const body = { teamName: `Demo ${prefix}`, email: "demo@gmail.com", logo: { name: "test.png", type: "image/png", size: 100 }, players: Array.from({ length: 5 }, (_, i) => ({ name: `${prefix} player ${i}`, gameId: category === "basketball" ? "" : `${prefix}-${i}`, zone: category === "basketball" ? "" : "1234", birthDate: category === "basketball" ? "2000-01-01" : "", jersey: category === "basketball" ? String(i + 1) : "" })) };
    const registration = category === "basketball" ? await store.create("registrations", { ...body, tournamentGameId: gameId, status: "Approved", submittedAt: "2026-11-14T00:00:00.000Z", reviewedAt: "2026-11-14T00:00:00.000Z", reviewedBy: admin, rejectionReason: "" }) : await registrations.submit(gameId, body);
    if (category !== "basketball") await registrations.review(admin, registration.id, "Approved");
    let team = await teams.fromRegistration(admin, registration.id); team = await teams.update(admin, team.id, { captainId: team.players[0].id }, { expected: team }); roster.push(await teams.confirm(admin, team.id, { expected: team }));
  }
  const matches = createMatchScheduling(store), results = createMatchResults(store);
  const input = { tournamentGameId: gameId, homeTeamId: roster[0].id, awayTeamId: roster[1].id, startsAt: "2099-11-20T02:00:00.000Z", endsAt: "2099-11-20T03:00:00.000Z", venue: "Demo lobby", series: category === "basketball" ? "Single game" : "Best of 3" };
  const create = patch => matches.create(admin, { ...input, ...patch });
  const get = async id => (await results.list(admin, { gameId })).matches.find(row => row.id === id);
  const final = async (match, scores, actor = admin, reason = "") => {
    const draft = await results.saveDraft(actor, match.id, { games: scores, correctionReason: reason }, { expected: match, confirmedCorrection: Boolean(reason) });
    return results.finalize(actor, match.id, { expected: draft, confirmed: true });
  };
  return { store, adapter, accounts, games, teams, roster, a, b, actor: { role: "organizer", id: a.id }, other: { role: "organizer", id: b.id }, matches, results, input, gameId, create, get, final, block: () => { blocked = true; } };
}

for (const [series, scores, home, away] of [["Best of 1", [[1, 0]], 1, 0], ["Best of 3", [[1, 0], [0, 1], [1, 0]], 2, 1], ["Best of 5", [[0, 1], [1, 0], [0, 1], [0, 1]], 1, 3]]) {
  test(`${series} final derives the winner from game winners and survives a fresh service`, async () => {
    const f = await fixture(), match = await f.create({ series }), done = await f.final(match, scores, f.actor);
    assert.equal(done.resultStatus, "Finalized"); assert.equal(done.finalResult.homeScore, home); assert.equal(done.finalResult.awayScore, away);
    assert.equal(done.finalResult.winnerTeamId, home > away ? match.homeTeamId : match.awayTeamId);
    assert.equal(done.scheduleStatus, "Scheduled"); assert.equal(done.result.history.length, 1);
    const resumed = createMatchResults(createDemoStore(f.adapter)); assert.equal((await resumed.list(admin)).matches[0].finalResult.winnerTeamId, done.finalResult.winnerTeamId);
  });
}

test("partial drafts remain private and cannot be finalized until complete", async () => {
  const f = await fixture(), match = await f.create();
  const draft = await f.results.saveDraft(f.actor, match.id, { games: [[1, 0], [null, null]], correctionReason: "" }, { expected: match });
  assert.equal(draft.resultStatus, "Draft"); assert.equal(draft.finalResult, null);
  assert.equal((await f.results.publicCompetition(f.gameId)).matches[0].result, null);
  await assert.rejects(() => f.results.finalize(admin, match.id, { expected: draft, confirmed: true }), code("INVALID_RESULT"));
  await assert.rejects(() => f.results.finalize(admin, match.id, { expected: draft }), code("CONFIRMATION_REQUIRED"));
  assert.equal((await f.get(match.id)).result.draft.games[1][0], null);
});

test("invalid, tied, post-clinch and incomplete finals never replace a good result", async () => {
  const f = await fixture(), match = await f.create(), before = await f.store.initialize();
  for (const games of [[[2, 0]], [[-1, 0]], [[0.5, 0]], [["1", 0]], [[true, 0]], [[1, 1]], [[1, 0], [1, 0], [0, 1]], [[1, 0], [0, 1], [1, 0], [0, 1]]]) {
    await assert.rejects(() => f.results.saveDraft(admin, match.id, { games, correctionReason: "" }, { expected: match }), code("INVALID_RESULT"));
  }
  for (const input of [{ games: [], winnerTeamId: match.awayTeamId }, { games: [], homeTeamId: "other" }]) await assert.rejects(() => f.results.saveDraft(admin, match.id, input, { expected: match }), code("INVALID_RESULT"));
  assert.deepEqual(await f.store.initialize(), before);
  const draft = await f.results.saveDraft(admin, match.id, { games: [[1, 0]], correctionReason: "" }, { expected: match });
  await assert.rejects(() => f.results.finalize(admin, match.id, { expected: draft, confirmed: true }), code("INVALID_RESULT"));
});

test("basketball uses whole point scores and a winner, not esports map counts", async () => {
  const f = await fixture("basketball"), match = await f.create();
  for (const games of [[[50, 50]], [[1000, 0]], [[-1, 1]], [[1.5, 0]], [[80, 60], [1, 0]]]) {
    const current = await f.get(match.id); await assert.rejects(() => f.final(current, games), code("INVALID_RESULT"));
  }
  const fresh = await f.get(match.id), done = await f.final(fresh, [[81, 77]]);
  assert.equal(done.finalResult.homeScore, 81); assert.equal(done.finalResult.awayScore, 77); assert.equal(done.finalResult.winnerTeamId, match.homeTeamId);
  const standings = (await f.results.standings(admin, f.gameId)).rows;
  assert.equal(standings[0].wins, 1); assert.equal(standings[0].scoreFor, 81); assert.equal(standings[0].scoreAgainst, 77);
});

test("corrections require reviewed reason and confirmation, retaining the previous public final and immutable history", async () => {
  const f = await fixture(), match = await f.create(), done = await f.final(match, [[1, 0], [1, 0]]);
  await assert.rejects(() => f.results.saveDraft(admin, match.id, { games: [[0, 1], [0, 1]], correctionReason: "Fix transcription" }, { expected: done }), code("CONFIRMATION_REQUIRED"));
  await assert.rejects(() => f.results.saveDraft(admin, match.id, { games: [[0, 1], [0, 1]], correctionReason: " " }, { expected: done, confirmedCorrection: true }), code("INVALID_RESULT"));
  const correction = await f.results.saveDraft(admin, match.id, { games: [[0, 1], [0, 1]], correctionReason: "Correct transcribed winner" }, { expected: done, confirmedCorrection: true });
  assert.equal(correction.resultStatus, "Correction draft"); assert.equal((await f.results.publicCompetition(f.gameId)).matches[0].result.homeScore, 2);
  const revised = await f.results.finalize(f.actor, match.id, { expected: correction, confirmed: true });
  assert.equal(revised.result.history.length, 2); assert.deepEqual(revised.result.history[0], done.result.history[0]);
  assert.equal(revised.finalResult.winnerTeamId, match.awayTeamId); assert.equal(revised.finalResult.version, 2);
  assert.equal(revised.finalResult.correctionReason, "Correct transcribed winner");
  assert.equal((await f.results.standings(admin, f.gameId)).rows[0].id, match.awayTeamId);
  await assert.rejects(() => f.results.finalize(admin, match.id, { expected: revised, confirmed: true }), code("INVALID_TRANSITION"));
});

test("only assigned active organizers or Admin can read and write current results, including queued reassignment", async () => {
  const f = await fixture(), match = await f.create();
  assert.equal((await f.results.list(f.other)).matches.length, 0);
  await assert.rejects(() => f.results.list(f.other, { gameId: f.gameId }), code("ACCESS_DENIED"));
  await assert.rejects(() => f.results.standings(f.other, f.gameId), code("ACCESS_DENIED"));
  await assert.rejects(() => f.results.saveDraft(f.other, match.id, { games: [] }, { expected: match }), code("ACCESS_DENIED"));
  const draft = await f.results.saveDraft(f.actor, match.id, { games: [[1, 0], [1, 0]] }, { expected: match });
  await assert.rejects(() => f.results.finalize(f.other, match.id, { expected: draft, confirmed: true }), code("ACCESS_DENIED"));
  const reassign = f.games.update(f.gameId, { primaryOrganizerId: f.b.id }, { confirmedReassignment: true, expectedOrganizerId: f.a.id });
  const pending = f.results.finalize(f.actor, match.id, { expected: draft, confirmed: true }); await reassign; await assert.rejects(() => pending, code("ACCESS_DENIED"));
  assert.equal((await f.results.finalize(f.other, match.id, { expected: draft, confirmed: true })).resultStatus, "Finalized");
  await f.games.update(f.gameId, { visibility: "draft" });
  await f.accounts.setActive(f.b.id, false, { confirmed: true });
  await assert.rejects(() => f.results.list(f.other), code("ACCESS_DENIED"));
});

test("stale, competing and schedule-changed result edits cannot overwrite newer state", async () => {
  const f = await fixture(), match = await f.create();
  const calls = await Promise.allSettled([f.results.saveDraft(admin, match.id, { games: [[1, 0]] }, { expected: match }), f.results.saveDraft(admin, match.id, { games: [[0, 1]] }, { expected: match })]);
  assert.equal(calls.filter(r => r.status === "fulfilled").length, 1); assert.equal(calls.find(r => r.status === "rejected").reason.code, "RESULT_CHANGED");
  const current = await f.get(match.id); await f.matches.update(admin, match.id, { venue: "Updated venue" }, { expected: current });
  await assert.rejects(() => f.results.saveDraft(admin, match.id, { games: [] }, { expected: current }), code("RESULT_CHANGED"));
  await assert.rejects(() => f.results.saveDraft(admin, match.id, { games: [] }), code("RESULT_CHANGED"));
});

test("results lock original match identity; cancellation and lineup review flags preserve saved data", async () => {
  const f = await fixture(), match = await f.create(), done = await f.final(match, [[1, 0], [1, 0]]);
  for (const patch of [{ homeTeamId: f.roster[2].id }, { series: "Best of 5" }]) await assert.rejects(() => f.matches.update(admin, match.id, patch, { expected: done }), code("RESULT_IDENTITY_LOCKED"));
  await assert.rejects(() => f.matches.cancel(admin, match.id, { expected: done, confirmed: true }), code("RESULT_FINALIZED"));
  await f.teams.update(admin, f.roster[1].id, { name: "Review roster" }, { expected: f.roster[1] });
  const review = await f.get(match.id); assert.equal(review.effectiveStatus, "Needs review"); assert.equal(review.resultStatus, "Finalized");
  assert.deepEqual(review.result, done.result); assert.equal((await f.results.publicCompetition(f.gameId)).matches.length, 0);
  await assert.rejects(() => f.results.saveDraft(admin, match.id, { games: [] }, { expected: review, confirmedCorrection: true }), code("INVALID_PARTICIPANTS"));
  const other = await f.create({ homeTeamId: f.roster[0].id, awayTeamId: f.roster[2].id, startsAt: "2099-11-21T02:00:00.000Z", endsAt: "2099-11-21T03:00:00.000Z" });
  const draft = await f.results.saveDraft(admin, other.id, { games: [[1, 0]] }, { expected: other });
  const cancelled = await f.matches.cancel(admin, other.id, { expected: draft, confirmed: true });
  assert.deepEqual(cancelled.result, draft.result);
  await assert.rejects(() => f.results.finalize(admin, other.id, { expected: cancelled, confirmed: true }), code("INVALID_TRANSITION"));
});

test("standings derive only finals in round robin; esports ties retain prototype points/wins/name/ID order", async () => {
  const f = await fixture();
  const make = async (home, away, day, scores) => f.final(await f.create({ homeTeamId: f.roster[home].id, awayTeamId: f.roster[away].id, startsAt: `2099-11-${day}T02:00:00.000Z`, endsAt: `2099-11-${day}T03:00:00.000Z` }), scores);
  await make(0, 1, 20, [[1, 0], [1, 0]]); await make(1, 2, 21, [[1, 0], [1, 0]]); await make(2, 0, 22, [[1, 0], [1, 0]]);
  const rows = (await f.results.standings(admin, f.gameId)).rows;
  assert.deepEqual(rows.map(r => r.name), ["Demo Alpha", "Demo Beta", "Demo Gamma"]);
  for (const row of rows) assert.deepEqual([row.played, row.wins, row.losses, row.points, row.scoreFor, row.scoreAgainst, row.winRate], [2, 1, 1, 3, 2, 2, 50]);
  assert.deepEqual(rows.map(r => r.rank), [1, 2, 3]);
  await f.games.update(f.gameId, { format: "Double elimination" });
  assert.equal((await f.results.standings(admin, f.gameId)).supported, false);
  assert.deepEqual((await f.results.standings(admin, f.gameId)).rows, []);
});

test("basketball tied wins rank by point difference then points for, with name and ID as stable fallbacks", async () => {
  const f = await fixture("basketball");
  for (const [home, away, day, score] of [[0, 1, 20, [80, 70]], [1, 2, 21, [90, 80]], [2, 0, 22, [100, 90]]]) await f.final(await f.create({ homeTeamId: f.roster[home].id, awayTeamId: f.roster[away].id, startsAt: `2099-11-${day}T02:00:00.000Z`, endsAt: `2099-11-${day}T03:00:00.000Z` }), [score]);
  const rows = (await f.results.standings(admin, f.gameId)).rows;
  assert.deepEqual(rows.map(r => r.name), ["Demo Gamma", "Demo Alpha", "Demo Beta"]);
  assert.deepEqual(rows.map(r => r.scoreFor), [180, 170, 160]);
  assert(rows.every(r => r.scoreFor - r.scoreAgainst === 0 && r.wins === 1));
});

test("drafts and cancelled matches never count; unsupported/hidden competitions never leak fixture or private data", async () => {
  const f = await fixture(), match = await f.create();
  await f.results.saveDraft(admin, match.id, { games: [[1, 0], [1, 0]] }, { expected: match });
  assert((await f.results.standings(admin, f.gameId)).rows.every(row => row.played === 0));
  const current = await f.get(match.id); await f.matches.cancel(admin, match.id, { expected: current, confirmed: true });
  assert((await f.results.standings(admin, f.gameId)).rows.every(row => row.played === 0));
  const pub = await f.results.publicCompetition(f.gameId), text = JSON.stringify(pub);
  assert.equal(pub.hasDemoSchedule, true); assert.equal(pub.matches[0].result, null);
  for (const privateValue of ["demo@gmail.com", "1234", "Alpha-0", "correctionReason", "reviewedBy", "history", "draft"]) assert(!text.includes(privateValue));
  await f.games.update(f.gameId, { visibility: "draft" }); assert.equal((await f.results.publicCompetition(f.gameId)).game, null);
});

test("failed writes, corrupt saved results and fixture targets fail without modifying unrelated data", async () => {
  const f = await fixture(), before = await f.store.initialize(), match = await f.create(); let notifications = 0;
  f.results.subscribe(() => notifications++);
  await assert.rejects(() => f.results.saveDraft(admin, "mlbb-2026:u1", { games: [] }, { expected: {} }), code("ACCESS_DENIED"));
  await f.store.update("matches", match.id, { result: { draft: null, history: [{ version: 1 }] } });
  const corrupt = await f.store.initialize(); await assert.rejects(() => f.results.list(admin), code("INVALID_RESULT"));
  assert.deepEqual(await f.store.initialize(), corrupt); assert.equal(notifications, 0);
  assert.deepEqual(corrupt.collections.matches.slice(0,60), before.collections.matches);
  const clean = await fixture(), target = await clean.create(), saved = await clean.store.initialize(); clean.block();
  clean.results.subscribe(() => notifications++);
  await assert.rejects(() => clean.results.saveDraft(admin, target.id, { games: [[1, 0]] }, { expected: target }));
  assert.deepEqual(await clean.store.initialize(), saved); assert.equal(notifications, 0);
});

test("successful result writes preserve every original schedule field and unrelated collection", async () => {
  const f = await fixture(), match = await f.create(), before = await f.store.initialize();
  await f.final(match, [[1,0],[1,0]]); const after = await f.store.initialize(), saved = await f.store.read("matches", match.id);
  for (const [key,value] of Object.entries(before.collections)) if (key !== "matches") assert.deepEqual(after.collections[key],value);
  assert.deepEqual(after.collections.matches.slice(0,60), before.collections.matches.slice(0,60));
  const original = before.collections.matches.at(-1);
  for (const [key,value] of Object.entries(original)) if (key !== "updatedAt") assert.deepEqual(saved[key],value);
  const latest = await f.get(match.id), corruptResult = structuredClone(saved.result); corruptResult.history[0].winnerTeamId = match.awayTeamId;
  await f.store.update("matches", match.id, { result:corruptResult }); const corrupted = await f.store.initialize();
  await assert.rejects(() => f.results.list(admin), code("INVALID_RESULT"));
  await assert.rejects(() => f.matches.list(admin), code("INVALID_RESULT"));
  assert.deepEqual(await f.store.initialize(),corrupted); assert.equal(latest.finalResult.winnerTeamId,match.homeTeamId);
});

test("basketball point difference takes precedence over total points in a tied-win league", async () => {
  const f = await fixture("basketball");
  for (const [home, away, day, score] of [[0,1,20,[80,70]],[1,2,21,[90,80]],[2,0,22,[100,85]]]) await f.final(await f.create({ homeTeamId:f.roster[home].id,awayTeamId:f.roster[away].id,startsAt:`2099-11-${day}T02:00:00.000Z`,endsAt:`2099-11-${day}T03:00:00.000Z` }),[score]);
  const rows = (await f.results.standings(admin,f.gameId)).rows;
  assert.deepEqual(rows.map(r=>r.name),["Demo Gamma","Demo Beta","Demo Alpha"]);
  assert.deepEqual(rows.map(r=>r.scoreFor-r.scoreAgainst),[5,0,-5]);
});

test("ranking has stable ID fallback for equal normalized names and never mutates input order", () => {
  const teams = [{ id:"z",name:" Equal " },{ id:"a",name:"EQUAL" }], original = structuredClone(teams);
  const standings = deriveStandings({ id:"demo",gameTypeId:"mlbb",format:"Round robin" },teams,[]);
  assert.deepEqual(standings.rows.map(row=>row.id),["a","z"]); assert.deepEqual(teams,original);
  assert(standings.rows.every(row=>row.played===0&&row.winRate===0));
});
