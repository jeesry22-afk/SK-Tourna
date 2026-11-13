import { createDemoStore } from "../services/demoStore.js";
import { createLocalStorageAdapter } from "../services/localStorageAdapter.js";

// The single composition point for later feature services. Existing views keep
// their fixture reads until their own reviewed integration tasks.
export const demoStore = createDemoStore(createLocalStorageAdapter());
