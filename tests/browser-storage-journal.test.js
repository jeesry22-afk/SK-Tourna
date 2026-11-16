import test from "node:test";
import assert from "node:assert/strict";
import { createLocalStorageAdapter, DEMO_STORAGE_KEY } from "../src/services/localStorageAdapter.js";
import { createDemoSeed } from "../src/services/demoSeed.js";

function setup() {
  const values = new Map();
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
  let committed, fail = false;
  const journal = { read: async () => committed, write: async (_, value) => { if (fail) throw Error("Transaction refused"); committed = value; } };
  const adapter = createLocalStorageAdapter(() => storage, () => ({ request: async (_, work) => work() }), journal);
  return { adapter, storage, values, fail: () => { fail = true; } };
}

test("committed snapshot defeats a stale renderer cache but preserves deliberate corruption checks", async () => {
  const f = setup(), seed = createDemoSeed();
  await f.adapter.save(seed);
  const oldRaw = f.storage.getItem(DEMO_STORAGE_KEY), oldRevision = f.storage.getItem(`${DEMO_STORAGE_KEY}:revision`);
  seed.collections.news[0].title = "Current committed title";
  await f.adapter.save(seed);
  const latestRevision = f.storage.getItem(`${DEMO_STORAGE_KEY}:revision`);
  f.storage.setItem(DEMO_STORAGE_KEY, oldRaw); f.storage.setItem(`${DEMO_STORAGE_KEY}:revision`, oldRevision);
  assert.equal((await f.adapter.load()).collections.news[0].title, "Current committed title");
  f.storage.setItem(`${DEMO_STORAGE_KEY}:revision`, latestRevision); f.storage.setItem(DEMO_STORAGE_KEY, "malformed");
  await assert.rejects(() => f.adapter.load(), error => error.code === "INVALID_DATA");
  assert.equal(f.storage.getItem(DEMO_STORAGE_KEY), "malformed");
});

test("failed committed snapshot restores the previous mirror and leaves its commit readable", async () => {
  const f = setup(), seed = createDemoSeed();
  await f.adapter.save(seed); const before = [...f.values.entries()];
  f.fail(); seed.collections.news[0].title = "Must not commit";
  await assert.rejects(() => f.adapter.save(seed), error => error.code === "WRITE_FAILED");
  assert.deepEqual([...f.values.entries()], before);
  assert.notEqual((await f.adapter.load()).collections.news[0].title, "Must not commit");
});
