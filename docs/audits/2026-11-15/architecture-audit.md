---
date: 2026-11-15
specialty: Architecture
status: Audit complete; improvements proposed, not approved
source_commit: a5195ac
---

# Architecture audit

Related: [[system-overview]] · [[improvement-roadmap]] · [[backend-audit]] · [[system-flow-audit]] · [[test-results]]

## Scope and current architecture

Source inspected on `work/next-updates`, at `a5195ac`. This is a React 19.3.1 / React DOM 19.3.1 JavaScript application built by Vite 8.3.7, with Node >=22.12 declared. Tests use Node's test runner and Playwright 1.65.0. These versions are declarations in `package.json`, not claims about latest vendor releases. No server, API endpoints, SQL schema, production identity provider, payment service or email integration is implemented.

| Boundary | Current responsibility and evidence |
| --- | --- |
| Bootstrap and composition | `src/app/main.jsx`; `App.jsx` owns hash changes, document title and main focus; `*Services.js` compose one shared demo store with domain service factories. |
| Routing | `src/app/routes.jsx`, `adminRoutes.jsx`, `organizerRoutes.jsx` select public/admin/organizer shells and explicit hash routes. |
| Presentation | `src/pages/` composes screens; `src/layouts/` owns shells; `src/features/` contains domain forms, views, hooks and domain services. |
| Business rules | Organizer, competition, registration, team, scheduling, result and bracket factories validate actions; no React dependency in the domain-rule modules inspected. |
| Persistence | `src/services/demoStore.js` owns cloning, metadata, serialization and a per-instance promise queue; `localStorageAdapter.js` loads/saves one JSON document. |
| State | Local React form/filter state; admin auth context; organizer session hook; service subscriptions plus browser storage/focus/visibility refresh; revision checks reject stale writes. |
| Data | Static public fixtures coexist intentionally with seeded and managed browser-local records. Source registration snapshots, confirmed roster state, match result history and bracket definitions express the domain relationships. |
| Build/deployment | `npm run build` produces static assets. `.npmrc` disables install lifecycle scripts. No tracked `.github` workflow or backend deployment definition was found. Browser tests start an isolated Vite server on port 5197. |

## Decisions worth preserving

- Feature-based composition is appropriate for the present product. No architectural evidence justifies a framework rewrite, global state library, microservices or a generic repository layer.
- A single composition point (`src/app/demoStore.js:6`) and injected persistence isolate domain tests from browser storage.
- Domain mutations perform checks inside the write queue, with defensive copies, immutable identity fields and errors on persistence failure (`src/services/demoStore.js:33-45`, `:63-88`).
- Public projections are intentionally separate from management records; confirmed lineups and finalized results are explicit lifecycle stages.
- Match results derive winners and standings; bracket progression consumes the existing match results rather than creating another editable score collection.
- Hash routing serves the existing static-hosting constraint. Preserve established URLs and accepted public fixtures while improving it incrementally.

## Findings

### AR-01 — Architecture and onboarding documents describe a superseded application

- **Severity:** Medium. Current documentation defect.
- **Current behavior:** The top-level architecture guide still describes read-only administration, no `services/` directory and no persistent management actions. README also says there is no bracket-generation engine. Later milestone documents describe the implemented CRUD, results and bracket workflows instead.
- **Evidence:** `docs/ARCHITECTURE.md:4`, `:39`, `:244`; `README.md:70`, `:88`; contrast `src/app/matchServices.js:5`, `src/app/bracketServices.js:5`, `src/features/brackets/brackets.js:17`.
- **Recommended improvement:** Update the current overview and route/data maps; label milestone documents as historical where applicable. Document static fixture fallback versus browser-local managed data explicitly. Preserve previous decisions and behavior, rather than deleting history.
- **Expected impact:** New contributors use the correct module boundaries and do not inadvertently reimplement already working features or mistake local persistence for a backend.
- **Complexity/risk:** Small; low behavioral risk because documentation only. Verify every statement against source.
- **Tests required:** Markdown links, route names and referenced source paths; no application behavior test needed for documentation alone.

### AR-02 — Shared data hook does not distinguish a new selection from background refresh

- **Severity:** Medium. Source-backed UI state risk; delayed-load reproduction still required.
- **Current behavior:** `useRegistrationData` initially sets loading true, then only writes loading false after resolution. Changing the supplied `load` function starts another request but retains the previous data, error and loading=false in the meantime. Revision checks correctly stop late responses overwriting a newer result, but do not prevent the old selection being displayed while the next selection loads.
- **Evidence:** `src/features/registrations/useRegistrationData.js:4-16`; `src/features/matches/MatchManagement.jsx:10-12`; `src/features/matches/ResultManagement.jsx:9-11`. With a delayed service, choosing another competition can temporarily show the previous competition's rows below the new selector.
- **Recommended improvement:** Separate identity-changing loads from background refreshes. Clear or key the visible data when the competition/filter identity changes, indicate the pending state and prevent actions on rows belonging to the old identity. Preserve stale-while-refresh behavior only where it is intentionally safe.
- **Expected impact:** Avoid misleading rows, controls and errors during navigation and future asynchronous service integration. Domain stale-write checks must remain in place.
- **Complexity/risk:** Small to medium; medium regression risk because this hook serves many public and management screens. Avoid replacing it with an unnecessary state-management dependency.
- **Tests required:** Controlled delayed loads for competition A then B; stale errors and out-of-order success; rejected reload and retry; unmount cleanup; background refresh without losing an active editor.

