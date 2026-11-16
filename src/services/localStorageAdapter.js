import { DemoStorageError, validateDemoData } from "./demoData.js";
import { createBrowserStorageJournal } from "./browserStorageJournal.js";

export const DEMO_STORAGE_KEY = "sk-tourna:demo:v1";

// Browser access is lazy: importing/constructing the foundation never writes data.
export function createLocalStorageAdapter(getStorage = () => window.localStorage, getLocks = () => globalThis.navigator?.locks, journal = createBrowserStorageJournal()) {
  const revisionKey = `${DEMO_STORAGE_KEY}:revision`;
  return {
    async withLock(operation) {
      if (typeof window !== "undefined" && !journal) {
        throw new DemoStorageError("LOCK_UNAVAILABLE", "Safe browser snapshots are unavailable. Enable browser storage and retry. Existing saved data was preserved.");
      }
      let locks;
      try { locks = getLocks(); }
      catch (cause) {
        throw new DemoStorageError("LOCK_UNAVAILABLE", "Safe browser storage locking is blocked. Allow browser storage access and reopen the demo using HTTPS or localhost. Existing saved data was preserved.", cause);
      }
      if (typeof locks?.request !== "function") {
        throw new DemoStorageError("LOCK_UNAVAILABLE", "Changes cannot be saved safely in this browser. Open this demo using HTTPS or localhost in a browser with Web Locks support. Existing saved data was preserved.");
      }
      let acquired = false;
      try {
        return await locks.request(DEMO_STORAGE_KEY, () => {
          acquired = true;
          return operation();
        });
      } catch (cause) {
        if (acquired) throw cause;
        throw new DemoStorageError("LOCK_UNAVAILABLE", "The browser could not acquire a safe storage lock. Allow browser storage access and retry using HTTPS or localhost. Existing saved data was preserved.", cause);
      }
    },
    async load() {
      let raw;
      try {
        const committed = await journal?.read(DEMO_STORAGE_KEY);
        const storage = getStorage();
        raw = storage.getItem(DEMO_STORAGE_KEY);
        // A matching token preserves deliberate external edits/corruption checks.
        // An older token identifies a renderer cache that has not observed the latest commit.
        if (committed && storage.getItem(revisionKey) !== committed.revision) raw = committed.raw;
      } catch (cause) {
        throw new DemoStorageError("STORAGE_UNAVAILABLE", "Temporary demo storage cannot be read. Allow localStorage to test persistence.", cause);
      }
      if (raw === null) return null;
      let data;
      try {
        data = JSON.parse(raw);
      } catch (cause) {
        throw new DemoStorageError("INVALID_DATA", "Saved demo data is malformed. It was preserved; reset only after confirmation.", cause);
      }
      return validateDemoData(data);
    },
    async save(data) {
      validateDemoData(data);
      const serialized = JSON.stringify(data);
      let storage, previous, previousRevision, changed = false;
      try {
        storage = getStorage();
        previous = storage.getItem(DEMO_STORAGE_KEY); previousRevision = storage.getItem(revisionKey);
        const revision = journal ? globalThis.crypto.randomUUID() : null;
        storage.setItem(DEMO_STORAGE_KEY, serialized); changed = true;
        if (journal) {
          storage.setItem(revisionKey, revision);
          await journal.write(DEMO_STORAGE_KEY, { raw: serialized, revision });
        }
      } catch (cause) {
        if (changed) {
          try {
            if (previous === null) storage.removeItem(DEMO_STORAGE_KEY); else storage.setItem(DEMO_STORAGE_KEY, previous);
            if (journal) { if (previousRevision === null) storage.removeItem(revisionKey); else storage.setItem(revisionKey, previousRevision); }
          } catch { /* The last committed journal remains authoritative if browser access is revoked. */ }
        }
        throw new DemoStorageError("WRITE_FAILED", "Demo changes could not be saved. Storage may be blocked or full. Previous saved data was retained.", cause);
      }
    },
  };
}
