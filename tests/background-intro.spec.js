import { test, expect } from "@playwright/test";

test("text buttons are arrow-free while card links still work", async ({
  page,
}) => {
  for (const route of ["/", "/tournaments/mlbb", "/news/formats", "/missing"]) {
    await page.goto("/#" + route);
    await expect(
      page.locator(".see-more svg, .button svg, .season-card-link svg"),
    ).toHaveCount(0);
  }
  await page.goto("/");
  await page.getByRole("link", { name: "See more news", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "News", exact: true, level: 1 }),
  ).toBeVisible();
});

test("original patterned background and intro art remain contained and decorative", async ({
  page,
}) => {
  for (const width of [320, 360, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator("main")).toHaveCSS("background-image", /url\(/);
    await expect(page.locator(".introduction-illustration")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    await expect(
      page.getByRole("heading", { level: 1, name: /Manga,.*game on/ }),
    ).toBeVisible();
    await expect(page.locator("body")).toHaveJSProperty("scrollWidth", width);
    const readableArea = await page
      .locator(".introduction")
      .evaluate((card) => {
        const cardBox = card.getBoundingClientRect(),
          title = card.querySelector("h1").getBoundingClientRect(),
          seal = card
            .querySelector(".introduction-seal")
            .getBoundingClientRect();
        return (
          title.left >= cardBox.left &&
          title.right <= cardBox.right &&
          title.bottom <= cardBox.bottom &&
          (title.right <= seal.left || title.top >= seal.bottom)
        );
      });
    expect(readableArea, `Intro title/seal fit at ${width}px`).toBe(true);
    await page.screenshot({
      path: `test-results/intro-background-${width}.png`,
      fullPage: true,
    });
  }
});
