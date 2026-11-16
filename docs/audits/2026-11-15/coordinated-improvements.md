---
date: 2026-11-15
branch: work/next-updates
status: Implemented and verified locally
---

# Coordinated improvements R2–R13

Related: [[improvement-roadmap]] · [[known-issues]] · [[test-results]] · [[implementation-changelog]]

The user approved the remaining roadmap together (“Do that all in one”), then requested direct, efficient execution and meaningful documentation only. R1 was preserved. Coordinator integrated the independent dashboard, data and flow work, completed editing/timezone/accessibility integration and owns final verification. No backend vendor, production deployment or external data operation was selected or performed.

| Item | Implemented behavior and main files |
| --- | --- |
| R2 | Dashboard reads saved competitions, pending applications, managed teams and upcoming matches, with actionable queue links and unavailable/error states. Settings/notices/sidebar and current overview docs distinguish local management from read-only content. `Dashboard.jsx`, `Settings.jsx`, `DemoNotice.jsx`, management layout/styles and root guides. |
| R3 | Competition, organizer, team, schedule, result and public registration forms protect unfinished input. Route/filter/cancel/logout transitions ask before discarding; pending saves cannot be interrupted. Browser reload/close warning is registered only while needed. Hash Back/Forward rejection restores the existing entry; in-page skip links remain focus actions. Background organizer revalidation retains editors until a new scope, access revocation or error requires replacing them. `features/forms/`, `App.jsx`, form components and organizer hooks. |
| R4 | Published nonblank saved competition dates reach the matching public season hero; blank/unpublished dates retain fixture fallback. Public projection includes only the approved date, without widening private fields. `registrations.js`, `Season.jsx`. |
| R5 | Organizer create/update checks uniqueness and existence inside the store mutation, preserving password-free projections. `accounts.js`. |
| R6 | The shared read hook immediately hides previous-selection data/errors while loading a new selection, suppresses old responses and retains safe same-selection background data/editors. `useRegistrationData.js`. |
| R7 | One Matches competition selector scopes scheduling, results and brackets. Competition changes clear old bracket preview/seed/node state. Missing eligible lineups link to the relevant team workflow; disabled prerequisite states differ from pending work. `Matches.jsx`, match/bracket management components. |
| R8 | Registration window entry and registration review timestamps use PHT/UTC+8, consistent with schedules. Existing UTC instants round-trip unchanged, including seconds. `GameForm.jsx`, `RegistrationManagement.jsx`, existing `matches/time.js` helpers. |
| R9 | Compact phone metrics, readable action hierarchy, consistent live save/loading messages, native-constraint field/error associations and first-invalid-field focus. Existing palette, public design, dialogs and table containment retained. `admin.css`, management/form components and `useFieldFeedback.js`. |
| R10 | Non-sensitive competition/status/organizer/date/upcoming filters persist in supported hash queries, refresh and Back/Forward. Private form contents never enter URLs. Query listeners receive only accepted navigation events. `useWorkspaceFilters.js`, `App.jsx`, queue/team/match panels. |
| R11 | Bracket domain modules reformatted into readable blocks with normalized AST equivalence checked by the data worker; domain behavior and safeguards preserved. `brackets.js`, `engine.js`. No new formatter dependency. |
| R12 | Admin/organizer route areas load lazily behind accessible loading and error recovery. Measured public entry decreased from 450.25 kB (128.73 kB gzip) to 357.10 kB (107.99 kB gzip); this is emitted bundle size, not measured network latency. `routes.jsx`. |
| R13 | Same-origin participating tabs coordinate complete mutations and initialization using Web Locks. A committed IndexedDB snapshot plus a localStorage revision marker defeats the stale renderer-cache race reproduced by the real two-page test; localStorage schema/version and legacy records remain intact. Missing/denied lock or snapshot capability refuses unsafe writes while allowing existing readable data. `demoStore.js`, `localStorageAdapter.js`, `browserStorageJournal.js`. The production security/persistence contract remains a documented release boundary, not a claim of implemented server security. |

## Root causes and decisions

The important integration failures were an initial redirect effect racing route initialization, organizer hooks unmounting children on every asynchronous revalidation, and Web Locks alone not preventing a renderer from reading an older localStorage cache. Each was reproduced in the browser and corrected without deleting the test. The cross-tab test requires both unrelated successful writes to survive, duplicate usernames to produce exactly one success, and final-slot capacity to admit one registration.

The R13 browser snapshot journal is an additive local storage mechanism, not a production backend or destructive migration. Operations complete only after the snapshot transaction commits. Mirror writes roll back on journal failure; deterministic tests check prior bytes/tokens and readability. Explicit external modifications with the current revision token remain visible to corruption/revalidation checks. Direct uncooperative writes and other devices are outside the coordination contract. Clear demo data using the confirmed store reset or browser **Clear site data**, including local storage and IndexedDB; clearing only one mirror is not a full data purge.

PHT is now the approved event-entry convention. Old stored instants are not shifted. URL filters carry only allowlisted operational identifiers. The current framework, hash URLs, local demo identities, public fixture fallback and explicit review/finalization/publishing stages remain.

## Verification evidence

- New service regressions reproduced stale snapshot, uniqueness and independent-writer failures before fixes. New browser regressions reproduced stale dashboard/date/selection behavior and missing editing guards.
- Final unit suite: **143 passed, 0 failed/skipped**. Production build passed, with 141 modules and route chunks listed in [[test-results]].
- Focused browser checks passed for stale/save recovery, editing/history, PHT across Manila/UTC/New York, native invalid-field feedback, selection refresh, dashboard/date projections, genuine tab contention and unavailable capabilities.
- A full two-team UI journey passed: organizer and competition creation → two submissions → approvals → teams/captains/confirmed lineups → bracket generation/publication → scheduled match → result draft/finalization → public champion. Setup records were created through forms, not seeded through services. No server-write requests or public private-field exposure occurred.
- Earlier broad runs were stopped after integration failures and are not reported as passes. The final frozen-code browser run passed **89 tests**, 0 failed/skipped, in **4.0 minutes**. The complete UI lifecycle passed in that run. See [[test-results]].
- Bracket formatting retained the data worker's normalized AST equivalence check and existing 16 bracket service tests. No existing assertions were removed or skipped. Tests intentionally discarding failed-save input now explicitly accept the new beforeunload prompt.
- Synthetic in-memory store read probe (10 reads after warm-up): 100/1,000/5,000 news records averaged 4.70/10.97/46.13 ms. This includes memory cloning/validation, not real browser/storage/rendering latency; it justifies retaining the current modest-scale store and documenting the scaling boundary instead of adding speculative indexing/caches.

## Remaining release boundaries

This remains an inspectable browser-local demo. Production requires server-derived identity/session authorization, transactional uniqueness/capacity/revision checks, private-data/upload controls, retention/recovery and deployment decisions described in [[data-improvements]]. No real authentication, cross-device sharing, payments or email delivery was added. Native unload warnings are browser-dependent, especially on mobile; no full screen-reader, contrast, real-device or production load certification is claimed. Existing static content and broader unsupported tournament formats remain intentional.

November 17: implementation is organized into focused commits on `work/next-updates`; `main` is unchanged. Consult Git history and remote refs for publication state. Meaningful rollback follows file/slice boundaries and must retain the legacy localStorage document; do not erase browser data to revert code.

Official implementation references: [React lazy](https://react.dev/reference/react/lazy), [Web Locks](https://www.w3.org/TR/web-locks/), [beforeunload behavior](https://developer.mozilla.org/en-US/docs/Web/API/Window/beforeunload_event).
