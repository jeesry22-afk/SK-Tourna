import { test, expect } from "@playwright/test";

async function setup(page) {
  await page.goto("/");
  return page.evaluate(async () => {
    const { organizerAccounts } = await import("/src/app/organizerServices.js");
    const { tournamentGames } = await import("/src/app/gameServices.js");
    const { registrations } = await import("/src/app/registrationServices.js");
    const a = await organizerAccounts.create({ displayName: "Alpha", username: "alpha", password: "demo-only" });
    const b = await organizerAccounts.create({ displayName: "Beta", username: "beta", password: "demo-only" });
    await tournamentGames.update("mlbb-2026", { visibility: "published", primaryOrganizerId: a.id });
    const registration = await registrations.submit("mlbb-2026", { teamName: "Demo team", email: "demo@gmail.com", logo: { name: "demo.png", type: "image/png", size: 100 }, players: Array.from({ length: 5 }, (_, i) => ({ name: `Demo player ${i}`, gameId: `demo-${i}`, zone: "1234", birthDate: "", jersey: "" })) });
    await registrations.review({ role: "admin" }, registration.id, "Approved");
    return { a, b, registration };
  });
}
async function login(page, role = "organizer", username = "alpha") {
  await page.goto(`/#/${role}-login`);
  await page.getByLabel("Username", { exact: true }).fill(role === "admin" ? "admin" : username);
  await page.getByLabel("Password", { exact: true }).fill(role === "admin" ? "admin123" : "demo-only");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`#/${role}$`));
}
const table = page => page.getByRole("table", { name: "Managed teams", exact: true });
async function create(page, registrationId) {
  await page.getByLabel("Approved registration", { exact: true }).selectOption(registrationId);
  await page.getByRole("button", { name: "Create team", exact: true }).click();
  await expect(page.getByRole("form", { name: "Edit team and lineup", exact: true })).toBeVisible();
}
async function save(page) {
  await page.getByRole("button", { name: "Save team", exact: true }).click();
  await expect(page.getByRole("form", { name: "Edit team and lineup", exact: true })).toHaveCount(0);
}

