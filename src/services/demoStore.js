import { DEMO_COLLECTIONS, DemoStorageError, isPlainObject, validateDemoData, validateJson } from "./demoData.js";
import { createDemoSeed } from "./demoSeed.js";

// Generic data operations only. Publishing, permissions and other domain rules
// belong in feature services; this module has no browser-storage dependency.
export function createDemoStore(adapter, { createId = () => globalThis.crypto.randomUUID(), now = () => new Date().toISOString() } = {}) {
  let pending = Promise.resolve();
  function enqueue(operation) {
    const result = pending.then(operation);
    pending = result.catch(() => {});
    return result;
  }
  const exclusive = operation => adapter.withLock ? adapter.withLock(operation) : operation();
  const mutate = operation => enqueue(() => exclusive(operation));
  async function load(locked = false) {
    let data = await adapter.load();
    if (data === null) {
      // Initialization is a write too; re-read after acquiring the shared lock.
      if (!locked) return exclusive(() => load(true));
      data = createDemoSeed();
      await adapter.save(data);
    }
    return structuredClone(validateDemoData(data));
  }
  async function save(data) {
    validateDemoData(data);
    await adapter.save(structuredClone(data));
  }
  function collection(name) {
    if (!DEMO_COLLECTIONS.includes(name)) throw new DemoStorageError("UNKNOWN_COLLECTION", "Choose a supported demo collection.");
  }
  function fields(value) {
    if (!isPlainObject(value) || ["id", "createdAt", "updatedAt"].some(key => Object.hasOwn(value, key))) {
      throw new DemoStorageError("INVALID_DATA", "Provide record fields without id, createdAt or updatedAt.");
    }
    validateJson(value);
    return structuredClone(value);
  }
  function writeFields(input, data) {
    if (typeof input !== "function") return input;
    const result = input(structuredClone(data));
    if (result && typeof result.then === "function") {
      // These in-queue rules must be synchronous; consume unsupported rejections.
      Promise.resolve(result).catch(() => {});
      throw new DemoStorageError("INVALID_DATA", "Demo write fields factories must be synchronous.");
    }
    return fields(result);
  }
  function find(rows, id) {
    const index = rows.findIndex(row => row.id === id);
    if (index === -1) throw new DemoStorageError("NOT_FOUND", "That demo record no longer exists.");
    return index;
  }
  return {
    initialize() { return enqueue(() => load()); },
    read(name, id) {
      return enqueue(async () => {
        collection(name);
        const rows = (await load()).collections[name];
        return id === undefined ? rows : rows[find(rows, id)];
      });
    },
    create(name, value) {
      // Capture caller-owned fields before an asynchronous adapter can yield.
      let input;
      try { collection(name); input = typeof value === "function" ? value : fields(value); } catch (error) { return Promise.reject(error); }
      return mutate(async () => {
        const data = await load(true), rows = data.collections[name], id = createId();
        if (rows.some(row => row.id === id)) throw new DemoStorageError("CONFLICT", "A demo record already uses that ID. Retry the operation.");
        const resolved = writeFields(input, data);
        const timestamp = now(), row = { ...resolved, id, createdAt: timestamp, updatedAt: timestamp };
        rows.push(row);
        await save(data);
        return structuredClone(row);
      });
    },
    update(name, id, patch) {
      let input;
      try { collection(name); input = typeof patch === "function" ? patch : fields(patch); } catch (error) { return Promise.reject(error); }
      return mutate(async () => {
        const data = await load(true), rows = data.collections[name], index = find(rows, id);
        // Domain checks run against current data inside the queue and adapter lock.
        const resolved = writeFields(input, data);
        rows[index] = { ...rows[index], ...resolved, updatedAt: now() };
        await save(data);
        return structuredClone(rows[index]);
      });
    },
    remove(name, id) {
      return mutate(async () => {
        collection(name);
        const data = await load(true), rows = data.collections[name];
        const [removed] = rows.splice(find(rows, id), 1);
        await save(data);
        return removed;
      });
    },
    reset(options = {}) {
      if (options?.confirmed !== true) return Promise.reject(new DemoStorageError("CONFIRMATION_REQUIRED", "Confirm replacement of all local demo test data before resetting."));
      return mutate(async () => {
        const seed = createDemoSeed();
        await save(seed);
        return seed;
      });
    },
  };
}
