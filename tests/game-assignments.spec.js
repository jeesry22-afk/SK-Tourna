import { test, expect } from "@playwright/test";

async function adminLogin(page) {
  await page.goto("/#/admin-login");
  await page.getByLabel("Username", { exact: true }).fill("admin");
  await page.getByLabel("Password", { exact: true }).fill("admin123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/#\/admin$/);
}
async function addOrganizer(page, username, name) {
  await page.goto("/#/admin/organizers");
  await page.getByRole("button", { name: "New organizer", exact: true }).click();
  await page.getByLabel("Display name", { exact: true }).fill(name);
  await page.getByLabel("Username", { exact: true }).fill(username);
  await page.getByLabel("Demo password", { exact: true }).fill("demo-only");
  await page.getByRole("button", { name: "Save organizer", exact: true }).click();
  await expect(page.getByRole("form", { name: "Create organizer form", exact: true })).toHaveCount(0);
}
async function organizerLogin(page, username) {
  await page.goto("/#/organizer-login");
  await page.getByLabel("Username", { exact: true }).fill(username);
  await page.getByLabel("Password", { exact: true }).fill("demo-only");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/#\/organizer$/);
}
const competitionTable = page => page.getByRole("table", { name: "Tournament competitions", exact: true });
async function editGame(page, name) {
  await page.goto("/#/admin/tournaments");
  await page.getByRole("button", { name: `Edit game ${name}`, exact: true }).click();
  await expect(page.getByRole("form", { name: "Edit competition form", exact: true })).toBeVisible();
}
async function chooseOwner(page, name) { await page.getByRole("combobox", { name: "Primary organizer", exact: true }).selectOption({ label: name }); }
async function saveGame(page) {
  await page.getByRole("button", { name: "Save game", exact: true }).click();
  await expect(page.getByRole("form", { name: /competition form/ })).toHaveCount(0);
}

test("Admin creates and edits competitions within existing seasons and filters saved assignments", async ({ page }) => {
  await adminLogin(page); await addOrganizer(page, "alpha", "Organizer Alpha");
  await page.goto("/#/admin/tournaments");
  await expect(competitionTable(page).locator("tbody tr")).toHaveCount(12);
  await expect(competitionTable(page)).toContainText("SK MLBB 2026");
  await page.getByRole("button", { name: "New game", exact: true }).click();
  await page.getByRole("button", { name: "Save game", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Enter a game title");
  await page.getByLabel("Game title", { exact: true }).fill("Demo Community Cup");
  await page.getByRole("combobox", { name: "Season", exact: true }).selectOption("season-2025");
  await page.getByLabel("Venue", { exact: true }).fill("Test court");
  await page.getByRole("combobox", { name: "Visibility", exact: true }).selectOption("published");
  await page.getByRole("button", { name: "Save game", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Assign one active primary organizer");
  await chooseOwner(page, "Organizer Alpha"); await saveGame(page);
  await expect(competitionTable(page).locator("tbody tr")).toHaveCount(13);
  await page.reload(); await editGame(page, "Demo Community Cup");
  await expect(page.getByRole("combobox", { name: "Season", exact: true })).toBeDisabled();
  await expect(page.getByRole("combobox", { name: "Game type", exact: true })).toBeDisabled();
  await expect(page.getByLabel("Venue", { exact: true })).toHaveValue("Test court");
  await page.getByLabel("Game title", { exact: true }).fill("Edited Community Cup"); await saveGame(page);
  await page.getByRole("combobox", { name: "Filter season", exact: true }).selectOption("season-2025");
  await expect(competitionTable(page).locator("tbody tr")).toHaveCount(5);
  await page.getByRole("combobox", { name: "Filter organizer", exact: true }).selectOption({ label: "Organizer Alpha" });
  await expect(competitionTable(page).locator("tbody tr")).toHaveCount(1);
  await expect(competitionTable(page)).toContainText("Edited Community Cup");
  await page.getByRole("combobox", { name: "Assignment status", exact: true }).selectOption("unassigned");
  await expect(page.getByText("No competitions match these filters.", { exact: true })).toBeVisible();
  await page.getByRole("combobox", { name: "Filter organizer", exact: true }).selectOption("");
  await expect(competitionTable(page).locator("tbody tr")).toHaveCount(4);
});

test("assigned detail access follows confirmed reassignment and published ownership blocks deactivation", async ({ page, context }) => {
  await adminLogin(page); await addOrganizer(page, "alpha", "Organizer Alpha"); await addOrganizer(page, "beta", "Organizer Beta");
  await editGame(page, "SK MLBB 2026"); await chooseOwner(page, "Organizer Alpha");
  await page.getByRole("combobox", { name: "Visibility", exact: true }).selectOption("published"); await saveGame(page);
  await editGame(page, "SK MLBB 2025"); await chooseOwner(page, "Organizer Alpha"); await saveGame(page);
  const alpha = await context.newPage(), beta = await context.newPage();
  await organizerLogin(alpha, "alpha"); await organizerLogin(beta, "beta");
  await expect(alpha.getByRole("table", { name: "Assigned competitions", exact: true }).locator("tbody tr")).toHaveCount(2);
  await expect(beta.getByText("No assigned games yet", { exact: true })).toBeVisible();
  await alpha.goto("/#/organizer/games/basketball-2026");
  await expect(alpha.getByRole("heading", { name: "Competition unavailable", exact: true })).toBeVisible();
  await expect(alpha.getByRole("heading", { name: "SK BASKETBALL 2026", exact: true })).toHaveCount(0);
  await alpha.goto("/#/organizer"); await alpha.getByRole("table", { name: "Assigned competitions", exact: true }).getByRole("row", { name: /^SK MLBB 2026/ }).getByRole("link").click();
  await expect(alpha.getByRole("heading", { name: "SK MLBB 2026", exact: true })).toBeVisible();
  await alpha.reload(); await expect(alpha.getByRole("region", { name: "Game details", exact: true })).toContainText("Published");
  await editGame(page, "SK MLBB 2026"); await chooseOwner(page, "Organizer Beta");
  page.once("dialog", dialog => dialog.dismiss());
  await page.getByRole("button", { name: "Save game", exact: true }).click();
  await expect(page.getByRole("form", { name: "Edit competition form", exact: true })).toBeVisible();
  await expect(alpha.getByRole("heading", { name: "SK MLBB 2026", exact: true })).toBeVisible();
  page.once("dialog", dialog => dialog.accept()); await saveGame(page);
  await expect(competitionTable(page).getByRole("row", { name: /^SK MLBB 2026/ })).toContainText("Organizer Beta");
  await expect(alpha.getByRole("heading", { name: "Competition unavailable", exact: true })).toBeVisible();
  await expect(beta.getByRole("table", { name: "Assigned competitions", exact: true })).toContainText("SK MLBB 2026");
  await beta.goto("/#/organizer/games/mlbb-2025"); await expect(beta.getByRole("heading", { name: "Competition unavailable", exact: true })).toBeVisible();
  await alpha.goto("/#/organizer"); await alpha.reload();
  await expect(alpha.getByRole("table", { name: "Assigned competitions", exact: true }).locator("tbody tr")).toHaveCount(1);
  await expect(alpha.getByRole("table", { name: "Assigned competitions", exact: true })).toContainText("SK MLBB 2025");
  await page.goto("/#/admin/organizers"); page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Deactivate beta", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("published games");
  await expect(page.getByRole("button", { name: "Deactivate beta", exact: true })).toBeVisible();
});

test("draft deactivation retains its relationship and prevents publishing until corrected", async ({ page }) => {
  await adminLogin(page); await addOrganizer(page, "alpha", "Organizer Alpha");
  await editGame(page, "SK MLBB 2026"); await chooseOwner(page, "Organizer Alpha"); await saveGame(page);
  await page.goto("/#/admin/organizers"); page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Deactivate alpha", exact: true }).click();
  await expect(page.getByRole("button", { name: "Activate alpha", exact: true })).toBeVisible();
  await page.goto("/#/admin/tournaments");
  await page.getByRole("combobox", { name: "Filter organizer", exact: true }).selectOption({ label: "Organizer Alpha (inactive)" });
  await expect(competitionTable(page).locator("tbody tr")).toHaveCount(1);
  await expect(competitionTable(page)).toContainText("Inactive or missing");
  await page.getByRole("button", { name: "Edit game SK MLBB 2026", exact: true }).click();
  await page.getByRole("combobox", { name: "Visibility", exact: true }).selectOption("published");
  await page.getByRole("button", { name: "Save game", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("existing active organizer");
  await page.getByRole("combobox", { name: "Visibility", exact: true }).selectOption("draft");
  await chooseOwner(page, "Unassigned"); page.once("dialog", dialog => dialog.accept()); await saveGame(page);
  await expect(page.getByText("No competitions match these filters.", { exact: true })).toBeVisible();
  await page.getByRole("combobox", { name: "Filter organizer", exact: true }).selectOption("");
  await expect(competitionTable(page).getByRole("row", { name: /SK MLBB 2026/ })).toContainText("Unassigned");
});

test("competition forms, assigned lists and details remain contained on mobile and desktop", async ({ page }) => {
  await adminLogin(page); await addOrganizer(page, "alpha", "Organizer Alpha");
  await page.goto("/#/admin/tournaments"); await page.getByRole("button", { name: "New game", exact: true }).click();
  for (const width of [320, 768, 1440]) { await page.setViewportSize({ width, height: 950 }); await expect(page.locator("body")).toHaveJSProperty("scrollWidth", width); }
  await page.getByLabel("Game title", { exact: true }).fill("Responsive Cup"); await chooseOwner(page, "Organizer Alpha"); await saveGame(page);
  await organizerLogin(page, "alpha"); await page.getByRole("link", { name: /^Responsive Cup/ }).click();
  await expect(page.getByRole("heading", { name: "Responsive Cup", exact: true })).toBeVisible();
  for (const width of [320, 768, 1440]) { await page.setViewportSize({ width, height: 950 }); await expect(page.locator("body")).toHaveJSProperty("scrollWidth", width); }
});

test("failed competition persistence reports an error and preserves the saved title", async ({ page }) => {
  await adminLogin(page); await editGame(page, "SK MLBB 2026");
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) { if (key === "sk-tourna:demo:v1") throw Error("Quota exceeded"); return original.call(this, key, value); };
  });
  await page.getByLabel("Game title", { exact: true }).fill("Must not persist");
  await page.getByRole("button", { name: "Save game", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("could not be saved");
  page.once("dialog", async dialog => { expect(dialog.type()).toBe("beforeunload"); await dialog.accept(); });
  await page.reload(); await expect(competitionTable(page)).toContainText("SK MLBB 2026");
  await expect(competitionTable(page)).not.toContainText("Must not persist");
});

test("stale competition editor retains input, reload failures preserve it, and explicit reload allows reapply", async ({ page, context }) => {
  await adminLogin(page); await addOrganizer(page, "alpha", "Organizer Alpha");
  await editGame(page, "SK MLBB 2026"); await chooseOwner(page, "Organizer Alpha"); await saveGame(page);
  await editGame(page, "SK MLBB 2026");
  const other = await context.newPage(); await adminLogin(other); await editGame(other, "SK MLBB 2026");
  const form = other.getByRole("form", { name: "Edit competition form", exact: true });
  await form.getByLabel("Game title", { exact: true }).fill("Unsaved second editor title");
  await form.getByLabel("Team capacity", { exact: true }).fill("7");
  await page.getByLabel("Game title", { exact: true }).fill("Newer saved title");
  await page.getByLabel("Team capacity", { exact: true }).fill("3");
  await page.getByLabel("Visibility", { exact: true }).selectOption("published"); await saveGame(page);
  await form.getByRole("button", { name: "Save game", exact: true }).click();
  await expect(form.getByRole("alert")).toContainText("This competition changed since it was opened");
  await expect(form.getByLabel("Game title", { exact: true })).toHaveValue("Unsaved second editor title");
  await expect(form.getByLabel("Team capacity", { exact: true })).toHaveValue("7");
  await expect(form.getByLabel("Visibility", { exact: true })).toHaveValue("draft");
  await expect(competitionTable(page)).toContainText("Newer saved title");
  await expect(competitionTable(page)).not.toContainText("Unsaved second editor title");
  for (const width of [320, 1440]) {
    await other.setViewportSize({ width, height: 950 });
    await expect(form.getByRole("button", { name: "Reload saved competition", exact: true })).toBeVisible();
    expect(await other.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await other.screenshot({ path: `test-results/competition-stale-conflict-${width}.png`, fullPage: true });
  }

  await other.evaluate(async () => {
    const { tournamentGames } = await import("/src/app/gameServices.js");
    window.restoreCompetitionList = tournamentGames.list;
    tournamentGames.list = async () => { throw Error("Reload refused for test"); };
  });
  await form.getByRole("button", { name: "Reload saved competition", exact: true }).click();
  await expect(form.getByRole("alert")).toContainText("Reload refused for test");
  await expect(form.getByLabel("Game title", { exact: true })).toHaveValue("Unsaved second editor title");
  await expect(form.getByLabel("Team capacity", { exact: true })).toHaveValue("7");
  await other.evaluate(async () => {
    const { tournamentGames } = await import("/src/app/gameServices.js");
    tournamentGames.list = window.restoreCompetitionList; delete window.restoreCompetitionList;
  });
  await form.getByRole("button", { name: "Reload saved competition", exact: true }).click();
  await expect(form.getByLabel("Game title", { exact: true })).toHaveValue("Newer saved title");
  await expect(form.getByLabel("Team capacity", { exact: true })).toHaveValue("3");
  await expect(form.getByLabel("Visibility", { exact: true })).toHaveValue("published");
  await form.getByLabel("Game title", { exact: true }).fill("Explicitly reapplied title"); await saveGame(other);
  await other.reload(); await editGame(other, "Explicitly reapplied title");
  await expect(form.getByLabel("Team capacity", { exact: true })).toHaveValue("3");
  await expect(form.getByLabel("Visibility", { exact: true })).toHaveValue("published");
});
