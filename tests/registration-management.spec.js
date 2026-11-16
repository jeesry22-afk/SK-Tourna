import { test, expect } from "@playwright/test";

const logo = { name: "demo.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aY9sAAAAASUVORK5CYII=", "base64") };
async function setup(page, { capacity = 2 } = {}) {
  await page.goto("/");
  return page.evaluate(async capacity => {
    const { organizerAccounts } = await import("/src/app/organizerServices.js");
    const { tournamentGames } = await import("/src/app/gameServices.js");
    const a = await organizerAccounts.create({ displayName: "Alpha", username: "alpha", password: "demo-only" });
    const b = await organizerAccounts.create({ displayName: "Beta", username: "beta", password: "demo-only" });
    await tournamentGames.update("mlbb-2026", { visibility: "published", primaryOrganizerId: a.id, capacity });
    return { a, b };
  }, capacity);
}
async function fillTeam(page, teamName = "Demo team", prefix = "p") {
  await page.getByLabel("Team name", { exact: true }).fill(teamName);
  await page.getByLabel("Representative’s Gmail").fill("demo@gmail.com");
  await page.getByLabel("Team logo", { exact: true }).setInputFiles(logo);
  for (const [i, player] of (await page.locator(".player-entry").all()).entries()) {
    await player.getByLabel("Player name / IGN").fill(`Demo player ${i}`);
    await player.getByLabel("In-game ID", { exact: true }).fill(`${prefix}${i}`);
    await player.getByLabel("Server / zone ID").fill("1234");
  }
  await page.getByRole("checkbox").check();
}
async function login(page, role, username = "alpha") {
  await page.goto(`/#/${role === "admin" ? "admin" : "organizer"}-login`);
  await page.getByLabel("Username", { exact: true }).fill(role === "admin" ? "admin" : username);
  await page.getByLabel("Password", { exact: true }).fill(role === "admin" ? "admin123" : "demo-only");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`#/${role}$`));
}

