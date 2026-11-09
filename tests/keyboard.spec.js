import { test, expect } from "@playwright/test";

test("keyboard navigation reaches seasons and scrolls a contained bracket", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 850 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page
    .getByRole("link", { name: /Mobile Legends.*Browse seasons/ })
    .focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("heading", { name: "Mobile Legends", exact: true }),
  ).toBeVisible();
  await page.goto("/#/tournaments/mlbb/2026");
  await page.getByRole("button", { name: "Bracket", exact: true }).focus();
  await page.keyboard.press("Enter");
  const bracket = page.getByRole("region", {
    name: "Tournament bracket, scroll horizontally",
  });
  await bracket.focus();
  await page.keyboard.press("ArrowRight");
  await expect
    .poll(() => bracket.evaluate((element) => element.scrollLeft))
    .toBeGreaterThan(0);
  await expect(bracket).toBeFocused();
});
