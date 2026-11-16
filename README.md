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

- Home: tournaments and competitions, video highlights, news, and links to listing pages.
- Tournament category: square season cards.
- Season: rules and registration options while registration is open; results, brackets/standings and lineup dialogs once starting or completed.
- News: a vertical feed and complete sample articles.

Hash routes support direct links and browser back/forward without hosting rewrite rules.

Registration examples:

| Season route | Preview |
| --- | --- |
| `/#/tournaments/mlbb/2026` | Registration open: rules, then Register Now linking to `/register` with Gmail, team logo and lineup |
| `/#/tournaments/codm/2026` | Starting: no registration section |
| `/#/tournaments/valorant/2026` | Starting: no registration section |
| `/#/tournaments/basketball/2026` | Formal in-person registration and payment instructions |
| Any 2024 or 2025 season | Completed: no registration section |

Only competitions with status `Registration open` display rules and registration options. Basketball highlights that online registration is unavailable. Rules currently use owner-requested mock copy for design review and must be replaced with approved policy before launch. Direct `/register` links accept only open, free competitions with available slots; other states show an unavailable message.

These states are illustrative, not live availability or permanent fee rules. A published browser-local competition with an active assigned organizer enables demo submissions: records persist locally, pending/approved entries hold local capacity, and assigned organizers or admins can review them. Unpublished/unmapped fixture pages retain the clearly labeled non-saving preview. No data is uploaded or emailed. Use invented details only. Published saved nonblank competition dates appear in the matching public season heading; blank or unpublished dates retain the sample fixture display.

## Highlights and animation

Home Highlights uses the videos in `public/highlights/`, listed with a title and unique ID in `src/features/highlights/highlights.js`. Add supplied MP4 files there and add one entry per video to the list. One video hides the navigation arrows; multiple videos enable previous/next cycling. Videos keep their natural proportions and loop silently while visible, pausing offscreen. The home preview has no caption, counter or pause button. Selecting a highlight opens a video-only overlay over a blurred page and plays with sound, pausing the preview underneath. A plain × is the only visible control; Escape, Close or clicking outside the video returns focus and resumes the silent preview. No card, heading, playback bars or play icons appear in the overlay. Autoplay remains subject to browser/device settings. Supply captions with any speech-based clips before publishing.

Home tournament/news cards reveal once on scroll and stay visible with reduced motion or keyboard focus. Registration-open season banners show local held-slot availability when a published saved competition exists, otherwise the fixture preview count. Shared live capacity enforcement still requires a separately designed backend.

## Project structure

Application bootstrap and hash routing live in `src/app/`, public route pages in
`src/pages/public/`, and domain components/data in `src/features/`. The public
shell lives in `src/layouts/PublicLayout.jsx`; imported images and global CSS live
in `src/assets/` and `src/styles/`. Public video URLs remain in `public/highlights/`.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the directory tree, complete
migration map, data flow and public/admin layout separation.

## Development admin preview

Open `/#/admin-login` and sign in with username `admin` and password `admin123`.
This is an explicitly development-only client-side login, not real security.
It uses a browser-tab `sessionStorage` marker and grants no server access. Do not
enter real credentials or sensitive information.

The responsive `/#/admin` workspace manages browser-local organizer accounts,
competitions, registrations, teams/lineups, schedules, results and single-elimination
brackets. The dashboard derives saved totals and pending-work links from those
services; unavailable storage is reported as unavailable rather than zero.
News/highlights and public category fixtures remain read-only supplied content.
Logout clears the tab's demo session. See [docs/ADMIN.md](docs/ADMIN.md) for routes
and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for boundaries and data flow.

## Checks

Local management writes require HTTPS or localhost and browser support for Web
Locks and IndexedDB. Participating tabs coordinate writes and retain a committed
browser snapshot alongside the original localStorage document; this is still
single-browser demo data, not a shared backend. Unsupported storage fails without
pretending a change was saved. To purge demo data, clear site data including both
local storage and IndexedDB. See the [coordinated improvement record](docs/audits/2026-11-15/coordinated-improvements.md).

```powershell
npm test
npm run test:browser
npm run build
```

Browser tests use installed Microsoft Edge by default and start their own server on port 5197. To use another installed Playwright-supported browser channel, set `PW_CHANNEL`. Screenshots, test results, dependencies, environment files and build output are excluded from Git.

## Scope

There is no backend, applicant account system, production organizer authentication, live score feed, server registration delivery, payment processing or deployment. The management system is a functional browser-local demo; other devices do not receive saved data. Single-elimination brackets can be seeded/generated and published locally; other fixture formats remain illustrative. Finalized managed results derive local standings and bracket winners. Client-side actor checks are bypassable and must not protect real private data. Google Fonts requires network access; system fallbacks are available.

See [DESIGN.md](DESIGN.md) for the current interface decisions and [docs/REGISTRATION.md](docs/REGISTRATION.md) for agreed registration behavior and backend follow-up.
