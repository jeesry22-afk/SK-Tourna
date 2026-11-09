import { test, expect } from "@playwright/test";

test("compact introduction and section links navigate without read-story captions", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { level: 1, name: /Manga,.*game on/ }),
  ).toBeVisible();
  await expect(page.locator(".category-card")).toHaveCount(4);
  await expect(page.getByText("Read story", { exact: true })).toHaveCount(0);
  await expect(page.locator(".news-card .card-arrow")).toHaveCount(3);
  await page
    .getByRole("link", { name: "See more tournaments", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Tournament", level: 1, exact: true }),
  ).toBeVisible();
  await page.goBack();
  await page.getByRole("link", { name: "See more news", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "News", level: 1, exact: true }),
  ).toBeVisible();
  await page.locator(".news-card").first().getByRole("link").click();
  await expect(
    page.getByRole("heading", {
      name: "A new season starts with our community.",
    }),
  ).toBeVisible();
});

test("section actions align right and introduction stays contained on phones and desktop", async ({
  page,
}) => {
  for (const width of [320, 360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(page.locator("body")).toHaveJSProperty("scrollWidth", width);
    const aligned = await page.locator(".section-actions").evaluateAll((rows) =>
      rows.every((row) => {
        const button = row.querySelector("a").getBoundingClientRect();
        return Math.abs(button.right - row.getBoundingClientRect().right) < 2;
      }),
    );
    expect(aligned).toBe(true);
  }
});
