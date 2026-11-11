import { test, expect } from "@playwright/test";

test("losing scores are red and pending matches stay neutral", async ({
  page,
}) => {
  for (const [category, year, losses] of [["codm", "2026", 5], ["basketball", "2025", 3]]) {
    await page.goto(`/#/tournaments/${category}/${year}`);
    await expect(page.locator(".match-score .score-loser").first()).toHaveCSS(
      "color",
      "rgb(192, 39, 62)",
    );
    await expect(page.locator(".match-score .score-winner").first()).toHaveCSS(
      "color",
      "rgb(25, 92, 229)",
    );
    await page.getByRole("button", { name: "Bracket", exact: true }).click();
    await expect(page.locator(".bracket-team > .score-loser")).toHaveCount(losses);
    for (const score of await page
      .locator(".bracket-team > .score-loser")
      .all())
      await expect(score).toHaveCSS("color", "rgb(192, 39, 62)");
    if (year === "2026") await expect(
      page.locator(".final-match .score-loser, .final-match .winner"),
    ).toHaveCount(0);
  }
});
