export function seasonsFor(category) {
  return [
    {
      id: "2026",
      year: "2026",
      name: `SK ${category.short} 2026`,
      category: category.id,
      format: "Double elimination",
      status: ["mlbb", "basketball"].includes(category.id) ? "Registration open" : "In progress",
      date: "November 7 – 22, 2026",
      teams: 4,
    },
    {
      id: "2025",
      year: "2025",
      name: `SK ${category.short} 2025`,
      category: category.id,
      format: "Single elimination",
      status: "Completed",
      date: "October 4 – 19, 2025",
      teams: 4,
    },
    {
      id: "2024",
      year: "2024",
      name: `SK ${category.short} 2024`,
      category: category.id,
      format: "Round robin",
      status: "Completed",
      date: "September 7 – 21, 2024",
      teams: 4,
    },
  ];
}
export function matchesFor(season) {
  const y = season.year;
  const rows =
    season.format === "Round robin"
      ? [
          ["r1", "raiders", "eastside", 2, 1, "Week 1", "Round 1"],
          ["r2", "riverside", "southside", 0, 2, "Week 1", "Round 1"],
          ["r3", "raiders", "riverside", 2, 0, "Week 2", "Round 2"],
          ["r4", "eastside", "southside", 1, 2, "Week 2", "Round 2"],
          ["r5", "raiders", "southside", 1, 2, "Week 3", "Round 3"],
          ["r6", "eastside", "riverside", 2, 1, "Week 3", "Round 3"],
        ]
      : season.format === "Single elimination"
        ? [
            ["u1", "raiders", "eastside", 2, 1, "Week 1", "Semifinals"],
            ["u2", "riverside", "southside", 0, 2, "Week 1", "Semifinals"],
            ["gf", "raiders", "southside", 3, 1, "Playoffs", "Grand final"],
          ]
        : [
            ["u1", "raiders", "eastside", 2, 1, "Week 1", "Upper semifinals"],
            [
              "u2",
              "riverside",
              "southside",
              0,
              2,
              "Week 1",
              "Upper semifinals",
            ],
            ["uf", "raiders", "southside", 1, 2, "Week 2", "Upper final"],
            ["l1", "eastside", "riverside", 2, 0, "Week 2", "Lower semifinal"],
            ["lf", "raiders", "eastside", 2, 1, "Playoffs", "Lower final"],
            [
              "gf",
              "southside",
              "raiders",
              null,
              null,
              "Playoffs",
              "Grand final",
            ],
          ];
  return rows.map(([id, home, away, a, b, stage, round], i) => ({
    id,
    home,
    away,
    score:
      a === null
        ? null
        : season.category === "basketball"
          ? [65 + a * 7, 65 + b * 7]
          : [a, b],
    stage,
    round,
    status: a === null ? "Upcoming" : "Completed",
    date: `${y}-${y === "2024" ? "09" : y === "2025" ? "10" : "11"}-${String(7 + i * 2).padStart(2, "0")}`,
    time: i % 2 ? "7:00 PM" : "3:00 PM",
    series:
      season.category === "basketball"
        ? "Game score"
        : id === "gf"
          ? "Best of 5"
          : "Best of 3",
  }));
}
export function filterMatches(matches, stage, status) {
  return matches.filter(
    (match) =>
      (stage === "All stages" || match.stage === stage) &&
      (status === "All matches" || match.status === status),
  );
}
export function standings(roster, matches) {
  const rows = roster.map((team) => ({
    ...team,
    played: 0,
    wins: 0,
    losses: 0,
    points: 0,
  }));
  for (const match of matches) {
    if (match.status !== "Completed" || !match.score) continue;
    const home = rows.find((row) => row.id === match.home),
      away = rows.find((row) => row.id === match.away);
    if (!home || !away) continue;
    home.played++;
    away.played++;
    if (match.score[0] > match.score[1]) {
      home.wins++;
      home.points += 3;
      away.losses++;
    } else if (match.score[1] > match.score[0]) {
      away.wins++;
      away.points += 3;
      home.losses++;
    } else {
      home.points++;
      away.points++;
    }
  }
  return rows.sort(
    (a, b) =>
      b.points - a.points || b.wins - a.wins || a.name.localeCompare(b.name),
  );
}
