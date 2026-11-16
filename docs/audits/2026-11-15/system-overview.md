---
date: 2026-11-15
source_commit: a5195ac
branch: work/next-updates
reviewer: Documentation Agent
status: Observed architecture
---

# System overview

**Current implementation update:** The approved coordinated work adds accurate
operational read models, editor/navigation guards, shared competition/query
context, PHT entry/review, accessible feedback, lazy management route areas and
same-origin coordinated writes backed by a committed browser snapshot. The
original version-1 localStorage data is retained; IndexedDB stores its committed
snapshot/revision. The module map below describes the audit baseline where not
explicitly updated. See [[coordinated-improvements]] for final behavior and
[[test-results]] for current verification. This remains a browser-only demo.

Related: [[README]] · [[architecture-audit]] · [[backend-audit]] · [[system-flow-audit]] · [[ui-ux-audit]] · [[test-results]]

## Product and runtime boundary

SK Tourna is a public tournament portal and development organizer workspace for Sangguniang Kabataan, Barangay Manga, Matanao. The public portal browses tournament categories, seasons, sample news/highlights, results, brackets and lineups. The newer management demo supports organizer accounts, competition assignments, registration review, teams/lineups, scheduling, results/standings and single-elimination brackets.

All operational persistence is browser-local. There is **no implemented backend service, HTTP API, database server, production identity provider, payment processor, email sender or shared multi-device storage**. Browser-side service methods are JavaScript interfaces, not HTTP endpoints. Real participants, passwords and sensitive records should not be used in this prototype.

## Declared technology and configuration

| Area | Observed implementation |
| --- | --- |
| Language/UI | JavaScript ES modules and JSX; React/React DOM `19.3.1` |
| Build | Vite `8.3.7`; declared Node `>=22.12.0`; private package `0.1.0` |
| Styling | Plain CSS; shared public styles and scoped management styles; Barlow Condensed/DM Sans through Google Fonts with fallbacks |
| Routing | Hand-written hash router; no React Router dependency |
| State | Component state, admin auth context, organizer session hook, injected service subscriptions and browser refresh events |
| Persistence | Versioned JSON document in localStorage; sessionStorage demo session markers |
| Unit testing | Node built-in test runner, `tests/*.test.js` |
| Browser testing | Playwright `1.65.0`, `tests/*.spec.js`, default Microsoft Edge channel |
| Install policy | `.npmrc` sets `ignore-scripts=true`; lockfile supplies dependency resolution |
| Hosting | Static build in `dist/`; hash URLs avoid server route rewrites. No tracked production deployment pipeline was established in this audit. |

Versions above describe the repository declaration, not vendor recommendations or latest releases. No new dependency is proposed by this overview.

## Module map

| Path | Responsibility |
| --- | --- |
| `src/app/main.jsx` | React root and style imports |
| `src/app/App.jsx` | Hash-change state, document title, scroll reset and main focus |
| `src/app/routes.jsx`, `adminRoutes.jsx`, `organizerRoutes.jsx` | Route selection, shells, demo guards and not-found states |
| `src/app/*Services.js`, `demoStore.js` | Compose domain factories with the shared store and related services |
| `src/layouts/` | Public, admin and organizer shells; responsive navigation |
| `src/pages/public`, `admin`, `organizer`, `auth` | Screen composition and route entry points |
| `src/features/` | Domain-specific presentation, hooks and pure JavaScript services/rules |
| `src/services/demoData.js`, `demoSeed.js` | JSON shape/version validation and reproducible fixture seed |
| `src/services/demoStore.js`, `localStorageAdapter.js` | Generic collection operations, metadata, cloning, per-instance serialization and browser adapter |
| `src/components/` | Small shared presentation utilities/icons |
| `src/assets/`, `src/styles/`, `public/highlights/` | Imported artwork, styles and supplied local video files |
| `tests/` | Domain/service and browser workflow tests |
| `docs/` | Architecture, milestone workflow documentation and this audit |

The existing architecture separates composition, feature rules and generic storage. It does not require a framework rewrite. See [[architecture-audit]] for actual weaknesses and evidence.

## Routes and primary views

All paths below occur after `/#`:

- Public: `/`, `/tournaments`, `/tournaments/:category`, `/tournaments/:category/:year`, corresponding `/register`, `/news` and article routes.
- Functional local demo: `/registrations`, `/registrations/:gameId`, `/lineups/:gameId`, `/schedule/:gameId`, `/bracket/:gameId`.
- Admin login: `/admin-login`; workspace `/admin`, with `/tournaments`, `/seasons`, `/registrations`, `/teams`, `/matches`, `/highlights`, `/news`, `/organizers` and `/settings` children.
- Organizer login: `/organizer-login`; workspace `/organizer` and `/organizer/games/:gameId`.

Public fixture routes intentionally coexist with managed records. A published matching local competition can supply managed registration, lineup, schedule/result or bracket views. Where no eligible local projection exists, supported season views retain documented sample fixtures. Publication in this context means visibility in the same browser's public demo, not an internet upload.

