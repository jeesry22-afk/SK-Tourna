import { test, expect } from "@playwright/test";

const sessionKey = "sk-tourna:admin-demo-session";
const routes = ["", "/tournaments", "/seasons", "/registrations", "/teams", "/matches", "/highlights", "/news", "/settings"];
const login = async page => {
  await page.goto("/#/admin-login");
  await page.getByLabel("Username", { exact: true }).fill("admin");
  await page.getByLabel("Password", { exact: true }).fill("admin123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/#\/admin$/);
  await expect(page.getByRole("heading", { name: "Dashboard", exact: true })).toBeVisible();
};

test("demo login validates, toggles password visibility, and opens the dashboard", async ({ page }) => {
  await page.goto("/#/admin-login");
  await expect(page.locator(".header, .site-footer")).toHaveCount(0);
  await expect(page.getByText("Development demo only", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText("Enter your username and password.");
  await expect(page.getByRole("alert")).toBeFocused();
  await page.getByLabel("Username", { exact: true }).fill("admin");
  const password = page.getByLabel("Password", { exact: true });
  await password.fill("incorrect");
  await page.getByRole("button", { name: "Show password", exact: true }).click();
  await expect(password).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Hide password", exact: true }).click();
  await expect(password).toHaveAttribute("type", "password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Incorrect username or password");
  expect(await page.evaluate(key => sessionStorage.getItem(key), sessionKey)).toBeNull();
  await password.fill("admin123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/#\/admin$/);
  await expect(page.locator(".admin-metric > strong")).toHaveText(["4", "—", "4", "1"]);
  await expect(page.getByText("Submission data not connected", { exact: true })).toBeVisible();
  expect(await page.evaluate(key => sessionStorage.getItem(key), sessionKey)).toBe("active");
  expect(await page.evaluate(() => JSON.stringify(sessionStorage))).not.toContain("admin123");
});

test("every protected route redirects unauthenticated direct visits to login", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  for (const route of [...routes, "/missing", "/tournaments/extra"]) {
    await page.goto(`/#/admin${route}`);
    await expect(page).toHaveURL(/#\/admin-login$/);
    await expect(page.getByRole("heading", { name: "Welcome back." })).toBeVisible();
    await expect(page.locator(".admin-shell")).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

test("session survives reload, skips login, and logout guards browser history", async ({ page }) => {
  await login(page);
  await page.goto("/#/admin/teams");
  await page.reload();
  await expect(page.getByRole("heading", { name: "Team management" })).toBeVisible();
  await page.goto("/#/admin-login");
  await expect(page).toHaveURL(/#\/admin$/);
  await page.getByRole("button", { name: "Log out", exact: true }).click();
  await expect(page).toHaveURL(/#\/admin-login$/);
  expect(await page.evaluate(key => sessionStorage.getItem(key), sessionKey)).toBeNull();
  await page.goBack();
  await expect(page.locator(".admin-shell")).toHaveCount(0);
  await page.goto("/#/admin/settings");
  await expect(page).toHaveURL(/#\/admin-login$/);
  await login(page);
  await page.goto("/#/admin/settings");
  await page.getByRole("button", { name: "End demo session", exact: true }).click();
  await expect(page).toHaveURL(/#\/admin-login$/);
  await page.reload();
  await expect(page.getByRole("button", { name: "Sign in", exact: true })).toBeVisible();
});

test("existing preview views, public fixture tables and navigation remain intact", async ({ page }) => {
  const errors = [], writes = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => { if (!["GET", "HEAD"].includes(request.method())) writes.push(request.url()); });
  await login(page);
  for (const route of routes) {
    await page.goto(`/#/admin${route}`);
    await expect(page.locator(".admin-main")).toBeFocused();
    await expect(page.locator(".header, .site-footer")).toHaveCount(0);
    await expect(page.locator(".admin-desktop-sidebar a[aria-current='page']")).toHaveAttribute("href", `#/admin${route}`);
    await expect(page.getByRole("button", { name: /save|delete|approve|publish/i })).toHaveCount(0);
  }
  await page.goto("/#/admin/tournaments");
  const categories = page.getByRole("table", { name: "Tournament categories", exact: true });
  await expect(categories.locator("tbody tr")).toHaveCount(4);
  await page.getByLabel("Search tournaments").fill("Mobile Legends");
  await expect(categories.locator("tbody tr")).toHaveCount(1);
  await page.getByLabel("Search tournaments").fill("not a tournament");
  await expect(page.getByRole("region", { name: "Tournament categories", exact: true }).getByRole("status")).toContainText(["0 of 4 categories", "No records match your filters."]);
  await page.goto("/#/admin/seasons");
  await expect(page.locator(".admin-table tbody tr")).toHaveCount(12);
  await page.getByRole("combobox", { name: "Tournament", exact: true }).selectOption("mlbb");
  await page.getByRole("combobox", { name: "Season status", exact: true }).selectOption("Completed");
  await expect(page.locator(".admin-table tbody tr")).toHaveCount(2);
  await page.goto("/#/admin/teams");
  await expect(page.locator(".admin-table tbody tr")).toHaveCount(4);
  await page.goto("/#/admin/news");
  await expect(page.locator(".admin-table tbody tr")).toHaveCount(3);
  await page.goto("/#/admin/registrations");
  await expect(page.getByRole("table", { name: "Registration queue", exact: true }).locator("tbody tr")).toHaveCount(0);
  await expect(page.getByText("No registrations match these filters.", { exact: true })).toBeVisible();
  await page.goto("/#/admin/tournaments/extra");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await expect(page.locator(".admin-table")).toHaveCount(0);
  await page.getByRole("link", { name: "Back to dashboard" }).click();
  await expect(page).toHaveTitle("Dashboard | SK Manga Admin");
  expect(errors).toEqual([]);
  expect(writes).toEqual([]);
});

test("admin and login layouts fit phones, tablets, and desktop with keyboard-operable mobile navigation", async ({ page }) => {
  for (const width of [320, 360, 768, 1440]) {
    await page.setViewportSize({ width, height: 980 });
    await page.goto("/#/admin-login");
    await expect(page.locator("body")).toHaveJSProperty("scrollWidth", width);
    await page.screenshot({ path: `test-results/admin-login-${width}.png`, fullPage: true });
  }
  await login(page);
  for (const width of [320, 360, 768, 1440]) {
    await page.setViewportSize({ width, height: 980 });
    await page.goto("/#/admin");
    await expect(page.locator("body")).toHaveJSProperty("scrollWidth", width);
    await page.screenshot({ path: `test-results/admin-dashboard-${width}.png`, fullPage: true });
    if (width < 1000) {
      const toggle = page.getByRole("button", { name: "Open admin navigation" });
      await toggle.click();
      const dialog = page.getByRole("dialog", { name: "Admin menu" });
      await expect(dialog).toBeVisible();
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
      await page.keyboard.press("Escape");
      await expect(dialog).not.toBeVisible();
      await expect(toggle).toBeFocused();
      await toggle.click();
      await dialog.getByRole("link", { name: "Seasons", exact: true }).click();
      await expect(page.getByRole("heading", { name: "Season management" })).toBeVisible();
      await expect(dialog).not.toBeVisible();
      expect(await page.evaluate(() => document.body.style.overflow)).toBe("");
    }
    for (const route of routes.slice(1)) {
      await page.goto(`/#/admin${route}`);
      await expect(page.locator("body")).toHaveJSProperty("scrollWidth", width);
    }
  }
});

test("blocked session storage shows a login error and grants no demo session", async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => { throw new Error("Storage blocked"); };
    Storage.prototype.setItem = () => { throw new Error("Storage blocked"); };
  });
  await page.goto("/#/admin-login");
  await page.getByLabel("Username", { exact: true }).fill("admin");
  await page.getByLabel("Password", { exact: true }).fill("admin123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Session storage is unavailable");
  await expect(page.locator(".admin-shell")).toHaveCount(0);
});

test("a demo session leaves public routes and their layout intact", async ({ page }) => {
  await login(page);
  for (const route of ["/", "/tournaments", "/tournaments/mlbb/2026", "/news/formats"]) {
    await page.goto(`/#${route}`);
    await expect(page.locator(".header")).toBeVisible();
    await expect(page.locator(".site-footer")).toBeVisible();
    await expect(page.locator(".admin-shell, .admin-login")).toHaveCount(0);
  }
  await page.goto("/#/admin/teams");
  await expect(page.getByRole("heading", { name: "Team management" })).toBeVisible();
});
