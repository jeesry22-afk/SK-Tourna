import { test, expect } from "@playwright/test";

test("season teams open their sample lineups without social links", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const [category, year, width] of [
    ["mlbb", "2025", 320],
    ["basketball", "2024", 768],
    ["valorant", "2025", 1440],
    ["codm", "2026", 360],
  ]) {
    await page.setViewportSize({ width, height: 950 });
    await page.goto(`/#/tournaments/${category}/${year}`);
    await page.getByRole("button", { name: "Lineups", exact: true }).click();
    await expect(page.locator(".lineup-card")).toHaveCount(4);
    await expect(page.locator(".lineups a")).toHaveCount(0);
    for (const card of await page.locator(".lineup-card").all()) {
      const name = await card.locator("strong").textContent();
      await card.focus();
      await page.keyboard.press("Enter");
      const dialog = page.getByRole("dialog", { name, exact: true });
      await expect(dialog).toBeVisible();
      await expect(
        dialog.getByText(/Official players not yet announced/),
      ).toBeVisible();
      await expect(dialog.locator("li")).toHaveCount(6);
      await expect(
        dialog.getByText("Player 01", { exact: true }),
      ).toBeVisible();
      if (category === "basketball")
        await expect(
          dialog.getByText("Point guard", { exact: true }),
        ).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
      await expect(card).toBeFocused();
    }
    await page.locator(".lineup-card").first().click();
    await page.getByRole("button", { name: "Close lineup" }).click();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `test-results/lineups-${width}.png`,
      fullPage: true,
    });
  }
  expect(errors).toEqual([]);
});

test("a delayed dialog close does not steal focus from the next lineup card", async ({ page }) => {
  await page.goto("/#/tournaments/codm/2026");
  await page.getByRole("button", { name: "Lineups", exact: true }).click();
  await page.getByRole("button", { name: "View Manga Raiders lineup", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Manga Raiders", exact: true })).toBeVisible();
  await page.evaluate(() => {
    document.querySelector(".roster-dialog").close();
    document.querySelectorAll(".lineup-card")[1].focus();
  });
  // Native focus restoration precedes the queued close event and React cleanup.
  await expect(page.locator(".roster-dialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "View Eastside Five lineup", exact: true })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Eastside Five", exact: true })).toBeVisible();
});

test("the next lineup can open while the previous native close event is queued", async ({ page }) => {
  await page.goto("/#/tournaments/codm/2026");
  await page.getByRole("button", { name: "Lineups", exact: true }).click();
  await page.getByRole("button", { name: "View Manga Raiders lineup", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Manga Raiders", exact: true })).toBeVisible();
  await page.evaluate(() => {
    document.querySelector(".roster-dialog").close();
    document.querySelectorAll(".lineup-card")[1].click();
  });
  await expect(page.getByRole("dialog", { name: "Eastside Five", exact: true })).toBeVisible();
});
