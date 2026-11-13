import { test, expect } from "@playwright/test";

test("home reveals cards on scroll and plays the supplied highlight between tournaments and news", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 850 });
  await page.goto("/");
  const highlights = page.getByRole("region", { name: "Highlights" });
  await expect(highlights).toBeVisible();
  const headings = await page.locator("main h2").allTextContents();
  expect(headings.indexOf("Highlights")).toBeGreaterThan(headings.indexOf("Tournaments & Competitions"));
  expect(headings.indexOf("Highlights")).toBeLessThan(headings.indexOf("News"));
  await expect(page.getByRole("button", { name: "Next highlight" })).toHaveCount(0);
  const video = highlights.locator(".highlight-preview");
  await expect(video).not.toHaveAttribute("controls");
  await expect(video).toHaveAttribute("autoplay", "");
  await expect(video).toHaveAttribute("preload", "metadata");
  await video.scrollIntoViewIfNeeded();
  await expect.poll(() => video.evaluate(v => v.readyState)).toBeGreaterThanOrEqual(1);
  expect(await video.evaluate(v => v.muted)).toBe(true);
  await expect.poll(() => video.evaluate(v => v.paused)).toBe(false);
  const ratio = await video.evaluate(v => ({ natural: v.videoWidth / v.videoHeight, rendered: v.getBoundingClientRect().width / v.getBoundingClientRect().height }));
  expect(ratio.rendered).toBeCloseTo(ratio.natural, 1);
  await expect(highlights.locator(".highlight-caption")).toHaveCount(0);
  await expect(highlights.getByRole("button", { name: "Pause preview", exact: true })).toHaveCount(0);
  await highlights.screenshot({ path: "test-results/highlights-360.png" });
  const news = page.locator(".home-page .news-card").first();
  await expect(news).toHaveClass(/reveal-pending/);
  await news.scrollIntoViewIfNeeded();
  await expect(news).toHaveClass(/is-revealed/);
  await expect(news).toHaveCSS("opacity", "1");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("highlight arrows cycle clips, pause the old video and support keyboard activation", async ({ page }) => {
  const src = "/highlights/051735db-1b59-4006-8357-7132d1b00a58.mp4";
  await page.route(/\/src\/features\/highlights\/highlights\.js(?:\?.*)?$/, route => route.fulfill({
    contentType: "text/javascript",
    body: `export const highlights = ${JSON.stringify([{ id: "one", title: "First clip", src }, { id: "two", title: "Second clip", src }])};`,
  }));
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 950 });
    await page.goto("/");
    const region = page.getByRole("region", { name: "Highlights" });
    await region.scrollIntoViewIfNeeded();
    const previous = page.getByRole("button", { name: "Previous highlight" });
    const next = page.getByRole("button", { name: "Next highlight" });
    const oldVideo = await region.locator(".highlight-preview").elementHandle();
    await oldVideo.evaluate(v => { v.muted = true; return v.play(); });
    await next.focus();
    await page.keyboard.press("Enter");
    await expect(region.locator(".highlight-preview")).toHaveAttribute("aria-label", "Second clip");
    expect(await oldVideo.evaluate(v => v.paused)).toBe(true);
    await next.click();
    await expect(region.locator(".highlight-preview")).toHaveAttribute("aria-label", "First clip");
    await previous.click();
    await expect(region.locator(".highlight-preview")).toHaveAttribute("aria-label", "Second clip");
    await expect.poll(() => region.locator(".highlight-preview").evaluate(v => v.paused)).toBe(false);
    expect(await region.locator(".highlight-preview").evaluate(v => v.muted)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await region.screenshot({ path: `test-results/highlights-carousel-${width}.png` });
  }
});

test("clicking a highlight opens focused playback with sound and restores silent preview on close", async ({ page }) => {
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 950 });
    await page.goto("/");
    const preview = page.locator(".highlight-preview");
    const open = page.getByRole("button", { name: "Watch Community highlights with sound" });
    await open.scrollIntoViewIfNeeded();
    await expect.poll(() => preview.evaluate(v => v.paused)).toBe(false);
    await open.click();
    const dialog = page.getByRole("dialog", { name: "Community highlights", includeHidden: true });
    const focused = dialog.locator("video");
    await expect(dialog).toBeVisible();
    await expect(focused).not.toHaveAttribute("controls");
    await expect.poll(() => focused.evaluate(v => v.paused)).toBe(false);
    expect(await focused.evaluate(v => v.muted)).toBe(false);
    expect(await preview.evaluate(v => v.paused)).toBe(true);
    await expect(dialog.getByRole("button")).toHaveCount(1);
    await expect(dialog.getByRole("heading")).toHaveCount(0);
    await expect(dialog).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(dialog.getByRole("button", { name: "Close highlight" })).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    expect(await dialog.evaluate(el => getComputedStyle(el, "::backdrop").backdropFilter)).toBe("blur(12px)");
    await page.screenshot({ path: `test-results/highlight-focused-${width}.png` });
    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible();
    await expect(open).toBeFocused();
    expect(await focused.evaluate(v => v.paused)).toBe(true);
    await expect.poll(() => preview.evaluate(v => v.paused)).toBe(false);
    expect(await preview.evaluate(v => v.muted)).toBe(true);
    await open.click();
    await dialog.getByRole("button", { name: "Close highlight" }).click();
    await expect(dialog).not.toBeVisible();
  }
});

test("failed video provides a download fallback", async ({ page }) => {
  await page.route("**/highlights/*.mp4", route => route.abort());
  await page.goto("/");
  const region = page.getByRole("region", { name: "Highlights" });
  await region.scrollIntoViewIfNeeded();
  await expect(region.getByRole("status")).toContainText("could not be played");
  await expect(region.getByRole("link", { name: "Download the video" })).toHaveAttribute("href", /\.mp4$/);
});

test("reduced motion keeps cards visible and registration slots belong to open banners", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".reveal-pending")).toHaveCount(0);
  for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 950 });
    await page.goto("/#/tournaments/mlbb/2026");
    const badge = page.locator(".season-hero .slots-badge");
    await expect(badge).toHaveText(/2\s*slots available/);
    await expect(badge).toHaveAttribute("aria-label", "2 slots available");
    const badgeBox = await badge.boundingBox();
    const heroBox = await page.locator(".season-hero").boundingBox();
    expect(badgeBox.x + badgeBox.width).toBeLessThanOrEqual(heroBox.x + heroBox.width);
    expect(badgeBox.y).toBeLessThan(heroBox.y + 60);
    const labelBox = await page.locator(".season-eyebrow").boundingBox();
    expect(badgeBox.y + badgeBox.height).toBeLessThanOrEqual(labelBox.y);
    await page.screenshot({ path: `test-results/slots-${width}.png`, fullPage: true });
  }
  await page.goto("/#/tournaments/codm/2026");
  await expect(page.locator(".slots-badge")).toHaveCount(0);
});
