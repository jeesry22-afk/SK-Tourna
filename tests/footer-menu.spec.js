import { test, expect } from "@playwright/test";

test("removed labels and breadcrumbs stay absent across public screens", async ({
  page,
}) => {
  for (const route of [
    "/",
    "/tournaments",
    "/tournaments/mlbb",
    "/tournaments/mlbb/2026",
    "/news",
    "/news/formats",
  ]) {
    await page.goto("/#" + route);
    await expect(
      page.getByRole("navigation", { name: "Breadcrumb" }),
    ).toHaveCount(0);
    await expect(page.locator(".brand-dot")).toHaveCount(0);
    await expect(page.getByText("Competition", { exact: true })).toHaveCount(0);
    await expect(page.locator(".brand strong").first()).toHaveText("SK MANGA");
  }
});

test("mobile menu opens, closes on same route, dismisses and respects reduced motion", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 850 });
  await page.goto("/");
  const menu = page.getByRole("navigation", {
    name: "Main navigation",
    includeHidden: true,
  });
  const button = page.locator(".menu-toggle");
  await expect(menu).toHaveAttribute("inert", "");
  await button.click();
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await expect(menu).toBeVisible();
  await expect(menu).not.toHaveAttribute("inert", "");
  await expect
    .poll(() =>
      button
        .locator("span")
        .nth(1)
        .evaluate((el) => getComputedStyle(el).opacity),
    )
    .toBe("0");
  await menu.getByRole("link", { name: "Home", exact: true }).click();
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await expect(menu).toHaveAttribute("inert", "");
  await button.click();
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
  await button.click();
  await page
    .getByRole("heading", { name: "News", exact: true, level: 2 })
    .click();
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await button.click();
  expect(
    await button
      .locator("span")
      .first()
      .evaluate((el) => getComputedStyle(el).transitionDuration),
  ).toBe("0s");
  await menu.getByRole("link", { name: "News", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "News", exact: true, level: 1 }),
  ).toBeVisible();
  await expect(button).toHaveAttribute("aria-expanded", "false");
});

test("footer is consistent and back-to-top restores header focus", async ({
  page,
}) => {
  for (const width of [320, 360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page.locator("footer").scrollIntoViewIfNeeded();
    const fits = await page.locator(".footer-top").evaluate((container) => {
      const box = container.getBoundingClientRect();
      return [...container.children].every((el) => {
        const child = el.getBoundingClientRect();
        return (
          child.left >= box.left - 1 &&
          child.right <= box.right + 1 &&
          child.top >= box.top &&
          child.bottom <= box.bottom
        );
      });
    });
    expect(fits).toBe(true);
    await expect(page.locator("body")).toHaveJSProperty("scrollWidth", width);
    await page.screenshot({ path: `test-results/footer-${width}.png` });
    await page.getByRole("button", { name: "Back to top" }).click();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await expect(page.locator("header .brand")).toBeFocused();
  }
});
