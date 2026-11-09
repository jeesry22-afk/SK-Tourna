# SK Tourna

Public tournament portal prototype for Sangguniang Kabataan, Barangay Manga, Matanao. Built with React and Vite.

All teams, players, results, season dates, availability and news are sample content. The SK seal was supplied by the project owner. Other covers and team initials are illustrative assets.

## Run locally

Requires Node.js 22.12 or later.

```powershell
npm ci --ignore-scripts
npm run dev
```

Open the URL printed by Vite. To preview on a phone connected to the same local network:

```powershell
npm run dev -- --host 0.0.0.0
```

Use the network URL printed by Vite on the phone. This exposes the development preview to the local network; it does not deploy the site.

## Browse the prototype

- Home: tournaments and competitions, news, and links to listing pages.
- Tournament category: square season cards.
- Season: match results, single/double elimination brackets or round-robin standings, team cards and sample lineup dialogs.
- News: a vertical feed and complete sample articles.

Hash routes support direct links and browser back/forward without hosting rewrite rules.

Registration examples:

| Season route | Preview |
| --- | --- |
| `/#/tournaments/mlbb/2026` | Free registration with Gmail, team logo and lineup |
| `/#/tournaments/codm/2026` | Free registration |
| `/#/tournaments/valorant/2026` | Registration full |
| `/#/tournaments/basketball/2026` | Formal in-person registration and payment instructions |
| Any 2024 or 2025 season | Registration closed |

These states are illustrative, not live availability or permanent fee rules. Registration forms only preview the pending-review screen: no data is uploaded, saved or emailed, and no slot is reserved. Use sample details when testing.

## Checks

```powershell
npm test
npm run test:browser
npm run build
```

Browser tests use installed Microsoft Edge by default and start their own server on port 5197. To use another installed Playwright-supported browser channel, set `PW_CHANNEL`. Screenshots, test results, dependencies, environment files and build output are excluded from Git.

## Scope

There is no backend, applicant account system, organizer dashboard, live score feed, actual registration, payment processing or deployment. Brackets use static sample matches, not a tournament-generation engine. Standings use sample points and tie-break rules. Google Fonts requires network access; system fallbacks are available.

See [DESIGN.md](DESIGN.md) for the current interface decisions and [docs/REGISTRATION.md](docs/REGISTRATION.md) for agreed registration behavior and backend follow-up.
