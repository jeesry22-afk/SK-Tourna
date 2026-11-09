export const categories = [
  {
    id: "mlbb",
    name: "Mobile Legends",
    short: "MLBB",
    full: "Mobile Legends: Bang Bang",
    type: "Esports",
    mark: ["ML", "BB"],
    color: "blue",
    description:
      "Five players. One battlefield. Find your season and follow every series.",
  },
  {
    id: "codm",
    name: "Call of Duty",
    short: "CODM",
    full: "Call of Duty: Mobile",
    type: "Esports",
    mark: ["CALL", "OF DUTY"],
    color: "olive",
    description:
      "Follow the squads, the schedules, and every hard-fought round.",
  },
  {
    id: "valorant",
    name: "Valorant",
    short: "VALORANT",
    full: "Valorant",
    type: "Esports",
    mark: ["V", "/"],
    color: "red",
    description: "Every round counts. Explore local seasons and their results.",
  },
  {
    id: "basketball",
    name: "Basketball",
    short: "BASKETBALL",
    full: "Basketball",
    type: "Court sports",
    mark: ["BASKET", "BALL"],
    color: "orange",
    description:
      "From the opening tip to the final buzzer. Follow Manga on the court.",
  },
];
export function seasonsFor(category) {
  return [
    {
      id: "2026",
      year: "2026",
      name: `SK ${category.short} 2026`,
      category: category.id,
      format: "Double elimination",
      status: "In progress",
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
export const teams = [
  { id: "raiders", name: "Manga Raiders", tag: "MR", color: "#173d96" },
  { id: "eastside", name: "Eastside Five", tag: "E5", color: "#066c72" },
  { id: "riverside", name: "Riverside", tag: "RV", color: "#9a3447" },
  { id: "southside", name: "Southside", tag: "SS", color: "#7d5310" },
];
export const teamById = (id) => teams.find((team) => team.id === id);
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
export const news = [
  {
    id: "new-season",
    category: "Community",
    title: "A new season starts with our community.",
    summary:
      "A first look at the sports, the teams, and the moments that bring Manga together.",
    date: "November 3, 2026",
    theme: "blue",
    label: "THE NEXT\nCHAPTER.",
    body: [
      "This sample announcement demonstrates how SK Manga can share a season launch with the community. Actual tournament dates, venues and registration details will be published by the organizers.",
      "The public portal brings seasons, match results and tournament progress into one place. Choose a sport, open a season and follow the competition from the opening match to the final.",
      "All teams, scores and announcements in this prototype are sample content. They are not official tournament records.",
    ],
  },
  {
    id: "follow-season",
    category: "Tournament guide",
    title: "Your season. Every match, in one place.",
    summary:
      "Find the schedule, check the scores, and follow the road to the final.",
    date: "November 2, 2026",
    theme: "gold",
    label: "FOLLOW\nTHE GAME.",
    body: [
      "Start with a tournament category, then choose a season. The Matches & results view shows the stage, teams, result and scheduled time for each sample match.",
      "Use the stage and status filters to narrow the list. Open Bracket for elimination seasons or Standings for a round-robin season.",
      "The prototype shows illustrative schedules and results only. Organizers will supply official information in a future connected version.",
    ],
  },
  {
    id: "formats",
    category: "Competition",
    title: "Different formats. The same competitive spirit.",
    summary:
      "A quick introduction to elimination brackets and round-robin standings.",
    date: "October 30, 2026",
    theme: "red",
    label: "PLAY YOUR\nWAY.",
    body: [
      "In single elimination, winning teams advance while a loss ends the run. In double elimination, a lower bracket offers another route to the grand final.",
      "Round robin pairs every team with the others and ranks the results in a table. This sample uses three points for a win and one for a draw; actual season rules must be set by the organizer.",
      "Each season in this prototype displays its format so visitors know how to follow the competition.",
    ],
  },
];
