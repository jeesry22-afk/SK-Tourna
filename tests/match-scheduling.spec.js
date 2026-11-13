import { test, expect } from "@playwright/test";

test.use({ timezoneId: "America/New_York" });
async function setup(page) {
  await page.goto("/");
  return page.evaluate(async () => {
    const { organizerAccounts } = await import("/src/app/organizerServices.js");
    const { tournamentGames } = await import("/src/app/gameServices.js");
    const { registrations } = await import("/src/app/registrationServices.js");
    const { managedTeams } = await import("/src/app/teamServices.js");
    const a = await organizerAccounts.create({ displayName: "Alpha", username: "alpha", password: "demo-only" }), b = await organizerAccounts.create({ displayName: "Beta", username: "beta", password: "demo-only" });
    await tournamentGames.update("mlbb-2026", { primaryOrganizerId: a.id, visibility: "published" });
    const teams = [];
    for (const prefix of ["Alpha", "Beta", "Gamma"]) {
      const registration = await registrations.submit("mlbb-2026", { teamName: `Demo ${prefix}`, email: "demo@gmail.com", logo: { name: "demo.png", type: "image/png", size: 100 }, players: Array.from({ length: 5 }, (_, i) => ({ name: `${prefix} player ${i}`, gameId: `${prefix}-${i}`, zone: "1234", birthDate: "", jersey: "" })) });
      await registrations.review({ role: "admin" }, registration.id, "Approved");
      let team = await managedTeams.fromRegistration({ role: "admin" }, registration.id); team = await managedTeams.update({ role: "admin" }, team.id, { captainId: team.players[0].id }, { expected: team }); teams.push(await managedTeams.confirm({ role: "admin" }, team.id, { expected: team }));
    }
    return { a, b, teams };
  });
}
async function login(page, role = "admin", username = "alpha") {
  await page.goto(`/#/${role}-login`); await page.getByLabel("Username", { exact: true }).fill(role === "admin" ? "admin" : username); await page.getByLabel("Password", { exact: true }).fill(role === "admin" ? "admin123" : "demo-only");
  await page.getByRole("button", { name: "Sign in", exact: true }).click(); await expect(page).toHaveURL(new RegExp(`#/${role}$`));
}
const table = page => page.getByRole("table", { name: "Match schedules", exact: true });
const panel = page => page.getByRole("region", { name: "Match scheduling", exact: true });
const form = page => page.getByRole("form", { name: "Match schedule form", exact: true });
async function fill(page, home = "Demo Alpha", away = "Demo Beta", start = "2099-06-15T10:00", end = "2099-06-15T11:00") {
  const competition = form(page).getByLabel("Competition", { exact: true });
  if (await competition.isEnabled()) await competition.selectOption("mlbb-2026");
  await expect(competition).toHaveValue("mlbb-2026");
  await form(page).getByLabel("Home team", { exact: true }).selectOption({ label: home }); await form(page).getByLabel("Away team", { exact: true }).selectOption({ label: away });
  await form(page).getByLabel("Starts (PHT, UTC+08:00)", { exact: true }).fill(start); await form(page).getByLabel("Ends (PHT, UTC+08:00)", { exact: true }).fill(end);
  await form(page).getByLabel("Venue or online lobby", { exact: true }).fill("Demo lobby");
}
async function save(page) { await page.getByRole("button", { name: "Save schedule", exact: true }).click(); await expect(form(page)).toHaveCount(0); }
async function create(page) { await page.getByRole("button", { name: "New match", exact: true }).click(); await fill(page); await save(page); }

