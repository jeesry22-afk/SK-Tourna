import test from "node:test";
import assert from "node:assert/strict";
import { categories } from "../src/features/tournaments/data.js";
import {
  standings,
  filterMatches,
  seasonsFor,
  matchesFor,
} from "../src/features/season/data.js";

test("round-robin standings count only completed matches and keep every team", () => {
  const teams = [
    { id: "a", name: "Alpha" },
    { id: "b", name: "Beta" },
    { id: "c", name: "Charlie" },
  ];
  const rows = standings(teams, [
    { home: "a", away: "b", score: [2, 1], status: "Completed" },
    { home: "b", away: "c", score: [0, 2], status: "Completed" },
    { home: "a", away: "c", score: null, status: "Upcoming" },
  ]);
  assert.deepEqual(
    rows.map((row) => [row.id, row.played, row.wins, row.losses, row.points]),
    [
      ["a", 1, 1, 0, 3],
      ["c", 1, 1, 0, 3],
      ["b", 2, 0, 2, 0],
    ],
  );
});

test("stage and status filters compose and provide an empty result", () => {
  const rows = [
    { stage: "Week 1", status: "Completed" },
    { stage: "Playoffs", status: "Upcoming" },
  ];
  assert.equal(filterMatches(rows, "All stages", "All matches").length, 2);
  assert.deepEqual(filterMatches(rows, "Playoffs", "Upcoming"), [rows[1]]);
  assert.deepEqual(filterMatches(rows, "Week 1", "Upcoming"), []);
});

test("all categories have seasons covering the three supported formats with valid teams", () => {
  for (const category of categories) {
    const seasons = seasonsFor(category);
    assert.equal(new Set(seasons.map((season) => season.format)).size, 3);
    for (const season of seasons) {
      for (const match of matchesFor(season)) {
        assert.ok(
          ["raiders", "eastside", "riverside", "southside"].includes(
            match.home,
          ),
        );
        assert.notEqual(match.home, match.away);
        assert.equal(match.status === "Completed", Array.isArray(match.score));
      }
    }
  }
});
