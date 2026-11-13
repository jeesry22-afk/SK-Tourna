import { DemoStorageError, validateDemoData } from "./demoData.js";

export const DEMO_STORAGE_KEY = "sk-tourna:demo:v1";

// Browser access is lazy: importing/constructing the foundation never writes data.
export function createLocalStorageAdapter(getStorage = () => window.localStorage) {
  return {
    async load() {
      let raw;
      try {
        raw = getStorage().getItem(DEMO_STORAGE_KEY);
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
      try {
        // One setItem replaces only this key; failed writes retain existing bytes.
        getStorage().setItem(DEMO_STORAGE_KEY, serialized);
      } catch (cause) {
        throw new DemoStorageError("WRITE_FAILED", "Demo changes could not be saved. Storage may be blocked or full. Previous saved data was retained.", cause);
      }
    },
  };
}
