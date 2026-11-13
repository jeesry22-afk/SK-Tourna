import { test, expect } from "@playwright/test";

test("public browsing, filtering, formats, news and back navigation", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      name: "Tournaments & Competitions",
      exact: true,
      level: 2,
    }),
  ).toBeVisible();
  await expect(page.locator(".category-card")).toHaveCount(4);
  await expect(
    page.getByRole("heading", { name: "News", exact: true, level: 2 }),
  ).toBeVisible();
  await expect(
    page.locator(".hero-poster, .quick-bar, .community-banner, .eyebrow"),
  ).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "All tournaments", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("link", { name: /Mobile Legends.*Browse seasons/ })
    .click();
  await expect(
    page.getByRole("textbox", { name: "Search seasons" }),
  ).toHaveCount(0);
  await expect(page.getByLabel("Year")).toHaveCount(0);
  await expect(page.locator(".season-card")).toHaveCount(3);
  await page
    .getByRole("link", { name: "Open SK MLBB 2026", exact: true })
    .click();
  await expect(page.locator(".season-tabs, .match-list")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Register Now", exact: true })).toBeVisible();
  await page.goto("/#/tournaments/codm/2026");
  await page.getByRole("button", { name: "Bracket", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Upper bracket", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Lower bracket", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".final-connector path")).toHaveAttribute(
    "d",
    /M .+ H .+ V .+ H .+/,
  );
  await expect(
    page.getByRole("heading", { name: "Upper final", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Matches & results", exact: true })
    .click();
  await expect(page.getByLabel("Stage", { exact: true })).toHaveCount(0);
  await expect(page.getByLabel("Match status")).toHaveCount(0);
  await expect(page.locator(".match-card")).toHaveCount(6);
  await page.goto("/#/tournaments/mlbb/2024");
  await page.getByRole("button", { name: "Standings", exact: true }).click();
  await expect(
    page.getByRole("table", { name: "Round-robin standings" }),
  ).toBeVisible();
  await page.goto("/#/tournaments/mlbb/2025");
  await page.getByRole("button", { name: "Bracket", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Semifinals", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "News", exact: true }).first().click();
  await page
    .getByRole("link", { name: /A new season starts with our community/ })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "A new season starts with our community.",
    }),
  ).toBeVisible();
  await page.goBack();
  await expect(
    page.getByRole("heading", { name: "News", exact: true, level: 1 }),
  ).toBeVisible();
  await page.goto("/#/not-a-page");
  await expect(
    page.getByRole("heading", { name: "Page not found" }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("all category seasons and news articles resolve", async ({ page }) => {
  for (const category of ["mlbb", "codm", "valorant", "basketball"]) {
    await page.goto(`/#/tournaments/${category}`);
    await expect(page.getByLabel("Year")).toHaveCount(0);
    await expect(page.locator(".season-card")).toHaveCount(3);
    if (category === "mlbb")
      await page.screenshot({
        path: "test-results/seasons.png",
        fullPage: true,
      });
    for (const year of ["2024", "2025", "2026"]) {
      await page.goto(`/#/tournaments/${category}/${year}`);
      await expect(page.locator(".season-hero h1")).toContainText(year);
      if (year === "2026" && ["mlbb", "basketball"].includes(category)) {
        await expect(page.locator(".match-card, .season-tabs")).toHaveCount(0);
        await expect(page.getByRole("heading", { name: "Rules", exact: true })).toBeVisible();
      } else {
        await expect(page.locator(".match-card").first()).toBeVisible();
      }
    }
  }
  for (const article of ["new-season", "follow-season", "formats"]) {
    await page.goto(`/#/news/${article}`);
    await expect(page.locator(".article-body p")).toHaveCount(3);
  }
  await page.goto("/#/tournaments/missing/2026");
  await expect(
    page.getByRole("heading", { name: "Page not found" }),
  ).toBeVisible();
});

test("reserved admin paths and invalid public routes retain the not-found page", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  for (const route of [
    "/admin",
    "/admin/tournaments",
    "/admin/registrations",
    "/tournaments/mlbb/unknown",
    "/tournaments/mlbb/2026/unknown",
    "/news/unknown",
    "/news/formats/unknown",
  ]) {
    await page.goto(`/#${route}`);
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await expect(page.locator("header .brand")).toBeVisible();
    await expect(page.locator("footer .brand")).toBeVisible();
    await expect(page.locator(".registration-form")).toHaveCount(0);
    await page.getByRole("link", { name: "Explore tournaments", exact: true }).click();
    await expect(page).toHaveURL(/#\/tournaments$/);
    await expect(page.locator(".category-card")).toHaveCount(4);
  }
  expect(errors).toEqual([]);
});

for (const width of [320, 360, 768, 1440, 1920]) {
  test(`responsive navigation and bracket containment at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 960 });
    await page.goto("/");
    if (width < 700) {
      await page.getByRole("button", { name: "Open navigation" }).click();
      await expect(
        page.getByRole("navigation", { name: "Main navigation" }),
      ).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(
        page.getByRole("button", { name: "Open navigation" }),
      ).toHaveAttribute("aria-expanded", "false");
    }
    await expect(page.locator("body")).toHaveJSProperty("scrollWidth", width);
    await page.screenshot({
      path: `test-results/home-${width}.png`,
      fullPage: true,
    });
    await page.goto("/#/tournaments/codm/2026");
    await page.getByRole("button", { name: "Bracket", exact: true }).click();
    await expect(page.locator("body")).toHaveJSProperty("scrollWidth", width);
    await page.screenshot({
      path: `test-results/bracket-${width}.png`,
      fullPage: true,
    });
    await page.goto("/#/tournaments/basketball");
    await expect(page.locator("body")).toHaveJSProperty("scrollWidth", width);
    const cardsDoNotOverlap = await page
      .locator(".season-card")
      .evaluateAll((cards) =>
        cards.every((card) => {
          const status = card.querySelector(".status").getBoundingClientRect();
          const title = card.querySelector("h3").getBoundingClientRect();
          return (
            title.top >= status.bottom + 4 &&
            title.bottom <= card.getBoundingClientRect().bottom &&
            title.left >= card.getBoundingClientRect().left
          );
        }),
      );
    expect(cardsDoNotOverlap).toBe(true);
    await page.screenshot({
      path: `test-results/basketball-seasons-${width}.png`,
      fullPage: true,
    });
  });
}
