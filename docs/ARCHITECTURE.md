# Application architecture

November 15 coordination update: admin and organizer route areas now load lazily
with accessible pending/error states. `App` owns guarded hash navigation;
allowlisted filter queries update only after discard confirmation. Shared
background reads preserve active editors but clear old data on selection changes
or access failure. Browser mutations use Web Locks and an IndexedDB committed
snapshot journal alongside the unchanged version-1 localStorage document.
See [implementation and verification](audits/2026-11-15/coordinated-improvements.md).

The React/Vite application uses feature-based modules and a hand-written hash
router. Public fixtures coexist with a functional browser-local admin/organizer
demo. Domain services support accounts, competition assignments, registrations,
managed rosters, schedules, results/standings and generated single-elimination
brackets. No backend, database server, production authentication, email service or
cross-device storage is implemented. See [ADMIN.md](ADMIN.md) for current routes.

## Entry point and data flow

`index.html` loads `src/app/main.jsx`, which imports global styles and mounts
`App`. `App` owns the hash-change listener, scroll reset, document title and main
content focus. `PublicLayout` renders the existing header, main element and footer
without adding DOM wrappers. Its `route`, `mainRef` and `children` props keep it
independent of route matching. The route-keyed error boundary still resets when
the hash changes.

`src/app/routes.jsx` selects login/admin/public areas and resolves public category,
season and article records. `src/app/adminRoutes.jsx` handles demo session guards
and the admin views; `organizerRoutes.jsx` selects assigned-organizer pages.
`DemoAuthProvider` in App supplies tab-local demo state.
Pages compose domain components from `src/features/`.
Feature modules never import application bootstrap, layouts or pages.

Static category records belong to tournaments; season fixtures, match generation,
filtering and standings calculations belong to season; team records and their
display component belong to teams; news records and covers belong to news.
Registration eligibility, capacity samples and validation remain together in
registrations. `RegistrationPage` delegates to the existing registration component
with `formPage` enabled, preserving the same eligibility checks as season pages.
Forms and lineup/highlight dialogs keep their existing local React state.

The scroll-reveal hook stays in `features/home/`: it currently targets home
tournament/news cards specifically. The date formatter stays in `features/season/`
because its consumers are match and bracket components. Only the existing icons
and empty-state component have consumers across feature/page boundaries and live
in `src/components/`. `SectionTitle` remains local to Home, its only consumer.

`src/app/*Services.js` composes pure feature-service factories around one injected
demo store. `src/services/demoStore.js` owns JSON metadata, cloning and serialized
collection operations; `localStorageAdapter.js` persists the versioned document.
Domain services own field validation, relationships, actor/assignment simulation,
capacity, eligibility and lifecycle transitions. React calls these in-process
methods; there is no HTTP business API. Shared subscriptions and storage/focus/
visibility events refresh views. The dashboard reads the same service projections
as management screens, never treats failed reads as zero, and distinguishes static
categories from saved competitions and managed teams.

The document has users, seasons, gameTypes, tournamentGames, registrations, teams,
teamMembers, matches, highlights, news and activityEvents collections. Competition
records reference season/game type/primary organizer; registrations reference a
competition; managed teams reference approved registrations and contain editable
players/captain/source snapshots. Matches reference two eligible managed teams
and contain result drafts/history; standings and bracket winners derive from
finalized results. Reserved collections do not imply implemented content editors
or a production audit log. Public projections omit private contacts and identifiers.

## Routes

All paths below are hash paths; `/tournaments` means `/#/tournaments` in the browser.
Keep hash navigation so direct links and browser back/forward work without server
rewrite rules. Existing empty/trailing-segment handling is unchanged.

| Hash path | Page / behavior |
| --- | --- |
| `/` | Home |
| `/tournaments` | Tournament categories |
| `/tournaments/:category` | Season archive |
| `/tournaments/:category/:season` | Season details |
| `/tournaments/:category/:season/register` | Local saved submission for an eligible published counterpart; otherwise fixture preview/unavailable |
| `/registrations`, `/registrations/:gameId` | Published local demo competition selector and submission |
| `/lineups/:gameId`, `/schedule/:gameId`, `/bracket/:gameId` | Public minimized saved projections |
| `/news` | News feed |
| `/news/:article` | Article |
| `/admin-login` | Development login; already signed-in demo sessions redirect to dashboard |
| `/admin` | Demo dashboard; signed-out visits redirect to login |
| `/admin/tournaments`, `/admin/seasons`, `/admin/registrations`, `/admin/teams` | Competition setup plus fixture archive, registration review and managed teams |
| `/admin/matches`, `/admin/organizers` | Scheduling/results/brackets and demo organizer accounts |
| `/admin/highlights`, `/admin/news`, `/admin/settings` | Read-only content and workspace views behind the demo guard |
| `/organizer-login`, `/organizer`, `/organizer/games/:gameId` | Demo organizer login and assigned-game workflows |
| Unknown `/admin/*` | Login if signed out; admin not-found page if signed in |
| Unknown category, season, article or route | Existing Page not found response |

