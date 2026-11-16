import { test, expect } from "@playwright/test";

async function signInAdmin(page) {
  await page.goto("/#/admin-login");
  await page.getByLabel("Username", { exact: true }).fill("admin");
  await page.getByLabel("Password", { exact: true }).fill("admin123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/#\/admin$/);
}
async function createOrganizer(page, username = "organizer1", name = "Demo Organizer") {
  await page.goto("/#/admin/organizers");
  await page.getByRole("button", { name: "New organizer", exact: true }).click();
  await page.getByLabel("Display name", { exact: true }).fill(name);
  await page.getByLabel("Username", { exact: true }).fill(username);
  await page.getByLabel("Demo password", { exact: true }).fill("organizer123");
  await page.getByRole("button", { name: "Save organizer", exact: true }).click();
  await expect(page.getByRole("form", { name: "Create organizer form" })).toHaveCount(0);
  await expect(page.getByRole("table", { name: "Organizer accounts", exact: true })).toContainText(name);
}
async function signInOrganizer(page, username = "organizer1", password = "organizer123") {
  await page.goto("/#/organizer-login");
  await page.getByLabel("Username", { exact: true }).fill(username);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

test("Admin creates, edits, filters and confirms deactivation of persistent organizer accounts", async ({ page }) => {
  await signInAdmin(page);
  await page.getByRole("navigation", { name: "Admin navigation", exact: true }).getByRole("link", { name: "Organizers", exact: true }).click();
  await expect(page.getByText("No organizer accounts yet.", { exact: false })).toBeVisible();
  await createOrganizer(page);
  await expect(page.getByRole("button", { name: "New organizer", exact: true })).toBeFocused();
  await page.reload();
  await expect(page.getByRole("table", { name: "Organizer accounts", exact: true })).toContainText("organizer1");
  await page.getByRole("button", { name: "New organizer", exact: true }).click();
  await page.getByLabel("Display name", { exact: true }).fill("Duplicate Test");
  await page.getByLabel("Username", { exact: true }).fill("ORGANIZER1");
  await page.getByLabel("Demo password", { exact: true }).fill("organizer123");
  await page.getByRole("button", { name: "Save organizer", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("already in use");
  page.once("dialog", async dialog => { expect(dialog.message()).toContain("unsaved changes"); await dialog.accept(); });
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.getByRole("button", { name: "Edit organizer1", exact: true }).click();
  await page.getByLabel("Display name", { exact: true }).fill("Edited Demo Organizer");
  await page.getByLabel("Username", { exact: true }).fill("renamed");
  await page.getByRole("button", { name: "Save organizer", exact: true }).click();
  await expect(page.getByRole("table", { name: "Organizer accounts", exact: true })).toContainText("Edited Demo Organizer");
  await createOrganizer(page, "organizer2", "Second Demo");
  await page.getByLabel("Search organizers").fill("renamed");
  await expect(page.locator(".admin-table tbody tr")).toHaveCount(1);
  page.once("dialog", dialog => dialog.dismiss());
  await page.getByRole("button", { name: "Deactivate renamed", exact: true }).click();
  await expect(page.getByRole("button", { name: "Deactivate renamed", exact: true })).toBeVisible();
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Deactivate renamed", exact: true }).click();
  await expect(page.getByRole("button", { name: "Activate renamed", exact: true })).toBeVisible();
  await page.getByLabel("Status", { exact: true }).selectOption("active");
  await expect(page.getByText("No organizers match your filters.", { exact: true })).toBeVisible();
  await page.getByLabel("Status", { exact: true }).selectOption("inactive");
  await expect(page.locator(".admin-table tbody tr")).toHaveCount(1);
  await page.reload();
  await expect(page.getByRole("row", { name: /Edited Demo Organizer/ })).toContainText("Inactive");
  await page.getByRole("button", { name: "Activate renamed", exact: true }).click();
  await expect(page.getByRole("row", { name: /Edited Demo Organizer/ })).toContainText("Active");
  await expect(page.getByRole("table", { name: "Organizer accounts", exact: true })).not.toContainText("organizer123");
});

test("organizer login validates credentials, survives refresh, and logout protects history", async ({ page }) => {
  const errors = []; page.on("pageerror", error => errors.push(error.message));
  await signInAdmin(page); await createOrganizer(page);
  await page.getByRole("button", { name: "Log out", exact: true }).click();
  await signInOrganizer(page, "organizer1", "wrong");
  await expect(page.getByRole("alert")).toContainText("Incorrect demo organizer");
  await page.getByLabel("Password", { exact: true }).fill("organizer123");
  await page.getByRole("button", { name: "Show password", exact: true }).click();
  await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/#\/organizer$/);
  await expect(page.getByRole("heading", { name: "Organizer dashboard", exact: true })).toBeVisible();
  await expect(page.getByText("No assigned games yet", { exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Your demo account", exact: true })).toContainText("Demo Organizer");
  expect(await page.evaluate(() => sessionStorage.getItem("sk-tourna:admin-demo-session"))).toBeNull();
  expect(await page.evaluate(() => sessionStorage.getItem("sk-tourna:organizer-demo-session"))).not.toContain("organizer123");
  await page.reload(); await expect(page.getByRole("heading", { name: "Organizer dashboard", exact: true })).toBeVisible();
  await page.goto("/#/organizer/missing");
  await expect(page.getByRole("heading", { name: "Page not found", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Back to organizer dashboard", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Organizer dashboard", exact: true })).toBeVisible();
  await page.goto("/#/organizer-login"); await expect(page).toHaveURL(/#\/organizer$/);
  await page.goto("/#/admin/organizers"); await expect(page).toHaveURL(/#\/admin-login$/);
  await page.goto("/#/organizer");
  await page.getByRole("button", { name: "Log out", exact: true }).click();
  await expect(page).toHaveURL(/#\/organizer-login$/);
  expect(await page.evaluate(() => sessionStorage.getItem("sk-tourna:organizer-demo-session"))).toBeNull();
  await page.goBack(); await expect(page.locator(".organizer-shell")).toHaveCount(0);
  await page.goto("/#/organizer"); await expect(page).toHaveURL(/#\/organizer-login$/);
  expect(errors).toEqual([]);
});

test("disabled organizer sessions are revoked across tabs; reactivation requires a new login", async ({ page, context }) => {
  await signInAdmin(page); await createOrganizer(page);
  const organizer = await context.newPage(); await signInOrganizer(organizer);
  await expect(organizer).toHaveURL(/#\/organizer$/);
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Deactivate organizer1", exact: true }).click();
  await expect(organizer).toHaveURL(/#\/organizer-login$/);
  await signInOrganizer(organizer);
  await expect(organizer.getByRole("alert")).toContainText("inactive");
  await page.getByRole("button", { name: "Activate organizer1", exact: true }).click();
  await organizer.reload(); await expect(organizer.getByRole("heading", { name: "Organizer sign in", exact: true })).toBeVisible();
  await signInOrganizer(organizer); await expect(organizer).toHaveURL(/#\/organizer$/);
});

test("whole organizer namespaces are guarded and Admin markers cannot grant organizer access", async ({ page }) => {
  await signInAdmin(page);
  await page.goto("/#/organizer"); await expect(page).toHaveURL(/#\/organizer-login$/);
  await page.goto("/#/organizer/missing"); await expect(page).toHaveURL(/#\/organizer-login$/);
  for (const route of ["/organizers", "/organizer-login-extra", "/organizer-login/extra"]) {
    await page.goto(`/#${route}`);
    await expect(page.getByRole("heading", { name: "Page not found", exact: true })).toBeVisible();
    await expect(page.locator(".header")).toBeVisible();
  }
  await page.goto("/#/admin/organizers");
  await expect(page.getByRole("heading", { name: "Organizer accounts", exact: true })).toBeVisible();
});

test("organizer accounts and dashboard fit phones, tablets and desktop", async ({ page }) => {
  await signInAdmin(page);
  await page.setViewportSize({ width: 320, height: 950 });
  await createOrganizer(page);
  await page.getByRole("button", { name: "Edit organizer1", exact: true }).click();
  for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 950 });
    await expect(page.locator("body")).toHaveJSProperty("scrollWidth", width);
    await expect(page.getByRole("form", { name: "Edit organizer form" })).toBeVisible();
  }
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await signInOrganizer(page); await expect(page).toHaveURL(/#\/organizer$/);
  for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 950 });
    await expect(page.locator("body")).toHaveJSProperty("scrollWidth", width);
    await expect(page.getByRole("button", { name: "Log out", exact: true })).toBeVisible();
  }
});

test("blocked organizer session storage and failed account saves show errors without success", async ({ page }) => {
  await signInAdmin(page); await createOrganizer(page);
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "sk-tourna:demo:v1") throw new DOMException("Quota exceeded", "QuotaExceededError");
      return original.call(this, key, value);
    };
  });
  await page.getByRole("button", { name: "Edit organizer1", exact: true }).click();
  await page.getByLabel("Display name", { exact: true }).fill("Failed name");
  await page.getByRole("button", { name: "Save organizer", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("could not be saved");
  page.once("dialog", async dialog => { expect(dialog.type()).toBe("beforeunload"); await dialog.accept(); });
  await page.reload();
  await expect(page.getByRole("table", { name: "Organizer accounts", exact: true })).toContainText("Demo Organizer");
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "sk-tourna:organizer-demo-session") throw Error("Session write blocked");
      return original.call(this, key, value);
    };
  });
  await page.reload();
  await signInOrganizer(page);
  await expect(page.getByRole("alert")).toContainText("Session storage is unavailable");
  await expect(page.locator(".organizer-shell")).toHaveCount(0);
});

test("focus revalidation hides organizer details when saved demo data becomes unreadable", async ({ page }) => {
  await signInAdmin(page); await createOrganizer(page); await signInOrganizer(page);
  await expect(page).toHaveURL(/#\/organizer$/);
  await page.evaluate(() => {
    localStorage.setItem("sk-tourna:demo:v1", "{broken-demo-data");
    window.dispatchEvent(new Event("focus"));
  });
  await expect(page.getByRole("heading", { name: "Organizer session unavailable", exact: true })).toBeVisible();
  await expect(page.locator(".organizer-shell")).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem("sk-tourna:demo:v1"))).toBe("{broken-demo-data");
  await page.getByRole("link", { name: "Public website", exact: true }).click();
  await expect(page.locator(".header")).toBeVisible();
});
