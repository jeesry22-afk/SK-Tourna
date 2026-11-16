import { test, expect } from "@playwright/test";

async function setup(page, series = "Best of 3") {
  await page.goto("/");
  return page.evaluate(async series => {
    const { organizerAccounts } = await import("/src/app/organizerServices.js"), { tournamentGames } = await import("/src/app/gameServices.js");
    const { registrations } = await import("/src/app/registrationServices.js"), { managedTeams } = await import("/src/app/teamServices.js"), { matchScheduling } = await import("/src/app/matchServices.js");
    const admin = { role: "admin" }, a = await organizerAccounts.create({ displayName: "Alpha", username: "alpha", password: "demo-only" }), b = await organizerAccounts.create({ displayName: "Beta", username: "beta", password: "demo-only" });
    await tournamentGames.update("mlbb-2026", { visibility: "published", primaryOrganizerId: a.id, format: "Round robin" });
    const teams = [];
    for (const prefix of ["Alpha", "Beta"]) {
      const source = await registrations.submit("mlbb-2026", { teamName: `Demo ${prefix}`, email: "demo@gmail.com", logo: { name: "demo.png", type: "image/png", size: 100 }, players: Array.from({ length: 5 }, (_, i) => ({ name: `${prefix} player ${i}`, gameId: `${prefix}-${i}`, zone: "1234", birthDate: "", jersey: "" })) });
      await registrations.review(admin, source.id, "Approved"); let team = await managedTeams.fromRegistration(admin, source.id);
      team = await managedTeams.update(admin, team.id, { captainId: team.players[0].id }, { expected: team }); teams.push(await managedTeams.confirm(admin, team.id, { expected: team }));
    }
    await tournamentGames.update("mlbb-2026", { status: "In progress" });
    const match = await matchScheduling.create(admin, { tournamentGameId: "mlbb-2026", homeTeamId: teams[0].id, awayTeamId: teams[1].id, startsAt: "2099-06-15T02:00:00.000Z", endsAt: "2099-06-15T03:00:00.000Z", venue: "Demo result lobby", series });
    return { a, b, match, teams };
  }, series);
}
async function login(page, role = "admin", username = "alpha") {
  await page.goto(`/#/${role}-login`); await page.getByLabel("Username", { exact: true }).fill(role === "admin" ? "admin" : username);
  await page.getByLabel("Password", { exact: true }).fill(role === "admin" ? "admin123" : "demo-only"); await page.getByRole("button", { name: "Sign in", exact: true }).click(); await expect(page).toHaveURL(new RegExp(`#/${role}$`));
  await page.goto(role === "admin" ? "/#/admin/matches" : "/#/organizer/games/mlbb-2026");
}
const table = page => page.getByRole("table", { name: "Match results", exact: true });
const form = page => page.getByRole("form", { name: "Match result form", exact: true });
async function enter(page, games) {
  for (let i = 0; i < games.length; i++) {
    if (i > 0 && await form(page).getByLabel(`Game ${i + 1} home score`, { exact: true }).count() === 0) await form(page).getByRole("button", { name: "Add game", exact: true }).click();
    await form(page).getByLabel(`Game ${i + 1} home score`, { exact: true }).fill(String(games[i][0]));
    await form(page).getByLabel(`Game ${i + 1} away score`, { exact: true }).fill(String(games[i][1]));
  }
}
async function open(page) { await table(page).getByRole("button", { name: "Open results", exact: true }).click(); await expect(form(page)).toBeVisible(); }
async function save(page, correction = false) {
  if (correction) page.once("dialog", dialog => dialog.accept());
  await form(page).getByRole("button", { name: correction ? "Save correction draft" : "Save result draft", exact: true }).click();
  await expect(page.getByText("Result draft saved in this browser.", { exact: true })).toBeVisible();
}
async function finalize(page) { page.once("dialog", dialog => dialog.accept()); await form(page).getByRole("button", { name: "Finalize saved draft", exact: true }).click(); await expect(page.getByText("Result finalized in this browser.", { exact: true })).toBeVisible(); }

