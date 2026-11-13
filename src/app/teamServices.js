import { demoStore } from "./demoStore.js";
import { createTeams } from "../features/teams/teams.js";

export const managedTeams = createTeams(demoStore);
