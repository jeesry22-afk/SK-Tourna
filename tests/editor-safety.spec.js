import { test, expect } from "@playwright/test";

async function edit(page) {
  await page.goto("/#/admin-login");
  await page.getByLabel("Username", { exact: true }).fill("admin");
  await page.getByLabel("Password", { exact: true }).fill("admin123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByRole("link", { name: "Tournaments", exact: true }).click();
  await page.getByRole("button", { name: "Edit game SK MLBB 2026", exact: true }).click();
  return page.getByRole("form", { name: "Edit competition form", exact: true });
}

test("dirty competition cancel, sidebar and back reject without losing fields; saved form leaves cleanly", async ({ page }) => {
  const form = await edit(page);
  await form.getByLabel("Game title", { exact: true }).fill("Unfinished draft");
  for (const action of [
    () => form.getByRole("button", { name: "Cancel", exact: true }).click(),
    () => page.getByRole("link", { name: "Teams", exact: true }).click(),
    () => page.evaluate(() => history.back()),
  ]) {
    const dialog = page.waitForEvent("dialog", { timeout: 5000 });
    const acting = action();
    await (await dialog).dismiss(); await acting;
    await expect(page).toHaveURL(/#\/admin\/tournaments$/);
    await expect(form.getByLabel("Game title", { exact: true })).toHaveValue("Unfinished draft");
  }
  await form.getByRole("button", { name: "Save game", exact: true }).click();
  await expect(form).toHaveCount(0);
  await page.getByRole("link", { name: "Teams", exact: true }).click();
  await expect(page).toHaveURL(/#\/admin\/teams$/);
});

test("accepted dirty exit discards and unchanged editors do not prompt", async ({ page }) => {
  const form = await edit(page);
  await form.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(form).toHaveCount(0);
  await page.getByRole("button", { name: "Edit game SK MLBB 2026", exact: true }).click();
  await form.getByLabel("Game title", { exact: true }).fill("Discard this draft");
  const dialog = page.waitForEvent("dialog", { timeout: 5000 });
  const closing = form.getByRole("button", { name: "Cancel", exact: true }).click();
  await (await dialog).accept(); await closing;
  await expect(form).toHaveCount(0);
  await page.getByRole("button", { name: "Edit game SK MLBB 2026", exact: true }).click();
  await expect(form.getByLabel("Game title", { exact: true })).toHaveValue("SK MLBB 2026");
});

test("invalid competition fields describe their error and focus the first invalid field", async ({ page }) => {
  const form = await edit(page), title = form.getByLabel("Game title", { exact: true });
  await title.fill("");
  await form.getByRole("button", { name: "Save game", exact: true }).click();
  await expect(title).toHaveAttribute("aria-invalid", "true");
  await expect(title).toBeFocused();
  const description = await title.getAttribute("aria-describedby");
  await expect(form.getByRole("alert")).toHaveAttribute("id", description);
});

test("registration windows use PHT across browser timezones without moving stored instants", async ({ browser }) => {
  for (const timezoneId of ["Asia/Manila", "UTC", "America/New_York"]) {
    const context = await browser.newContext({ timezoneId, baseURL: "http://127.0.0.1:5197" });
    const page = await context.newPage();
    const form = await edit(page);
    await form.getByLabel("Registration opens (PHT, UTC+08:00)", { exact: true }).fill("2027-03-14T09:30");
    await form.getByLabel("Registration closes (PHT, UTC+08:00)", { exact: true }).fill("2027-03-15T09:30");
    await form.getByRole("button", { name: "Save game", exact: true }).click();
    await expect(form).toHaveCount(0);
    const stored = await page.evaluate(async () => {
      const { tournamentGames } = await import("/src/app/gameServices.js");
      return (await tournamentGames.list()).find(row => row.id === "mlbb-2026");
    });
    expect(stored.registrationOpensAt).toBe("2027-03-14T01:30:00.000Z");
    await page.getByRole("button", { name: "Edit game SK MLBB 2026", exact: true }).click();
    await expect(form.getByLabel("Registration opens (PHT, UTC+08:00)", { exact: true })).toHaveValue("2027-03-14T09:30");
    await form.getByRole("button", { name: "Save game", exact: true }).click();
    await context.close();
  }
});