### AR-03 — Whole-document persistence is not a multi-tab or server transaction boundary

- **Severity:** High before shared operational use; explicitly documented demo limitation today.
- **Current behavior:** One store instance serializes operations with a promise chain. Independent tabs/store instances can each load an older JSON document and overwrite another writer's changes. Storage events refresh readers after a write; they do not coordinate concurrent writes. The present adapter contract cannot become safe multi-user persistence merely by changing `load` and `save` to HTTP requests.
- **Evidence:** `src/services/demoStore.js:7-23`, `:66-88`; `src/services/localStorageAdapter.js:25-29`; existing limitation in `docs/DEMO_STORAGE.md:132` and `docs/DEMO_REGISTRATIONS.md:144-148`; adapter-replacement discussion at `docs/DEMO_STORAGE.md:57-60` needs this qualification.
- **Recommended improvement:** Keep the prototype clearly local and single-writer. Before approving real multi-user operation, define server-owned domain commands, authenticated actor context and transactional conflict/capacity constraints. Retain pure validation rules and UI-facing service contracts where practical; do not move the current whole-document read/modify/write protocol unchanged to a server.
- **Expected impact:** Prevent lost updates, capacity violations and inappropriate trust in caller-provided roles during the later backend transition.
- **Complexity/risk:** Small for explicit scope/documentation; large and high risk for real backend work, requiring a separately approved design and migration plan. No migration is proposed as part of this audit.
- **Tests required:** Deterministic two-store lost-update characterization; later two-client capacity/uniqueness/conflict tests against an actual transactional backend. Same-instance queue tests cannot establish cross-client safety.

### AR-04 — Bracket integration is unusually compressed for the domain's complexity

- **Severity:** Medium maintainability concern, not proof of an incorrect bracket result.
- **Current behavior:** Critical scope, revision, seeding, linking, conflict and publishing rules are packed into long multi-statement lines. The bracket service is only 69 physical lines while containing multiple stateful workflows. This makes safety conditions and review diffs difficult to inspect.
- **Evidence:** `src/features/brackets/brackets.js:5-16`, `:33-60`; related projection/rule density in `src/features/brackets/engine.js`. The module's dependencies on teams, result parsing and scheduling are domain-relevant and do not by themselves justify a new layer.
- **Recommended improvement:** In a separate behavior-preserving change, expand control flow and name small repeated predicates only where they express actual rules. Keep service signatures, error codes, confirmations and transaction checks unchanged. Do not combine readability work with new bracket formats.
- **Expected impact:** More reliable review of complex tournament state changes and smaller, clearer future bug fixes.
- **Complexity/risk:** Medium; medium risk if conditions are accidentally reordered. Limit each slice to one operation and keep existing characterization tests.
- **Tests required:** Existing bracket, scheduling and result suites, including stale preview/revision handling, reversed participant links, correction conflicts, byes and publication privacy. No tests that merely assert formatting.

### AR-05 — Public entry eagerly imports all management routes

- **Severity:** Low; measurable optimization candidate, not an observed performance incident.
- **Current behavior:** The public route module statically imports both management routers, which import all their pages and management components. The initial module graph therefore includes admin and organizer workflows even for a visitor opening Home.
- **Evidence:** `src/app/routes.jsx:18-20`; `src/app/adminRoutes.jsx:6-16`; `src/app/organizerRoutes.jsx:4-11`. Actual bundle and device timing measurements are required before assigning a performance budget or claiming user impact.
- **Recommended improvement:** Record production bundle sizes and representative public-page loading measurements. If management code is material, lazy-load the admin and organizer route boundaries with accessible loading/error states. Keep the hand-written hash router and public interfaces.
- **Expected impact:** Potentially lower public initial download/parse cost without changing the product's architecture.
- **Complexity/risk:** Small to medium; low to medium risk around chunk failures, focus and direct links. Defer until baseline correctness and workflow improvements are complete.
- **Tests required:** Production build and chunk inspection; public initial navigation; signed-in and signed-out direct management URLs; back/forward behavior; loading, failed-chunk recovery and main-focus handling.

## Verification and evidence limits

This specialist performed read-only source, configuration and documentation inspection. No dependencies were installed, no remote service was contacted, and no production data or application source was changed. Fresh application test/build results belong to the coordinator's [[test-results]]; this document does not substitute historic milestone results for a fresh run. Browser behavior and performance claims above are expressly limited to source findings until their prescribed reproductions are run.

No Critical architectural defect was established. Production-readiness gaps are distinguished from bugs in the intentionally browser-local prototype. All remediation and ADR choices remain proposed, not approved.
