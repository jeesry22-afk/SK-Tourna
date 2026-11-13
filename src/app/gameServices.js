import { demoStore } from "./demoStore.js";
import { createTournamentGames } from "../features/tournaments/games.js";

export const tournamentGames = createTournamentGames(demoStore);