test("Admin saves private draft, finalizes result, reviews correction/history and exposes derived standings after refresh", async ({ page, context }) => {
  const errors = []; page.on("pageerror", error => errors.push(error.message)); await setup(page); await login(page); await open(page);
  await enter(page, [[1, 0], [1, 0]]); await save(page); await expect(table(page)).toContainText("Draft");
  await page.reload(); await open(page); await expect(form(page).getByLabel("Game 2 home score", { exact: true })).toHaveValue("1");
  const visitor = await context.newPage(); await visitor.goto("/#/schedule/mlbb-2026"); await expect(visitor.locator(".demo-schedule-card .match-score > strong")).toHaveText("VS");
  await finalize(page); await expect(table(page)).toContainText("Finalized"); await expect(visitor.locator(".demo-schedule-card .match-score > strong")).toHaveText("2 : 0");
  await page.getByLabel("Workspace competition", { exact: true }).selectOption("mlbb-2026"); await expect(page.getByRole("table", { name: "Demo competition standings", exact: true }).locator("tbody tr").first()).toContainText("Demo Alpha");
  await visitor.goto("/#/tournaments/mlbb/2026"); await visitor.getByRole("button", { name: "Standings", exact: true }).click(); await expect(visitor.getByRole("table", { name: "Demo competition standings", exact: true }).locator("tbody tr").first()).toContainText("Demo Alpha");
  for (const secret of ["demo@gmail.com", "Alpha-0", "1234"]) await expect(visitor.getByText(secret, { exact: false })).toHaveCount(0);
  await open(page); await enter(page, [[0, 1], [0, 1]]); await form(page).getByLabel("Correction reason", { exact: true }).fill("Correct a transcribed winner");
  page.once("dialog", dialog => dialog.dismiss()); await form(page).getByRole("button", { name: "Save correction draft", exact: true }).click(); await expect(table(page)).toContainText("Finalized");
  await save(page, true); await expect(table(page)).toContainText("Correction draft");
  await visitor.reload(); await visitor.getByRole("button", { name: "Standings", exact: true }).click(); await expect(visitor.getByRole("table", { name: "Demo competition standings", exact: true }).locator("tbody tr").first()).toContainText("Demo Alpha");
  await finalize(page); await expect(page.getByRole("region", { name: "Result history", exact: true })).toContainText("Version 2");
  await expect(page.getByRole("region", { name: "Result history", exact: true })).toContainText("Version 1");
  await visitor.reload(); await visitor.getByRole("button", { name: "Standings", exact: true }).click(); await expect(visitor.getByRole("table", { name: "Demo competition standings", exact: true }).locator("tbody tr").first()).toContainText("Demo Beta");
  await page.reload(); await open(page); await expect(page.getByRole("region", { name: "Result history", exact: true })).toContainText("Correct a transcribed winner"); expect(errors).toEqual([]);
});

test("assigned organizer validates incomplete and impossible scores, handles stale drafts and loses access on reassignment", async ({ page, context }) => {
  const f = await setup(page); await login(page, "organizer"); await open(page); await enter(page, [[1, 0]]); await save(page);
  page.once("dialog", dialog => dialog.accept()); await form(page).getByRole("button", { name: "Finalize saved draft", exact: true }).click(); await expect(form(page).getByRole("alert")).toContainText("incomplete");
  await enter(page, [[2, 0]]); await form(page).getByRole("button", { name: "Save result draft", exact: true }).click(); await expect(form(page).getByRole("alert")).toContainText("1:0 or 0:1");
  await enter(page, [[1, 0], [1, 0]]);
  const owner = await context.newPage(); await login(owner); await owner.evaluate(async id => { const { matchResults } = await import("/src/app/matchServices.js"); const current = (await matchResults.list({ role: "admin" })).matches.find(row => row.id === id); await matchResults.saveDraft({ role: "admin" }, id, { games: [[0, 1], [0, 1]] }, { expected: current }); }, f.match.id);
  await form(page).getByRole("button", { name: "Save result draft", exact: true }).click(); await expect(form(page).getByRole("alert")).toContainText("changed");
  await form(page).getByRole("button", { name: "Reload saved result", exact: true }).click(); await expect(form(page).getByLabel("Game 1 away score", { exact: true })).toHaveValue("1");
  const beta = await context.newPage(); await login(beta, "organizer", "beta"); await expect(beta.getByRole("heading", { name: "Competition unavailable", exact: true })).toBeVisible();
  await owner.evaluate(async ({ a,b }) => { const { tournamentGames } = await import("/src/app/gameServices.js"); await tournamentGames.update("mlbb-2026", { primaryOrganizerId: b.id }, { confirmedReassignment: true, expectedOrganizerId: a.id }); }, f);
  await expect(form(page)).toHaveCount(0); await expect(page.getByRole("heading", { name: "Competition unavailable", exact: true })).toBeVisible();
  await expect(table(beta)).toContainText("Draft"); await open(beta); await finalize(beta); await expect(table(beta)).toContainText("Finalized");
});