## Admin boundary and production follow-up

`AdminLayout` and `PublicLayout` are independent shells selected at the route
boundary. Login has its own page layout. Admin styles use scoped classes in
`styles/admin.css`, including overrides for inherited global element selectors;
the existing public stylesheet is unchanged. Both shells retain route-specific
focus handling and error recovery.

Admin credentials and sessionStorage markers are public development fixtures, not
security. Local demo accounts, submissions, rosters and mutations persist in the
browser document; a person using that browser can inspect or change it. Bypassing
the guard grants no server privileges. Unknown admin routes match exactly rather
than falling through to a working management view. Published nonblank saved date
text is authoritative in the matching public season heading; blank dates and
unpublished competitions retain fixture dates. No structured-date migration is
implied by that display contract.

Production organizer functionality must replace this simulation with real
sessions and server-side role enforcement at every operation. Keep private
records separate from public fixtures; introduce actual API services when a
backend exists. Follow the validation, privacy, capacity and publishing
requirements in [REGISTRATION.md](REGISTRATION.md). See [ADMIN.md](ADMIN.md) for
session behavior and the remaining backend-dependent work.

## Assets and styling

The seal is imported from `src/assets/sk-logo.png`. Existing pattern SVGs remain
in `src/assets/`. Vite resolves those imports and the two updated relative CSS
URLs from `src/styles/global.css`. CSS rule order and all declarations are
preserved. The external Google Fonts import and fallback fonts are unchanged.

The supplied MP4 remains in `public/highlights/`, referenced by its unchanged
absolute `/highlights/...mp4` URL in `features/highlights/highlights.js`. Public
URL assets must stay in `public/`; do not convert their URLs to relative module
paths. Team-logo previews still use temporary object URLs and never upload files.

## Migration map

Paths are relative to the repository root. Extracted declarations retain their
existing implementation; imports/exports provide the new module boundaries.

| Old location | New location |
| --- | --- |
| `src/main.jsx`: root mount | `src/app/main.jsx` |
| `src/main.jsx`: App | `src/app/App.jsx` |
| `src/main.jsx`: Route | `src/app/routes.jsx` |
| `src/main.jsx`: ErrorBoundary | `src/app/ErrorBoundary.jsx` |
| `src/main.jsx`: header/main/footer shell | `src/layouts/PublicLayout.jsx` |
| `src/main.jsx`: Brand, Header, Footer | `src/layouts/public/{Brand,Header,Footer}.jsx` |
| `src/main.jsx`: Home and its SectionTitle | `src/pages/public/Home.jsx` |
| `src/main.jsx`: Tournaments, Seasons, Season | `src/pages/public/{Tournaments,Seasons,Season}.jsx` |
| `src/main.jsx`: News, Article, NotFound | `src/pages/public/{News,Article,NotFound}.jsx` |
| `src/main.jsx`: registration route rendering | `src/pages/public/Registration.jsx` (delegates to existing feature) |
| `src/main.jsx`: Arrow, Trophy, Empty | `src/components/icons.jsx`, `src/components/Empty.jsx` |
| `src/main.jsx`: CategoryCard, pathFor | `src/features/tournaments/CategoryCard.jsx`, `src/features/tournaments/paths.js` |
| `src/main.jsx`: NewsArt, NewsCard | `src/features/news/{NewsArt,NewsCard}.jsx` |
| `src/main.jsx`: Team | `src/features/teams/Team.jsx` |
| `src/main.jsx`: SeasonRibbon, MatchCard, Standings | `src/features/season/{SeasonRibbon,MatchCard,Standings}.jsx` |
| `src/main.jsx`: Bracket, private BracketMatch | `src/features/season/Bracket.jsx` |
| `src/main.jsx`: dateText | `src/features/season/date.js` |
| `src/data.js`: categories | `src/features/tournaments/data.js` |
| `src/data.js`: seasonsFor, matchesFor, filterMatches, standings | `src/features/season/data.js` |
| `src/data.js`: teams, teamById | `src/features/teams/data.js` |
| `src/data.js`: news | `src/features/news/data.js` |
| `src/Highlights.jsx`, `src/highlights.js` | `src/features/highlights/Highlights.jsx`, `src/features/highlights/highlights.js` |
| `src/Registration.jsx`, `src/registration.js` | `src/features/registrations/Registration.jsx`, `src/features/registrations/registration.js` |
| `src/Lineups.jsx` | `src/features/lineups/Lineups.jsx` |
| `src/IntroductionArt.jsx` | `src/features/home/IntroductionArt.jsx` |
| `src/useScrollReveal.js` | `src/features/home/useScrollReveal.js` |
| `src/season-status.js` | `src/features/season/season-status.js` |
| `src/styles.css` | `src/styles/global.css` |
| `assets/sk-logo.png` | `src/assets/sk-logo.png` |
| `src/assets/tournament-pattern*.svg` | Unchanged |
| `public/highlights/*.mp4` | Unchanged |
| `tests/*` | Unchanged locations; affected module imports and highlight interceptor updated |
| `index.html` | Unchanged location; bootstrap URL updated |
| `README.md`, `DESIGN.md` | Unchanged locations; highlight manifest reference updated |