test("assigned organizer creates, edits, confirms and persists a team and roster; public lineup is private-field safe", async ({ page }) => {
  const errors = []; page.on("pageerror", error => errors.push(error.message));
  const { registration } = await setup(page); await login(page); await page.goto("/#/organizer/games/mlbb-2026");
  await create(page, registration.id);
  await page.getByLabel("Team name", { exact: true }).fill("Renamed demo team");
  await page.getByLabel("Representative name", { exact: true }).fill("Demo representative");
  await page.getByLabel("Representative Gmail", { exact: true }).fill("edited@gmail.com");
  await page.getByLabel("Captain", { exact: true }).selectOption({ label: "Demo player 0" });
  await page.getByRole("button", { name: "Add player", exact: true }).click();
  await expect(page.getByRole("button", { name: "Add player", exact: true })).toBeDisabled();
  const added = page.getByRole("group", { name: "Roster player 6", exact: true });
  await added.getByLabel("Player name", { exact: true }).fill("Demo substitute");
  await added.getByLabel("In-game ID", { exact: true }).fill("substitute-id");
  await added.getByLabel("Server / zone", { exact: true }).fill("1234");
  await save(page); await expect(table(page)).toContainText("Renamed demo team");
  page.once("dialog", dialog => dialog.accept()); await page.getByRole("button", { name: "Confirm lineup Renamed demo team", exact: true }).click();
  await expect(table(page)).toContainText("Confirmed"); await page.reload(); await expect(table(page)).toContainText("Confirmed");
  await page.goto("/#/lineups/mlbb-2026");
  await page.getByRole("button", { name: "View Renamed demo team lineup", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Renamed demo team", exact: true });
  await expect(dialog).toContainText("Demo substitute"); await expect(dialog).toContainText("Captain");
  for (const secret of ["edited@gmail.com", "demo@gmail.com", "substitute-id", "1234"]) await expect(page.getByText(secret, { exact: false })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.goto("/#/organizer/games/mlbb-2026"); await page.getByRole("button", { name: "Edit team Renamed demo team", exact: true }).click();
  page.once("dialog", dialog => dialog.dismiss()); await page.getByRole("button", { name: "Remove player 6", exact: true }).click();
  await expect(page.getByRole("group", { name: "Roster player 6", exact: true })).toBeVisible();
  page.once("dialog", dialog => dialog.accept()); await page.getByRole("button", { name: "Remove player 6", exact: true }).click();
  await save(page); await expect(table(page)).toContainText("Draft");
  await page.goto("/#/lineups/mlbb-2026"); await expect(page.getByRole("button", { name: "View Renamed demo team lineup", exact: true })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("Admin oversight filters, incomplete confirmation refusal and configured roster bounds", async ({ page }) => {
  const { registration, a } = await setup(page); await login(page, "admin"); await page.goto("/#/admin/teams");
  await create(page, registration.id); await save(page);
  page.once("dialog", dialog => dialog.accept()); await page.getByRole("button", { name: "Confirm lineup Demo team", exact: true }).click();
  await expect(page.getByRole("region", { name: "Teams and lineups", exact: true }).getByRole("alert")).toContainText("captain");
  await page.getByLabel("Search teams", { exact: true }).fill("not-a-team"); await expect(table(page)).toHaveCount(0);
  await page.getByLabel("Search teams", { exact: true }).fill("Demo");
  await page.getByLabel("Team organizer", { exact: true }).selectOption(a.id);
  await page.getByLabel("Team competition", { exact: true }).selectOption("mlbb-2026");
  await expect(table(page)).toContainText("Demo team");
  await page.goto("/#/admin/tournaments"); await page.getByRole("button", { name: "Edit game SK MLBB 2026", exact: true }).click();
  await page.getByLabel("Minimum players", { exact: true }).fill("6"); await page.getByLabel("Maximum players", { exact: true }).fill("8");
  await page.getByRole("button", { name: "Save game", exact: true }).click(); await expect(page.getByRole("form", { name: "Edit competition form", exact: true })).toHaveCount(0);
  await page.goto("/#/admin/teams"); await page.getByRole("button", { name: "Edit team Demo team", exact: true }).click();
  await expect(page.getByText("Roster bounds: 6–8 players.", { exact: true })).toBeVisible();
});

test("reassignment hides open team forms; corrected sources need explicit replacement and refresh", async ({ page, context }) => {
  const { a, b, registration } = await setup(page); await login(page); await page.goto("/#/organizer/games/mlbb-2026"); await create(page, registration.id); await save(page);
  await page.getByRole("button", { name: "Edit team Demo team", exact: true }).click();
  const admin = await context.newPage(); await login(admin, "admin");
  await admin.evaluate(async ({ a, b }) => { const { tournamentGames } = await import("/src/app/gameServices.js"); await tournamentGames.update("mlbb-2026", { primaryOrganizerId: b.id }, { confirmedReassignment: true, expectedOrganizerId: a.id }); }, { a, b });
  await expect(page.getByRole("heading", { name: "Competition unavailable", exact: true })).toBeVisible(); await expect(page.getByRole("form", { name: "Edit team and lineup", exact: true })).toHaveCount(0);
  await admin.evaluate(async id => { const { demoStore } = await import("/src/app/demoStore.js"); await demoStore.update("registrations", id, { teamName: "Corrected source" }); }, registration.id);
  await admin.goto("/#/admin/teams"); await expect(table(admin)).toContainText("Needs review");
  admin.once("dialog", dialog => dialog.dismiss()); await admin.getByRole("button", { name: "Reimport registration Demo team", exact: true }).click();
  await expect(table(admin)).toContainText("Demo team");
  admin.once("dialog", dialog => dialog.accept()); await admin.getByRole("button", { name: "Reimport registration Demo team", exact: true }).click();
  await expect(table(admin)).toContainText("Corrected source"); await admin.reload(); await expect(table(admin)).toContainText("Corrected source");
});

test("saved competition lineup replaces fixture players safely and management fits phones", async ({ page }) => {
  const { registration } = await setup(page); await login(page, "admin"); await page.goto("/#/admin/teams"); await create(page, registration.id);
  await page.getByLabel("Captain", { exact: true }).selectOption({ label: "Demo player 0" }); await save(page);
  page.once("dialog", dialog => dialog.accept()); await page.getByRole("button", { name: "Confirm lineup Demo team", exact: true }).click();
  await expect(table(page)).toContainText("Confirmed");
  await page.evaluate(async () => { const { tournamentGames } = await import("/src/app/gameServices.js"); await tournamentGames.update("mlbb-2026", { status: "In progress" }); });
  await page.goto("/#/tournaments/mlbb/2026"); await page.getByRole("button", { name: "Lineups", exact: true }).click();
  await expect(page.locator(".lineup-card")).toHaveCount(1); await page.getByRole("button", { name: "View Demo team lineup", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Demo team", exact: true }).locator("li")).toHaveCount(5);
  await page.goto("/#/admin/teams"); await page.getByRole("button", { name: "Edit team Demo team", exact: true }).click();
  for (const width of [320, 768, 1440]) { await page.setViewportSize({ width, height: 950 }); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); await expect(page.getByRole("button", { name: "Save team", exact: true })).toBeVisible(); }
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw Error("Demo storage blocked"); }; });
  await page.getByLabel("Team name", { exact: true }).fill("Unsaved"); await page.getByRole("button", { name: "Save team", exact: true }).click();
  await expect(page.getByRole("form", { name: "Edit team and lineup", exact: true }).getByRole("alert")).toBeVisible(); await expect(table(page)).toContainText("Demo team");
});

test("basketball roster fields and possible duplicate review stay private while public jerseys are displayed", async ({ page }) => {
  const { a } = await setup(page);
  const registrationId = await page.evaluate(async a => {
    const { demoStore } = await import("/src/app/demoStore.js");
    const { tournamentGames } = await import("/src/app/gameServices.js");
    await tournamentGames.update("basketball-2026", { visibility: "published", primaryOrganizerId: a.id });
    const registration = await demoStore.create("registrations", { teamName: "Court demo", email: "court-demo@gmail.com", logo: { name: "demo.png", type: "image/png", size: 100 }, tournamentGameId: "basketball-2026", status: "Approved", submittedAt: new Date().toISOString(), reviewedAt: new Date().toISOString(), reviewedBy: { role: "admin" }, rejectionReason: "", players: Array.from({ length: 5 }, (_, i) => ({ name: i < 2 ? "Matching name" : `Court player ${i}`, gameId: "", zone: "", birthDate: "2000-01-01", jersey: String(i + 1) })) });
    return registration.id;
  }, a);
  await login(page, "admin"); await page.goto("/#/admin/teams"); await create(page, registrationId);
  await expect(page.getByText("Possible duplicate basketball identities require human review.", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Birth date", { exact: true })).toHaveCount(5);
  await page.getByLabel("Captain", { exact: true }).selectOption({ index: 1 }); await save(page);
  const dialogs = []; page.on("dialog", async dialog => { dialogs.push(dialog.message()); await dialog.accept(); });
  await page.getByRole("button", { name: "Confirm lineup Court demo", exact: true }).click();
  await expect(table(page)).toContainText("Confirmed"); expect(dialogs).toHaveLength(2); expect(dialogs[1]).toContain("distinct players");
  await page.goto("/#/lineups/basketball-2026"); await page.getByRole("button", { name: "View Court demo lineup", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Court demo", exact: true })).toContainText("Jersey 1");
  await expect(page.getByText("2000-01-01", { exact: false })).toHaveCount(0); await expect(page.getByText("court-demo@gmail.com", { exact: false })).toHaveCount(0);
});
