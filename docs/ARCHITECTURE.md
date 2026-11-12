# Application architecture

This is a structural refactor of the existing public React/Vite prototype. It
retains the hand-written hash router, static fixtures, registration previews,
styles, markup and interactions. No routing dependency or backend was added.

## Entry point and data flow

`index.html` loads `src/app/main.jsx`, which imports global styles and mounts
`App`. `App` owns the hash-change listener, scroll reset, document title and main
content focus. `PublicLayout` renders the existing header, main element and footer
without adding DOM wrappers. Its `route`, `mainRef` and `children` props keep it
independent of route matching. The route-keyed error boundary still resets when
the hash changes.

`src/app/routes.jsx` resolves category, season and article records and passes
them to public pages. Pages compose domain components from `src/features/`.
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

There are no API integrations, shared hooks, general utility modules or admin/auth
pages today, so there are no speculative `services/`, `hooks/`, `lib/`,
`pages/admin/`, `pages/auth/` or `features/dashboard/` directories. Create them when
real consumers or functionality require them.

## Routes

All paths below are hash paths; `/tournaments` means `/#/tournaments` in the browser.
Keep hash navigation so direct links and browser back/forward work without server
rewrite rules. Existing empty/trailing-segment handling is unchanged.

| Hash path | Public page / behavior |
| --- | --- |
| `/` | Home |
| `/tournaments` | Tournament categories |
| `/tournaments/:category` | Season archive |
| `/tournaments/:category/:season` | Season details |
| `/tournaments/:category/:season/register` | Existing registration preview or unavailable notice |
| `/news` | News feed |
| `/news/:article` | Article |
| `/admin`, `/admin/*` | Reserved; existing Page not found response, no admin functionality |
| Unknown category, season, article or route | Existing Page not found response |

## Future admin boundary

No admin dashboard, login, organizer tools or authenticated backend exists. The
router explicitly reserves the first `admin` segment and currently returns the
same public not-found page as before. A hash namespace is not an authorization
mechanism. No functional admin interface is exposed by this refactor.

When real organizer functionality is implemented:

1. Keep application bootstrap and hash navigation in `src/app/`. Dispatch the
   `/admin` segment to a separate admin route resolver before public routing.
2. Add actual admin pages under `src/pages/admin/` and an independent
   `src/layouts/AdminLayout.jsx`. Select layouts at the application route boundary:
   public routes use `PublicLayout`; authorized admin routes use `AdminLayout`.
   Never nest AdminLayout inside PublicLayout or import public header/footer into
   it. Keep main-focus management and error recovery appropriate to each shell.
3. Require real session/role checks before mounting organizer pages, and enforce
   authorization independently at every backend operation. Add `pages/auth/` only
   if the chosen authentication flow actually needs app-owned auth pages.
4. Reuse domain components and logic from `features/` where appropriate. Add
   `features/dashboard/` only when a dashboard exists; keep private organizer
   records separate from public fixtures. Put actual API clients in `services/`
   when the backend integration is implemented. Follow the validation, privacy,
   capacity and publishing requirements in [REGISTRATION.md](REGISTRATION.md).
5. Give admin its own styles. Current global CSS intentionally preserves all
   public selectors and cascade order, including element selectors such as
   `main`, `footer` and `table`. Plan public-style scoping as a separately verified
   change when introducing a second shell; do not assume the current public
   stylesheet is suitable for admin screens.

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

## Source tree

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
manifest's Vite module URL. Route tests also check that reserved admin paths keep
the existing not-found response without exposing organizer functionality.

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

The project still uses sample data and registration previews. Live registration,
backend authorization and an admin interface remain future work.
