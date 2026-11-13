import { readResult } from "./resultRules.js";

const key = value => value.trim().normalize("NFC").replace(/\s+/g, " ").toLowerCase();
const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;
export function deriveStandings(game, teams, matches) {
  const basketball = game.gameTypeId === "basketball";
  const supported = game.format === "Round robin" && ["mlbb", "codm", "valorant", "basketball"].includes(game.gameTypeId) && (!game.participantType || game.participantType === "team");
  const policy = basketball ? "Demo ranking: wins, point difference, points scored, normalized team name, then stable ID. No draws." : "Demo ranking: 3 points per series win, points, wins, normalized team name, then stable ID. No draws. Map counts are descriptive, not tie-breakers.";
  if (!supported) return { supported: false, policy: "Derived standings are available for supported team Round robin competitions only. Elimination competitions retain their bracket format.", rows: [] };
  const rows = teams.map(({ id, name }) => ({ id, name, played: 0, wins: 0, losses: 0, points: 0, scoreFor: 0, scoreAgainst: 0 }));
  for (const match of matches) {
    if (match.tournamentGameId !== game.id || match.scheduleStatus !== "Scheduled" || !match.participantsEligible || match.archived || match.bracketBlocked) continue;
    const result = readResult(match, game).history.at(-1);
    if (!result) continue;
    const home = rows.find(row => row.id === match.homeTeamId), away = rows.find(row => row.id === match.awayTeamId);
    if (!home || !away) continue;
    home.played++; away.played++; home.scoreFor += result.homeScore; home.scoreAgainst += result.awayScore; away.scoreFor += result.awayScore; away.scoreAgainst += result.homeScore;
    const winner = result.winnerTeamId === home.id ? home : away, loser = winner === home ? away : home;
    winner.wins++; loser.losses++; if (!basketball) winner.points += 3;
  }
  rows.sort((a, b) => (basketball ? b.wins - a.wins || (b.scoreFor - b.scoreAgainst) - (a.scoreFor - a.scoreAgainst) || b.scoreFor - a.scoreFor : b.points - a.points || b.wins - a.wins) || compare(key(a.name), key(b.name)) || compare(a.id, b.id));
  return { supported: true, basketball, policy, rows: rows.map((row, i) => ({ ...row, rank: i + 1, winRate: row.played ? Math.round(row.wins / row.played * 10000) / 100 : 0 })) };
}