test("public demo submission persists, Admin and assigned organizer inspect and review the same record", async ({ page }) => {
  const errors = [], writes = []; page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => { if (!["GET", "HEAD"].includes(request.method())) writes.push(request.url()); });
  await setup(page); await page.goto("/#/tournaments");
  await page.getByRole("link", { name: "Demo registrations", exact: true }).click();
  await page.getByRole("link", { name: "Register for SK MLBB 2026", exact: true }).click();
  await fillTeam(page); await page.getByRole("button", { name: "Submit demo registration", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Saved in this browser only");
  await page.reload(); await expect(page.getByText("1 demo slots available", { exact: true })).toBeVisible();
  await fillTeam(page, "  DEMO TEAM  ", "different");
  await page.getByRole("button", { name: "Submit demo registration", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("already has");
  page.once("dialog", async dialog => { expect(dialog.type()).toBe("confirm"); expect(dialog.message()).toContain("unsaved changes"); await dialog.accept(); });
  await login(page, "admin"); await page.goto("/#/admin/registrations");
  await expect(page.getByRole("table", { name: "Registration queue", exact: true })).toContainText("Demo team");
  await page.getByRole("button", { name: "Inspect Demo team", exact: true }).click();
  await expect(page.getByRole("region", { name: "Registration details", exact: true })).toContainText("demo@gmail.com");
  await expect(page.getByRole("region", { name: "Registration details", exact: true })).toContainText("Demo player 0");
  await login(page, "organizer"); await page.goto("/#/organizer/games/mlbb-2026");
  await page.getByRole("button", { name: "Inspect Demo team", exact: true }).click();
  page.once("dialog", dialog => dialog.accept()); await page.getByRole("button", { name: "Approve registration", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Approved");
  await page.reload(); await page.getByLabel("Registration status", { exact: true }).selectOption("Approved");
  await expect(page.getByRole("table", { name: "Registration queue", exact: true })).toContainText("Approved");
  expect(errors).toEqual([]); expect(writes).toEqual([]);
});

test("rejection releases a full slot, reassignment revokes open queues, and Admin filters follow current owner", async ({ page, context }) => {
  const { a, b } = await setup(page, { capacity: 1 });
  await page.goto("/#/tournaments/mlbb/2026/register"); await fillTeam(page);
  await page.getByRole("button", { name: "Submit demo registration", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Pending Organizer Review", exact: true })).toBeVisible();
  const visitor = await context.newPage(); await visitor.goto("/#/registrations/mlbb-2026");
  await expect(visitor.getByRole("heading", { name: "Online registration unavailable", exact: true })).toBeVisible();
  await expect(visitor.getByText(/All available team slots/)).toBeVisible();
  await login(page, "organizer"); await page.goto("/#/organizer/games/mlbb-2026");
  await page.getByRole("button", { name: "Inspect Demo team", exact: true }).click();
  const owner = await context.newPage(); await login(owner, "admin");
  await owner.evaluate(async ({ a, b }) => {
    const { tournamentGames } = await import("/src/app/gameServices.js");
    await tournamentGames.update("mlbb-2026", { primaryOrganizerId: b.id }, { confirmedReassignment: true, expectedOrganizerId: a.id });
  }, { a, b });
  await expect(page.getByRole("heading", { name: "Competition unavailable", exact: true })).toBeVisible();
  await expect(page.getByText("demo@gmail.com", { exact: true })).toHaveCount(0);
  await page.goto("/#/organizer"); await page.getByRole("button", { name: "Log out", exact: true }).click();
  await login(page, "organizer", "beta"); await page.goto("/#/organizer/games/mlbb-2026");
  await page.getByRole("button", { name: "Inspect Demo team", exact: true }).click();
  await page.getByLabel("Rejection reason (optional)").fill("Demo correction needed");
  page.once("dialog", dialog => dialog.dismiss()); await page.getByRole("button", { name: "Reject registration", exact: true }).click();
  await expect(page.getByRole("button", { name: "Approve registration", exact: true })).toBeVisible();
  page.once("dialog", dialog => dialog.accept()); await page.getByRole("button", { name: "Reject registration", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Rejected");
  await visitor.reload(); await expect(visitor.getByRole("button", { name: "Submit demo registration", exact: true })).toBeVisible();
  await owner.goto("/#/admin/registrations");
  await owner.getByLabel("Registration organizer", { exact: true }).selectOption(a.id);
  await expect(owner.getByRole("table", { name: "Registration queue", exact: true }).locator("tbody tr")).toHaveCount(0);
  await owner.getByLabel("Registration organizer", { exact: true }).selectOption(b.id);
  await owner.getByLabel("Registration competition", { exact: true }).selectOption("mlbb-2026");
  await owner.getByLabel("Registration status", { exact: true }).selectOption("Rejected");
  await expect(owner.getByRole("table", { name: "Registration queue", exact: true })).toContainText("Demo team");
  await owner.getByRole("button", { name: "Inspect Demo team", exact: true }).click();
  await expect(owner.getByText("Rejection reason: Demo correction needed", { exact: true })).toBeVisible();
  await expect(owner.getByRole("button", { name: "Approve registration", exact: true })).toHaveCount(0);
});

test("demo capacity and window settings persist and closed competitions refuse public forms", async ({ page }) => {
  await setup(page); await login(page, "admin"); await page.goto("/#/admin/tournaments");
  await page.getByRole("button", { name: "Edit game SK MLBB 2026", exact: true }).click();
  await page.getByLabel("Team capacity", { exact: true }).fill("3");
  await page.getByLabel("Registration opens (PHT, UTC+08:00)", { exact: true }).fill("2099-01-01T12:00");
  await page.getByRole("button", { name: "Save game", exact: true }).click();
  await expect(page.getByRole("form", { name: "Edit competition form", exact: true })).toHaveCount(0);
  await page.reload(); await page.getByRole("button", { name: "Edit game SK MLBB 2026", exact: true }).click();
  await expect(page.getByLabel("Team capacity", { exact: true })).toHaveValue("3");
  await expect(page.getByLabel("Registration opens (PHT, UTC+08:00)", { exact: true })).toHaveValue("2099-01-01T12:00");
  await page.goto("/#/registrations/mlbb-2026");
  await expect(page.getByRole("heading", { name: "Online registration unavailable", exact: true })).toBeVisible();
  await expect(page.locator(".registration-form")).toHaveCount(0);
});

test("failed registration save never shows confirmation and management fits small screens", async ({ page }) => {
  await setup(page); await page.goto("/#/registrations/mlbb-2026"); await fillTeam(page);
  await page.evaluate(() => { Storage.prototype.setItem = function () { throw new DOMException("Demo quota", "QuotaExceededError"); }; });
  await page.getByRole("button", { name: "Submit demo registration", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText(/save|storage|write/i);
  await expect(page.getByRole("heading", { name: "Pending Organizer Review", exact: true })).toHaveCount(0);
  await page.reload(); await fillTeam(page); await page.getByRole("button", { name: "Submit demo registration", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Pending Organizer Review", exact: true })).toBeVisible();
  await login(page, "admin"); await page.goto("/#/admin/registrations");
  await page.getByRole("button", { name: "Inspect Demo team", exact: true }).click();
  for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 950 });
    await expect(page.getByRole("button", { name: "Approve registration", exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.evaluate(() => { Storage.prototype.setItem = function () { throw new DOMException("Demo quota", "QuotaExceededError"); }; });
  page.once("dialog", dialog => dialog.accept()); await page.getByRole("button", { name: "Approve registration", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText(/save|storage|write/i);
  await expect(page.getByRole("table", { name: "Registration queue", exact: true })).toContainText("Pending");
  await expect(page.getByText("Approved registration saved in this browser.", { exact: true })).toHaveCount(0);
  await page.reload(); await page.getByRole("button", { name: "Inspect Demo team", exact: true }).click();
  page.once("dialog", dialog => dialog.accept()); await page.getByRole("button", { name: "Approve registration", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Approved registration saved in this browser.");
});

test("new competitions are selectable, draft competitions stay hidden, and damaged data never falls back to a fake submission", async ({ page }) => {
  const { a } = await setup(page);
  const id = await page.evaluate(async a => {
    const { tournamentGames } = await import("/src/app/gameServices.js");
    await tournamentGames.create({ name: "Hidden draft", seasonId: "season-2026", gameTypeId: "mlbb" });
    const game = await tournamentGames.create({ name: "New demo cup", seasonId: "season-2026", gameTypeId: "mlbb", status: "Registration open", visibility: "published", primaryOrganizerId: a.id });
    return game.id;
  }, a);
  await page.goto("/#/registrations");
  await expect(page.getByText("Hidden draft", { exact: true })).toHaveCount(0);
  await page.getByRole("link", { name: "Register for New demo cup", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/registrations/${id}$`));
  await fillTeam(page); await page.getByRole("button", { name: "Submit demo registration", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Pending Organizer Review", exact: true })).toBeVisible();
  await page.evaluate(() => localStorage.setItem("sk-tourna:demo:v1", "{damaged-demo"));
  await page.goto("/#/tournaments/mlbb/2026/register");
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.getByRole("button", { name: /Preview submission|Submit demo registration/ })).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem("sk-tourna:demo:v1"))).toBe("{damaged-demo");
});

test("published season availability uses held slots and revalidation preserves an unfinished form", async ({ page }) => {
  await setup(page, { capacity: 1 });
  await page.goto("/#/tournaments/mlbb/2026");
  await expect(page.getByLabel("1 slots available", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Register Now", exact: true }).click();
  await fillTeam(page); await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.getByLabel("Team name", { exact: true })).toHaveValue("Demo team");
  await page.getByRole("button", { name: "Submit demo registration", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Pending Organizer Review", exact: true })).toBeVisible();
  await page.goto("/#/tournaments/mlbb/2026");
  await expect(page.getByLabel("0 slots available", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Registration Full", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Register Now", exact: true })).toHaveCount(0);
});
