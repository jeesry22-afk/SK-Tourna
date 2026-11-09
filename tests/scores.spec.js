import { test, expect } from "@playwright/test";

test("losing scores are red and pending matches stay neutral", async ({
  page,
}) => {
  for (const category of ["mlbb", "basketball"]) {
    await page.goto(`/#/tournaments/${category}/2026`);
    await expect(page.locator(".match-score .score-loser").first()).toHaveCSS(
      "color",
      "rgb(192, 39, 62)",
    );
    await expect(page.locator(".match-score .score-winner").first()).toHaveCSS(
      "color",
      "rgb(25, 92, 229)",
    );
    await page.getByRole("button", { name: "Bracket", exact: true }).click();
    await expect(page.locator(".bracket-team > .score-loser")).toHaveCount(5);
    for (const score of await page
      .locator(".bracket-team > .score-loser")
      .all())
      await expect(score).toHaveCSS("color", "rgb(192, 39, 62)");
    await expect(
      page.locator(".final-match .score-loser, .final-match .winner"),
    ).toHaveCount(0);
  }
});