test("Admin schedules confirmed teams and public pages preserve the same Philippine time across browser refresh", async ({ page }) => {
  const errors = [], writes = []; page.on("pageerror", error => errors.push(error.message)); page.on("request", request => { if (!["GET", "HEAD"].includes(request.method())) writes.push(request.url()); });
  await setup(page); await login(page); await page.getByRole("link", { name: "Matches", exact: true }).first().click();
  await expect(page).toHaveURL(/#\/admin\/matches$/); await create(page);
  await expect(table(page)).toContainText("Demo Alpha"); await expect(table(page)).toContainText("10:00"); await expect(table(page)).toContainText("UTC+08:00");
  await page.reload(); await expect(table(page).locator("tbody tr")).toHaveCount(1);
  await page.setViewportSize({ width: 320, height: 950 });
  await page.goto("/#/schedule/mlbb-2026"); await expect(page.getByRole("region", { name: "Demo match schedule", exact: true })).toContainText("Demo lobby");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.getByRole("region", { name: "Demo match schedule", exact: true })).toContainText("10:00");
  for (const secret of ["demo@gmail.com", "Alpha-0", "1234"]) await expect(page.getByText(secret, { exact: false })).toHaveCount(0);
  await page.goto("/#/tournaments/mlbb/2026"); await expect(page.getByRole("heading", { name: "Rules", exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Demo match schedule", exact: true })).toContainText("Demo Beta");
  await expect(page.locator(".bracket-canvas")).toHaveCount(0); expect(errors).toEqual([]); expect(writes).toEqual([]);
});

test("organizer rejects overlaps, reschedules, filters and confirms terminal cancellation", async ({ page }) => {
  await setup(page); await login(page, "organizer"); await page.goto("/#/organizer/games/mlbb-2026"); await create(page);
  await page.getByRole("button", { name: "New match", exact: true }).click(); await fill(page, "Demo Gamma", "Demo Alpha");
  await page.getByRole("button", { name: "Save schedule", exact: true }).click(); await expect(form(page).getByRole("alert")).toContainText("overlapping");
  await form(page).getByLabel("Starts (PHT, UTC+08:00)", { exact: true }).fill("2099-06-15T11:00"); await form(page).getByLabel("Ends (PHT, UTC+08:00)", { exact: true }).fill("2099-06-15T12:00"); await save(page);
  const first = table(page).getByRole("row", { name: /Demo Alpha.*Demo Beta/ }); await first.getByRole("button", { name: "Edit schedule", exact: true }).click();
  await form(page).getByLabel("Starts (PHT, UTC+08:00)", { exact: true }).fill("2099-06-15T11:30"); await form(page).getByLabel("Ends (PHT, UTC+08:00)", { exact: true }).fill("2099-06-15T12:30");
  await page.getByRole("button", { name: "Save schedule", exact: true }).click(); await expect(form(page).getByRole("alert")).toContainText("overlapping");
  await form(page).getByLabel("Starts (PHT, UTC+08:00)", { exact: true }).fill("2099-06-15T13:00"); await form(page).getByLabel("Ends (PHT, UTC+08:00)", { exact: true }).fill("2099-06-15T14:00"); await save(page);
  page.once("dialog", dialog => dialog.dismiss()); await first.getByRole("button", { name: "Cancel match", exact: true }).click(); await expect(first).toContainText("Scheduled");
  page.once("dialog", dialog => dialog.accept()); await first.getByRole("button", { name: "Cancel match", exact: true }).click(); await expect(first).toContainText("Cancelled");
  await panel(page).getByLabel("Schedule status", { exact: true }).selectOption("Cancelled"); await panel(page).getByLabel("Schedule date (PHT)", { exact: true }).fill("2099-06-15");
  await expect(table(page).locator("tbody tr")).toHaveCount(1); await panel(page).getByLabel("Upcoming only", { exact: true }).check(); await expect(table(page)).toHaveCount(0);
  await panel(page).getByLabel("Upcoming only", { exact: true }).uncheck(); await panel(page).getByLabel("Schedule status", { exact: true }).selectOption(""); await expect(table(page).locator("tbody tr")).toHaveCount(2);
  await page.reload(); await expect(table(page)).toContainText("Cancelled");
  await page.goto("/#/schedule/mlbb-2026"); await expect(page.getByRole("region", { name: "Demo match schedule", exact: true })).toContainText("Cancelled");
});

test("reassignment revokes an open scheduling form and grants only the new organizer access", async ({ page, context }) => {
  const { a, b } = await setup(page); await login(page, "organizer"); await page.goto("/#/organizer/games/mlbb-2026"); await create(page);
  await table(page).getByRole("button", { name: "Edit schedule", exact: true }).click();
  const beta = await context.newPage(); await login(beta, "organizer", "beta"); await beta.goto("/#/organizer/games/mlbb-2026"); await expect(beta.getByRole("heading", { name: "Competition unavailable", exact: true })).toBeVisible();
  const owner = await context.newPage(); await login(owner);
  await owner.evaluate(async ({ a, b }) => { const { tournamentGames } = await import("/src/app/gameServices.js"); await tournamentGames.update("mlbb-2026", { primaryOrganizerId: b.id }, { confirmedReassignment: true, expectedOrganizerId: a.id }); }, { a, b });
  await expect(page.getByRole("heading", { name: "Competition unavailable", exact: true })).toBeVisible(); await expect(form(page)).toHaveCount(0);
  await expect(table(beta)).toContainText("Demo Alpha"); await beta.reload(); await expect(table(beta)).toContainText("Demo Beta");
});

test("eligibility changes retain the saved schedule, withhold it publicly and allow explicit correction", async ({ page, context }) => {
  const { teams } = await setup(page); await login(page); await page.goto("/#/admin/matches"); await create(page);
  const visitor = await context.newPage(); await visitor.goto("/#/schedule/mlbb-2026"); await expect(visitor.getByRole("region", { name: "Demo match schedule", exact: true })).toContainText("Demo Beta");
  await page.evaluate(async team => { const { managedTeams } = await import("/src/app/teamServices.js"); await managedTeams.update({ role: "admin" }, team.id, { name: "Draft Beta" }, { expected: team }); }, teams[1]);
  await expect(table(page)).toContainText("Needs review"); await expect(visitor.getByText("Demo Beta", { exact: false })).toHaveCount(0);
  await expect(visitor.getByText(/participant.*review/i)).toBeVisible();
  await table(page).getByRole("button", { name: "Edit schedule", exact: true }).click(); await form(page).getByLabel("Away team", { exact: true }).selectOption({ label: "Demo Gamma" }); await save(page);
  await expect(table(page)).toContainText("Scheduled"); await expect(visitor.getByRole("region", { name: "Demo match schedule", exact: true })).toContainText("Demo Gamma");
});

test("scheduling controls fit phones and failed writes never claim a saved schedule", async ({ page }) => {
  await setup(page); await login(page); await page.goto("/#/admin/matches"); await page.getByRole("button", { name: "New match", exact: true }).click(); await fill(page);
  for (const width of [320, 768, 1440]) { await page.setViewportSize({ width, height: 950 }); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); await expect(page.getByRole("button", { name: "Save schedule", exact: true })).toBeVisible(); }
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException("Demo quota", "QuotaExceededError"); }; });
  await page.getByRole("button", { name: "Save schedule", exact: true }).click(); await expect(form(page).getByRole("alert")).toBeVisible(); await expect(table(page)).toHaveCount(0);
  await page.reload(); await create(page); await table(page).getByRole("button", { name: "Edit schedule", exact: true }).click();
  await form(page).getByLabel("Venue or online lobby", { exact: true }).fill("Unsaved venue");
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException("Demo quota", "QuotaExceededError"); }; });
  await page.getByRole("button", { name: "Save schedule", exact: true }).click(); await expect(form(page).getByRole("alert")).toBeVisible(); await expect(table(page)).toContainText("Demo lobby"); await expect(table(page)).not.toContainText("Unsaved venue");
});
