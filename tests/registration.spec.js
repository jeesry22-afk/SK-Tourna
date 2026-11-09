import { test, expect } from "@playwright/test";

const logo = {
  name: "sample.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aY9sAAAAASUVORK5CYII=",
    "base64",
  ),
};
test("free registration validates sample details and previews pending review without sending data", async ({
  page,
}) => {
  const writes = [];
  page.on("request", (r) => {
    if (r.method() === "POST") writes.push(r.url());
  });
  await page.setViewportSize({ width: 360, height: 950 });
  await page.goto("/#/tournaments/mlbb/2026");
  await page
    .getByRole("button", { name: "Register Team", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Register your team" }),
  ).toBeFocused();
  await page.getByLabel("Team name", { exact: true }).fill("Sample test team");
  await page.getByLabel("Representative’s Gmail").fill("sample@example.org");
  await page
    .getByLabel("Team logo", { exact: true })
    .setInputFiles({
      ...logo,
      name: "not-image.svg",
      mimeType: "image/svg+xml",
    });
  await expect(page.getByRole("alert")).toContainText("PNG, JPG or WebP");
  await page.getByLabel("Team logo", { exact: true }).setInputFiles(logo);
  await page.getByRole("button", { name: "Add substitute" }).click();
  await expect(page.locator(".player-entry")).toHaveCount(6);
  await page.getByRole("button", { name: "Remove substitute" }).click();
  for (const [i, row] of (
    await page.locator(".player-entry").all()
  ).entries()) {
    await row.getByLabel("Player name / IGN").fill(`Sample player ${i + 1}`);
    await row.getByLabel("In-game ID", { exact: true }).fill(`100${i}`);
    await row.getByLabel("Server / zone ID").fill("1234");
  }
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Preview submission" }).click();
  await expect(page.getByRole("alert")).toContainText("Gmail");
  await page.getByLabel("Representative’s Gmail").fill("sample@gmail.com");
  await page
    .locator(".player-entry")
    .nth(1)
    .getByLabel("In-game ID", { exact: true })
    .fill("1000");
  await page.getByRole("button", { name: "Preview submission" }).click();
  await expect(page.getByRole("alert")).toContainText("unique in-game ID");
  await page
    .locator(".player-entry")
    .nth(1)
    .getByLabel("In-game ID", { exact: true })
    .fill("1001");
  await page.getByRole("button", { name: "Preview submission" }).click();
  await expect(
    page.getByRole("heading", { name: "Pending Organizer Review" }),
  ).toBeVisible();
  await expect(
    page.getByText("No registration was sent and no slot was reserved.", {
      exact: false,
    }),
  ).toBeVisible();
  await expect(page.locator(".registration-outcome")).toBeFocused();
  expect(writes).toEqual([]);
  await page.screenshot({
    path: "test-results/registration-pending-360.png",
    fullPage: true,
  });
});
test("registration states and paid instructions are usable across phone and desktop", async ({
  page,
}) => {
  for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 950 });
    await page.goto("/#/tournaments/basketball/2026");
    await page
      .getByRole("button", { name: "Registration Instructions", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Official Registration Instructions" }),
    ).toBeVisible();
    await expect(page.locator(".registration-details dt")).toHaveCount(7);
    await expect(page.locator(".registration-form")).toHaveCount(0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `test-results/registration-paid-${width}.png`,
      fullPage: true,
    });
    await page.goto("/#/tournaments/valorant/2026");
    await page
      .getByRole("button", { name: "Registration Full", exact: true })
      .click();
    await expect(page.getByText(/We regret to inform you/)).toBeVisible();
    await expect(page.locator(".registration-form")).toHaveCount(0);
    await page.goto("/#/tournaments/mlbb/2026");
    await page
      .getByRole("button", { name: "Register Team", exact: true })
      .click();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `test-results/registration-free-${width}.png`,
      fullPage: true,
    });
  }
  await page.goto("/#/tournaments/mlbb/2025");
  await expect(
    page.getByText("Registration for this season has ended."),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Register Team", exact: true }),
  ).toHaveCount(0);
});
