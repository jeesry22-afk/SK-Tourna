import { test, expect } from "@playwright/test";

test("temporary demo CRUD persists across reload without changing public or Admin fixtures", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/#/news");
  expect(await page.evaluate(() => localStorage.getItem("sk-tourna:demo:v1"))).toBeNull();
  const created = await page.evaluate(async () => {
    const { demoStore } = await import("/src/app/demoStore.js");
    localStorage.setItem("unrelated-demo", "Keep");
    sessionStorage.setItem("sk-tourna:admin-demo-session", "active");
    return demoStore.create("news", { title: "Browser-only test story" });
  });
  await page.reload();
  const restored = await page.evaluate(async id => {
    const { demoStore } = await import("/src/app/demoStore.js");
    return demoStore.read("news", id);
  }, created.id);
  expect(restored).toEqual(created);
  await expect(page.getByRole("heading", { name: "Browser-only test story" })).toHaveCount(0);
  const edited = await page.evaluate(async id => {
    const { demoStore } = await import("/src/app/demoStore.js");
    return demoStore.update("news", id, { title: "Edited browser story" });
  }, created.id);
  expect(edited.id).toBe(created.id);
  expect(edited.createdAt).toBe(created.createdAt);
  await page.goto("/#/admin/settings");
  await expect(page.getByRole("heading", { name: "Admin settings", exact: true })).toBeVisible();
  await page.reload();
  expect(await page.evaluate(async id => {
    const { demoStore } = await import("/src/app/demoStore.js");
    return (await demoStore.read("news", id)).title;
  }, created.id)).toBe("Edited browser story");
  const removed = await page.evaluate(async id => {
    const { demoStore } = await import("/src/app/demoStore.js");
    await demoStore.remove("news", id);
    try { await demoStore.read("news", id); } catch (error) { return error.code; }
  }, created.id);
  expect(removed).toBe("NOT_FOUND");
  expect(await page.evaluate(() => localStorage.getItem("unrelated-demo"))).toBe("Keep");
  expect(await page.evaluate(() => sessionStorage.getItem("sk-tourna:admin-demo-session"))).toBe("active");
  expect(errors).toEqual([]);
});

test("malformed browser data survives reload and only explicitly confirmed reset replaces it", async ({ page }) => {
  await page.goto("/#/tournaments");
  await page.evaluate(() => {
    localStorage.setItem("sk-tourna:demo:v1", "{broken saved demo");
    localStorage.setItem("unrelated-demo", "Keep");
  });
  await page.reload();
  await expect(page.getByRole("heading", { name: "Tournament", exact: true })).toBeVisible();
  const rejected = await page.evaluate(async () => {
    const { demoStore } = await import("/src/app/demoStore.js");
    const codes = [];
    try { await demoStore.initialize(); } catch (error) { codes.push(error.code); }
    try { await demoStore.reset({ confirmed: false }); } catch (error) { codes.push(error.code); }
    return { codes, raw: localStorage.getItem("sk-tourna:demo:v1") };
  });
  expect(rejected).toEqual({ codes: ["INVALID_DATA", "CONFIRMATION_REQUIRED"], raw: "{broken saved demo" });
  await page.evaluate(async () => {
    const { demoStore } = await import("/src/app/demoStore.js");
    await demoStore.reset({ confirmed: true });
  });
  await page.reload();
  const counts = await page.evaluate(async () => {
    const { demoStore } = await import("/src/app/demoStore.js");
    return { games: (await demoStore.read("tournamentGames")).length, other: localStorage.getItem("unrelated-demo") };
  });
  expect(counts).toEqual({ games: 12, other: "Keep" });
});