test("BO1 result controls fit phones; cancelled/review-flagged schedules remain unchanged and failed saves report errors", async ({ page }) => {
  const f = await setup(page, "Best of 1"); await login(page); await open(page);
  for (const width of [320,768,1440]) { await page.setViewportSize({ width,height:950 }); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); }
  await expect(form(page).getByRole("button", { name: "Add game", exact: true })).toBeDisabled();
  await enter(page, [[1,0]]); await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException("Demo quota", "QuotaExceededError"); }; });
  await form(page).getByRole("button", { name: "Save result draft", exact: true }).click(); await expect(form(page).getByRole("alert")).toBeVisible(); await expect(table(page)).toContainText("Not recorded");
  await page.reload(); await open(page); await enter(page, [[1,0]]); await save(page); await finalize(page);
  await expect(page.getByRole("table", { name: "Match schedules", exact: true }).getByRole("button", { name: "Cancel match", exact: true })).toBeDisabled();
  await page.evaluate(async team => { const { managedTeams } = await import("/src/app/teamServices.js"); await managedTeams.update({ role:"admin" }, team.id, { name:"Draft Beta" }, { expected:team }); }, f.teams[1]);
  await expect(table(page)).toContainText("Needs review"); await page.getByRole("button", { name:"Close result editor",exact:true }).click(); await open(page);
  await expect(form(page).getByRole("button", { name:"Save correction draft",exact:true })).toBeDisabled();
  await page.goto("/#/schedule/mlbb-2026"); await expect(page.getByText(/participants require review/)).toBeVisible(); await expect(page.locator(".demo-schedule-card")).toHaveCount(0);
});

test("BO5 game-by-game entry, completion filtering and cancelled-result read-only view", async ({ page }) => {
  const f = await setup(page,"Best of 5"); await login(page); await open(page); await enter(page,[[1,0],[0,1],[0,1],[0,1]]); await save(page); await finalize(page);
  await page.getByLabel("Result status",{exact:true}).selectOption("Finalized"); await expect(table(page)).toContainText("1 : 3");
  await open(page); await expect(page.getByRole("region",{name:"Result history",exact:true})).toContainText("1:0, 0:1, 0:1, 0:1");
  await page.goto("/#/schedule/mlbb-2026"); await expect(page.locator(".demo-schedule-card .match-score > strong")).toHaveText("1 : 3");
  await expect(page.getByRole("region",{name:"Demo match schedule",exact:true})).toContainText("Completed");
  await page.evaluate(async f => { const { matchScheduling,matchResults } = await import("/src/app/matchServices.js"); const admin={role:"admin"}; const row=await matchScheduling.create(admin,{tournamentGameId:"mlbb-2026",homeTeamId:f.match.homeTeamId,awayTeamId:f.match.awayTeamId,startsAt:"2099-06-16T02:00:00.000Z",endsAt:"2099-06-16T03:00:00.000Z",venue:"Cancelled lobby",series:"Best of 3"}); const draft=await matchResults.saveDraft(admin,row.id,{games:[[1,0]]},{expected:row}); await matchScheduling.cancel(admin,row.id,{expected:draft,confirmed:true}); },f);
  await page.goto("/#/admin/matches");
  const cancelled=table(page).getByRole("row",{name:/Cancelled/}); await cancelled.getByRole("button",{name:"Open results",exact:true}).click();
  await expect(form(page).getByRole("button",{name:"Save result draft",exact:true})).toBeDisabled();
  await expect(form(page).getByLabel("Game 1 home score",{exact:true})).toHaveValue("1"); await expect(form(page)).toContainText("history is preserved");
});