## Local data relationships

The schema version is `1`. One document contains the collections listed in `src/services/demoData.js`. Metadata includes IDs and ISO timestamps; feature services perform richer domain validation. These collections are not SQL tables and have no database indexes or foreign-key engine.

| Record/collection | Role and relationships |
| --- | --- |
| `users` | Demo organizer identity, credentials and active state; used by assignments and frontend scope checks |
| `seasons`, `gameTypes` | Season/category metadata referenced by competitions |
| `tournamentGames` | Competition; references season, game type and primary organizer; includes registration policy, visibility and optional bracket definition/history |
| `registrations` | Competition-scoped applicant team/roster snapshot with review status; pending/approved records consume local capacity |
| `teams` | Fixture or managed team; managed teams reference an approved registration and competition, with editable roster and lineup state |
| `matches` | Competition and two teams; schedule state, timing, optional bracket link and result draft/finalized history |
| `teamMembers` | Reserved collection in the document; current managed roster fields reside with managed team records rather than implying a separate relational player subsystem |
| `highlights`, `news` | Document collections exist; supplied public media/news also use feature fixtures. Do not infer a full content editor from collection names. |
| `activityEvents` | Available collection; not proof of a comprehensive operational audit-log subsystem |

Seeds are reproducible sample data: competitions start as drafts/unassigned; no applicant submissions or organizer accounts are fabricated. Managed teams require approved registrations; seeded fixture teams are not automatically eligible for scheduling/generated brackets. The result service derives winners and standings; bracket progression consumes finalized match results rather than storing a second editable score source.

## Authentication and authorization

Admin credentials are intentionally public demo values compared in client code. Admin session state is a sessionStorage marker and React context. Organizer login compares saved demo credentials; organizer session restoration rechecks the saved account and active status. Domain operations recheck competition assignment and active organizer scope.

These checks support simulated workflows and error handling. They do not establish secure authorization: callers can inspect/change browser data and supply client-side actor identities. A future server must derive the actor from authenticated server context and enforce permissions there. No real credentials are reproduced in this audit record.

## Data flow and consistency

```mermaid
flowchart LR
    A[User action] --> B[React page/form]
    B --> C[Injected domain service]
    C --> D[Validation and lifecycle rules]
    D --> E[Shared demo-store queue]
    E --> F[localStorage JSON document]
    F --> E
    E --> C
    C --> G[Service subscribers and read projections]
    G --> B
```

The flow has no API/network/database hop. Store operations clone caller values, validate JSON/metadata and queue reads/mutations within one store instance. Storage errors preserve prior stored bytes; invalid data is not silently reset. Domain operations use expected-state checks for sensitive transitions.

Subscriptions and storage/focus/visibility events refresh views. Revision counters prevent outdated asynchronous responses replacing newer ones. They are not a cross-tab write lock or a database transaction. Independent browser tabs can still overwrite whole-document changes; see [[backend-audit]] and [[architecture-audit]].

## Important workflows

1. Admin creates an organizer and a draft competition, assigns an active organizer and explicitly publishes it.
2. A visitor submits invented registration details to an eligible open competition. The browser saves Pending locally; no email/server delivery occurs.
3. Admin or assigned organizer reviews the registration. Approval is distinct from creating a managed team.
4. Create a team from the approved registration, edit the roster/captain, then explicitly confirm a valid lineup. Confirmed public projections exclude management-only information.
5. Schedule eligible teams, edit venue/time or explicitly cancel. Times use Philippine Time; registration-window entry currently uses browser-local time, an audited inconsistency.
6. Save result drafts, review/finalize, derive standings, and retain finalized history/correction reasons. Drafts do not replace a public final.
7. For single elimination, preview seeds, confirm generation, schedule/link resolved nodes, finalize results to advance winners, and explicitly publish the bracket. Corrections that affect downstream schedules require conflict review; existing schedules/results are preserved.

See [[system-flow-audit]] for detailed failure paths and regression scenarios.

## External dependencies and operational boundaries

Google Fonts is an external font request. Artwork and supplied videos are served as static assets. No application HTTP data client, live score integration, upload service, payment gateway or email integration was found in inspected source. No runtime secrets or production configuration are needed for this demo.

The development server binds `127.0.0.1` by default. Browser tests run a separate Vite server at port `5197`, use one worker/no retries and retain traces on failure; `PW_CHANNEL` selects another installed supported browser channel. Generated build/test output and dependencies are ignored. Production build success verifies packaging, not an actual deployment or secure production readiness.

## Verification

The coordinator reported the fresh baseline unit run as **127 passed, 0 failed/skipped**, the full browser run as **75 passed, 0 failed/skipped**, build passed, and npm audit reported zero known dependency vulnerabilities for the installed tree. [[test-results]] is the authoritative command/evidence record. Audit results have limits: no database, load test, real-device certification or production security review is implied by passing prototype tests.
