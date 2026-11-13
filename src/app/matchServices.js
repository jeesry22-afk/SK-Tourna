import { demoStore } from "./demoStore.js";
import { createMatchScheduling } from "../features/matches/scheduling.js";

export const matchScheduling = createMatchScheduling(demoStore);
