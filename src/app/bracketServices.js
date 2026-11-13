import { demoStore } from "./demoStore.js";
import { matchScheduling } from "./matchServices.js";
import { createBrackets } from "../features/brackets/brackets.js";

export const tournamentBrackets = createBrackets(demoStore,{scheduling:matchScheduling});
