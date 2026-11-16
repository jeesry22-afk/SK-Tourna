import { test, expect } from "@playwright/test";

test("selection-changing reads hide the previous data while background refresh retains it", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(async () => {
    const reactModule = await import("/node_modules/.vite/deps/react.js");
    const React = reactModule.default || reactModule;
    const clientModule = await import("/node_modules/.vite/deps/react-dom_client.js");
    const { createRoot } = clientModule.default || clientModule;
    const { useRegistrationData } = await import("/src/features/registrations/useRegistrationData.js");
    const target = document.createElement("div"); target.id = "load-harness"; document.body.append(target);
    const listeners = new Set();
    const service = { subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); } };
    window.releaseWorkspaceLoad = null;
    function Harness() {
      const [selection, select] = React.useState("A");
      const load = React.useCallback(() => new Promise(resolve => { window.releaseWorkspaceLoad = () => resolve(selection); }), [selection]);
      const state = useRegistrationData(service, service, load);
      return React.createElement("section", null,
        React.createElement("button", { onClick: () => select("B") }, "Choose B"),
        React.createElement("button", { onClick: state.refresh }, "Refresh current"),
        React.createElement("p", { "data-testid": "load-state" }, state.loading ? "Loading" : state.error || state.data));
    }
    createRoot(target).render(React.createElement(Harness));
  });
  await expect(page.getByTestId("load-state")).toHaveText("Loading");
  await page.evaluate(() => window.releaseWorkspaceLoad());
  await expect(page.getByTestId("load-state")).toHaveText("A");
  await page.getByRole("button", { name: "Choose B", exact: true }).click();
  await expect(page.getByTestId("load-state")).toHaveText("Loading");
  await page.evaluate(() => window.releaseWorkspaceLoad());
  await expect(page.getByTestId("load-state")).toHaveText("B");
  await page.getByRole("button", { name: "Refresh current", exact: true }).click();
  await expect(page.getByTestId("load-state")).toHaveText("B");
  await page.evaluate(() => window.releaseWorkspaceLoad());
});

test("one competition selection scopes all match panels and survives refresh and history", async ({ page }) => {
  await page.goto("/#/admin-login");
  await page.getByLabel("Username", { exact: true }).fill("admin");
  await page.getByLabel("Password", { exact: true }).fill("admin123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.goto("/#/admin/matches");
  const competition = page.getByLabel("Workspace competition", { exact: true });
  await expect(competition).toBeVisible();
  await competition.selectOption("mlbb-2026");
  await expect(page).toHaveURL(/game=mlbb-2026/);
  await expect(page.getByLabel("Schedule competition", { exact: true })).toHaveCount(0);
  await expect(page.getByLabel("Result competition", { exact: true })).toHaveCount(0);
  await expect(page.getByLabel("Bracket competition", { exact: true })).toHaveCount(0);
  await page.reload(); await expect(competition).toHaveValue("mlbb-2026");
  await competition.selectOption("codm-2026");
  await expect(competition).toHaveValue("codm-2026");
  await page.goBack(); await expect(competition).toHaveValue("mlbb-2026");
  await expect(page.getByRole("link", { name: "Confirm team lineups", exact: true })).toHaveAttribute("href", "#/admin/teams?game=mlbb-2026");
});
