import { test, expect } from "@playwright/test";

async function pages(page, context) {
  await page.goto("/");
  await page.evaluate(async () => { const { demoStore } = await import("/src/app/demoStore.js"); await demoStore.initialize(); });
  const other = await context.newPage(); await other.goto("/");
  return [page, other];
}

test("independent tabs retain concurrent writes and cannot create duplicate organizer usernames", async ({ page, context }) => {
  const tabs = await pages(page, context);
  const ids = await Promise.all(tabs.map((tab, index) => tab.evaluate(async index => {
    const { demoStore } = await import("/src/app/demoStore.js");
    return (await demoStore.create(index ? "highlights" : "news", { title: `Cross-tab ${index}` })).id;
  }, index)));
  expect(new Set(ids).size).toBe(2);
  const saved = await page.evaluate(async () => {
    const { demoStore } = await import("/src/app/demoStore.js"); const data = await demoStore.initialize();
    return [...data.collections.news, ...data.collections.highlights].filter(row => row.title.startsWith("Cross-tab ")).map(row => row.id);
  });
  expect(saved.sort()).toEqual(ids.sort());
  const attempts = await Promise.all(tabs.map(tab => tab.evaluate(async () => {
    const { organizerAccounts } = await import("/src/app/organizerServices.js");
    try { await organizerAccounts.create({ displayName: "Cross-tab", username: "cross-tab", password: "demo-only" }); return "saved"; }
    catch (error) { return error.code; }
  })));
  const users = await page.evaluate(async () => {
    const { demoStore } = await import("/src/app/demoStore.js");
    return (await demoStore.read("users")).map(row => ({ id: row.id, username: row.username }));
  });
  expect({ attempts: attempts.sort(), count: users.filter(row => row.username === "cross-tab").length }).toEqual({ attempts: ["DUPLICATE_USERNAME", "saved"], count: 1 });
});

test("two tabs contend for one real registration slot without losing the successful application", async ({ page, context }) => {
  const tabs = await pages(page, context);
  await page.evaluate(async () => {
    const { organizerAccounts } = await import("/src/app/organizerServices.js");
    const { tournamentGames } = await import("/src/app/gameServices.js");
    const organizer = await organizerAccounts.create({ displayName: "Slot test", username: "slot-test", password: "demo-only" });
    await tournamentGames.update("mlbb-2026", { primaryOrganizerId: organizer.id, visibility: "published", status: "Registration open", capacity: 1, minPlayers: 1, maxPlayers: 1 });
  });
  const attempts = await Promise.all(tabs.map((tab, index) => tab.evaluate(async index => {
    const { registrations } = await import("/src/app/registrationServices.js");
    try {
      await registrations.submit("mlbb-2026", { teamName: `Slot team ${index}`, email: "demo@gmail.com", logo: { name: "test.png", type: "image/png", size: 100 },
        players: [{ name: "Test player", gameId: `slot-${index}`, zone: "1234", birthDate: "", jersey: "" }] });
      return "saved";
    } catch (error) { return error.code; }
  }, index)));
  expect(attempts.sort()).toEqual(["REGISTRATION_FULL", "saved"]);
  const saved = await page.evaluate(async () => {
    const { registrations } = await import("/src/app/registrationServices.js");
    return (await registrations.queue({ role: "admin" })).registrations.map(row => ({ status: row.status, name: row.teamName }));
  });
  expect(saved).toHaveLength(1); expect(saved[0].status).toBe("Pending");
  expect(saved[0].name).toMatch(/^Slot team [01]$/);
});

test("a browser without Web Locks reads existing data but refuses writes and seeding", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "locks", { configurable: true, value: undefined }));
  await page.goto("/");
  const result = await page.evaluate(async () => {
    const { createDemoSeed } = await import("/src/services/demoSeed.js");
    const { DEMO_STORAGE_KEY } = await import("/src/services/localStorageAdapter.js");
    const { demoStore } = await import("/src/app/demoStore.js");
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(createDemoSeed()));
    const before = localStorage.getItem(DEMO_STORAGE_KEY), data = await demoStore.initialize();
    let writeError, seedError;
    try { await demoStore.create("news", { title: "Must not save unlocked" }); } catch (error) { writeError = error.code; }
    const unchanged = before === localStorage.getItem(DEMO_STORAGE_KEY);
    localStorage.removeItem(DEMO_STORAGE_KEY);
    try { await demoStore.initialize(); } catch (error) { seedError = error.code; }
    return { count: data.collections.gameTypes.length, writeError, seedError, unchanged, remainsAbsent: localStorage.getItem(DEMO_STORAGE_KEY) === null };
  });
  expect(result).toEqual({ count: 4, writeError: "LOCK_UNAVAILABLE", seedError: "LOCK_UNAVAILABLE", unchanged: true, remainsAbsent: true });
});

test("a browser without committed snapshot storage refuses unsafe writes", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(globalThis, "indexedDB", { configurable: true, value: undefined }));
  await page.goto("/");
  const result = await page.evaluate(async () => {
    const { createDemoSeed } = await import("/src/services/demoSeed.js");
    const { DEMO_STORAGE_KEY } = await import("/src/services/localStorageAdapter.js");
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(createDemoSeed()));
    const before = localStorage.getItem(DEMO_STORAGE_KEY);
    const { demoStore } = await import("/src/app/demoStore.js");
    const data = await demoStore.initialize();
    let errorCode;
    try { await demoStore.create("news", { title: "Must not save" }); } catch (error) { errorCode = error.code; }
    return { errorCode, count: data.collections.gameTypes.length, unchanged: before === localStorage.getItem(DEMO_STORAGE_KEY) };
  });
  expect(result).toEqual({ errorCode: "LOCK_UNAVAILABLE", count: 4, unchanged: true });
});
