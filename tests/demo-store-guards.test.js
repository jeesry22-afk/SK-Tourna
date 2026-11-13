import test from "node:test";
import assert from "node:assert/strict";
import { createDemoStore } from "../src/services/demoStore.js";

function fixture() {
  let document = null;
  const adapter = { async load() { return structuredClone(document); }, async save(data) { document = structuredClone(data); } };
  return createDemoStore(adapter);
}

test("queued write factories observe earlier committed changes", async () => {
  const store = fixture(); await store.initialize();
  const first = store.update("gameTypes", "mlbb", { name: "Earlier committed value" });
  const second = store.create("news", data => ({ title: data.collections.gameTypes.find(row => row.id === "mlbb").name }));
  await first;
  assert.equal((await second).title, "Earlier committed value");
  await store.update("news", (await second).id, data => ({ title: `Saw ${data.collections.news.length} articles` }));
  assert.equal((await store.read("news", (await second).id)).title, "Saw 4 articles");
});

test("write factory snapshots cannot mutate unrelated collections or bypass record metadata", async () => {
  const store = fixture(), before = await store.initialize();
  await store.update("gameTypes", "mlbb", data => {
    data.collections.news[0].title = "Unrelated mutation";
    return { name: "Allowed change" };
  });
  assert.deepEqual(await store.read("news"), before.collections.news);
  await assert.rejects(() => store.update("gameTypes", "mlbb", () => ({ id: "Changed ID" })), error => error.code === "INVALID_DATA");
});

test("rejected or asynchronous write factories never publish and do not poison subsequent work", async () => {
  const store = fixture(), before = await store.initialize();
  await assert.rejects(() => store.update("gameTypes", "mlbb", () => { throw Error("Rule refused"); }), /Rule refused/);
  await assert.rejects(() => store.create("news", async () => ({ title: "Async not supported" })), error => error.code === "INVALID_DATA");
  await assert.rejects(() => store.update("gameTypes", "mlbb", async () => { throw Error("Rejected async factory"); }), error => error.code === "INVALID_DATA");
  assert.deepEqual(await store.initialize(), before);
  await store.update("gameTypes", "mlbb", { name: "Retry" });
  assert.equal((await store.read("gameTypes", "mlbb")).name, "Retry");
});
