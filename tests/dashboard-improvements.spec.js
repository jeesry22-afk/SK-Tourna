import { test, expect } from "@playwright/test";

async function login(page) {
  await page.goto("/#/admin-login");
  await page.getByLabel("Username", { exact: true }).fill("admin");
  await page.getByLabel("Password", { exact: true }).fill("admin123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

test("dashboard reflects saved submissions and teams, and reports failed reads as unavailable", async ({ page }) => {
  await login(page);
  await expect(page.locator(".admin-metric > strong")).toHaveText(["12", "0", "0", "0"]);
  const ids = await page.evaluate(async () => {
    const { organizerAccounts } = await import("/src/app/organizerServices.js");
    const { tournamentGames } = await import("/src/app/gameServices.js");
    const { registrations } = await import("/src/app/registrationServices.js");
    const owner = await organizerAccounts.create({ displayName: "Dashboard demo", username: "dashboard-demo", password: "demo-only" });
    await tournamentGames.update("mlbb-2026", { primaryOrganizerId: owner.id, visibility: "published", minPlayers: 1, maxPlayers: 1 });
    const row = await registrations.submit("mlbb-2026", { teamName: "Dashboard team", email: "demo@gmail.com", logo: { name: "demo.png", type: "image/png", size: 100 }, players: [{ name: "Demo player", gameId: "dashboard-1", zone: "1234", birthDate: "", jersey: "" }] });
    return { registrationId: row.id };
  });
  await expect(page.locator(".admin-metric > strong")).toHaveText(["12", "1", "0", "0"]);
  await expect(page.getByRole("link", { name: /Pending registrations/ })).toHaveAttribute("href", "#/admin/registrations?status=Pending");
  await page.evaluate(async ({ registrationId }) => {
    const { registrations } = await import("/src/app/registrationServices.js");
    const { managedTeams } = await import("/src/app/teamServices.js");
    await registrations.review({ role: "admin" }, registrationId, "Approved");
    await managedTeams.fromRegistration({ role: "admin" }, registrationId);
  }, ids);
  await expect(page.locator(".admin-metric > strong")).toHaveText(["12", "0", "1", "0"]);
  await expect(page.getByRole("link", { name: /1 lineup needs confirmation/ })).toBeVisible();
  await page.reload();
  await expect(page.locator(".admin-metric > strong")).toHaveText(["12", "0", "1", "0"]);
  await page.evaluate(() => {
    const original = Storage.prototype.getItem;
    Storage.prototype.getItem = function (key) { if (key === "sk-tourna:demo:v1") throw Error("Read unavailable"); return original.call(this, key); };
    window.dispatchEvent(new Event("focus"));
  });
  await expect(page.getByRole("alert")).toContainText("cannot be read");
  await expect(page.locator(".admin-metric > strong")).toHaveText(["—", "—", "—", "—"]);
});

test("published saved season dates reach the public heading while blank and unpublished dates retain fixtures", async ({ page }) => {
  await page.goto("/#/tournaments/mlbb/2026");
  const original = await page.locator(".season-hero p").innerText();
  await page.evaluate(async () => {
    const { organizerAccounts } = await import("/src/app/organizerServices.js");
    const { tournamentGames } = await import("/src/app/gameServices.js");
    const owner = await organizerAccounts.create({ displayName: "Date demo", username: "date-demo", password: "demo-only" });
    await tournamentGames.update("mlbb-2026", { primaryOrganizerId: owner.id, visibility: "published", date: "December 12–14, 2026" });
  });
  await expect(page.locator(".season-hero p")).toHaveText("December 12–14, 2026");
  await page.reload();
  await expect(page.locator(".season-hero p")).toHaveText("December 12–14, 2026");
  await page.evaluate(async () => { const { tournamentGames } = await import("/src/app/gameServices.js"); await tournamentGames.update("mlbb-2026", { date: "" }); });
  await expect(page.locator(".season-hero p")).toHaveText(original);
  await page.evaluate(async () => { const { tournamentGames } = await import("/src/app/gameServices.js"); await tournamentGames.update("mlbb-2026", { date: "Private draft date", visibility: "draft" }); });
  await expect(page.locator(".season-hero p")).toHaveText(original);
});
