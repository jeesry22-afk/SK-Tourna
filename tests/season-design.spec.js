import { test, expect } from "@playwright/test";

test("season archive removes search and logo and centers the category heading", async ({
  page,
}) => {
  for (const width of [320, 360, 768, 1440]) {
    await page.setViewportSize({ width, height: 950 });
    await page.goto("/#/tournaments/mlbb");
    await page.evaluate(() => document.fonts.ready);
    await expect(page.getByRole("textbox")).toHaveCount(0);
    await expect(page.locator(".filters, .result-count")).toHaveCount(0);
    const titleStyle = await page
      .locator(".category-heading")
      .evaluate((el) => ({
        underline: getComputedStyle(el, "::after").content,
        shadow: getComputedStyle(el.querySelector("h1")).textShadow,
        font: getComputedStyle(el.querySelector("h1")).fontFamily,
        seasonFont: getComputedStyle(document.querySelector(".season-title h2"))
          .fontFamily,
      }));
    expect(titleStyle.underline).toBe("none");
    expect(titleStyle.shadow).toBe("none");
    expect(titleStyle.font).not.toBe(titleStyle.seasonFont);
    await expect(page.locator(".small-game-art")).toHaveCount(0);
    await expect(page.getByText("View season", { exact: true })).toHaveCount(0);
    await expect(
      page.locator(".season-ribbon").filter({ hasText: "Registration open" }),
    ).toHaveCount(1);
    await expect(
      page.locator(".season-ribbon").filter({ hasText: "Registration open" }),
    ).toBeVisible();
    await expect(
      page.locator(".season-ribbon").filter({ hasText: "Completed" }),
    ).toHaveCount(2);
    for (const ribbon of await page.locator(".season-ribbon").all())
      await expect(ribbon).toBeVisible();
    const center = await page.locator(".category-heading").evaluate((el) => {
      const heading = el.querySelector("h1").getBoundingClientRect(),
        box = el.getBoundingClientRect();
      return (
        Math.abs(
          (heading.left + heading.right) / 2 - (box.left + box.right) / 2,
        ) < 2
      );
    });
    expect(center).toBe(true);
    const square = await page
      .locator(".season-card")
      .first()
      .evaluate(
        (el) =>
          Math.abs(
            el.getBoundingClientRect().width -
              el.getBoundingClientRect().height,
          ) < 2,
      );
    expect(square).toBe(true);
    await page.screenshot({
      path: `test-results/season-redesign-${width}.png`,
      fullPage: true,
    });
  }
  await page
    .getByRole("link", { name: "Open SK MLBB 2026", exact: true })
    .focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".season-hero h1")).toHaveText("SK MLBB 2026");
});