There was no `Intro.jsx`; the existing SVG component is `IntroductionArt.jsx`.
The two former container files (`main.jsx`, `data.js`) were fully split into the
modules above. No assets, fixture records or existing functions were discarded.

## Phase 1 source tree

This records the restructuring milestone. Phase 2 adds `app/adminRoutes.jsx`,
`features/admin/`, `layouts/AdminLayout.jsx`, `layouts/admin/`, `pages/admin/`,
`pages/auth/AdminLogin.jsx` and `styles/admin.css`; see [ADMIN.md](ADMIN.md) for the
complete new file list.

```text
src/
  app/
    App.jsx
    ErrorBoundary.jsx
    main.jsx
    routes.jsx
  assets/
    sk-logo.png
    tournament-pattern-mobile.svg
    tournament-pattern.svg
  components/
    Empty.jsx
    icons.jsx
  features/
    highlights/
      Highlights.jsx
      highlights.js
    home/
      IntroductionArt.jsx
      useScrollReveal.js
    lineups/
      Lineups.jsx
    news/
      NewsArt.jsx
      NewsCard.jsx
      data.js
    registrations/
      Registration.jsx
      registration.js
    season/
      Bracket.jsx
      MatchCard.jsx
      SeasonRibbon.jsx
      Standings.jsx
      data.js
      date.js
      season-status.js
    teams/
      Team.jsx
      data.js
    tournaments/
      CategoryCard.jsx
      data.js
      paths.js
  layouts/
    PublicLayout.jsx
    public/
      Brand.jsx
      Footer.jsx
      Header.jsx
  pages/
    public/
      Article.jsx
      Home.jsx
      News.jsx
      NotFound.jsx
      Registration.jsx
      Season.jsx
      Seasons.jsx
      Tournaments.jsx
  styles/
    global.css
```

`public/highlights/`, `tests/`, `docs/`, root configuration and package manifests
remain at their existing locations.

## Verification

Run `npm test`, `npm run test:browser` and `npm run build` from the repository
root. Browser tests use Microsoft Edge by default, with the existing `PW_CHANNEL`
override. The highlights carousel test intercepts the relocated highlight
manifest's Vite module URL. Admin tests cover login, simulated session lifecycle,
protected routes and responsive read-only views. Public route tests continue to
verify invalid paths and all existing public behavior.

Refactor verification on November 12, 2026:

- Baseline: 7 unit tests, 27 browser tests and production build passed.
- Final: 7 unit tests, 28 browser tests and production build passed. The extra
  browser case covers reserved admin paths and invalid public routes.
- Production preview: 29 routes checked, with no runtime errors or local asset
  HTTP failures. Images, supplied video metadata, browser back/forward and main
  content focus passed.
- All 71 local module imports resolved. The 27 extracted declarations outside
  App/Route matched their original bodies; the 11 moved feature/asset files
  compared byte-for-byte, and the split data reconstructed the original exactly.
- Source CSS changed only its two relative asset URLs. Production CSS was
  byte-identical to the baseline build. No screenshot pixel-diff comparison was
  performed; existing responsive, style and interaction assertions passed.

The verification above records the November 12 restructuring milestone, not the
current management feature set or fresh test evidence. Later D1 feature documents
record browser-local persistence, registration review, teams, scheduling, results
and generated brackets. Current audit/implementation verification is linked from
[the November 15 record](audits/2026-11-15/README.md). Live shared registration and
real authorization remain separately scoped backend work.
