import { test, expect } from "@playwright/test";

test("footer uses one bold name line and plain back-to-top text", async ({
  page,
}) => {
  for (const width of [320, 360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const brand = page.locator("footer .brand");
    await expect(brand.locator("strong")).toHaveText(
      "Sangguniang Kabataan Brgy. Manga",
    );
    await expect(brand.locator("small")).toHaveCount(0);
    await expect(
      page
        .getByRole("button", { name: "Back to top", exact: true })
        .locator("svg"),
    ).toHaveCount(0);
    const oneLine = await brand.locator("strong").evaluate((el) => {
      const style = getComputedStyle(el);
      return (
        el.getBoundingClientRect().height <= parseFloat(style.lineHeight) + 1 &&
        el.scrollWidth <= el.clientWidth + 1
      );
    });
    expect(oneLine).toBe(true);
    await expect(page.locator("body")).toHaveJSProperty("scrollWidth", width);
  }
});

test("news feed stacks image links with date and headline inside each cover", async ({
  page,
}) => {
  for (const width of [360, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/#/news");
    const layout = await page.locator(".news-card").evaluateAll((cards) =>
      cards.every((card, i) => {
        const box = card.getBoundingClientRect();
        const cover = card.querySelector(".news-art").getBoundingClientRect();
        const title = card.querySelector("h3").getBoundingClientRect();
        const date = card.querySelector("time").getBoundingClientRect();
        return (
          (!i || box.top >= cards[i - 1].getBoundingClientRect().bottom) &&
          title.top >= cover.top &&
          title.bottom <= cover.bottom &&
          date.top >= cover.top &&
          date.bottom <= title.top
        );
      }),
    );
    expect(layout).toBe(true);
    await page.screenshot({
      path: `test-results/news-feed-${width}.png`,
      fullPage: true,
    });
    await page.locator(".news-card").first().getByRole("link").click();
    await expect(
      page.getByRole("heading", {
        name: "A new season starts with our community.",
      }),
    ).toBeVisible();
  }
});
