import { demoStore } from "./demoStore.js";
import { createMatchScheduling } from "../features/matches/scheduling.js";
import { createMatchResults } from "../features/matches/results.js";

export const matchScheduling = createMatchScheduling(demoStore);
export const matchResults = createMatchResults(demoStore);
