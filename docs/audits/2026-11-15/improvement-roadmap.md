---
date: 2026-11-15
status: All slices implemented and verified within the agreed demo scope
source_commit: a5195ac
owner: Coordinator
---

# Prioritized improvement roadmap

**Latest approval:** The user approved the remaining roadmap together. The
original proposal states below are superseded by [[coordinated-improvements]],
which records the actual demo implementation and production boundary for every
item. R13 includes browser coordination and a production security contract, not
a deployed server or database. Final checks are in [[test-results]].

Related: [[README]] · [[known-issues]] · [[proposed-decisions]] · [[test-results]]

The user approved R1 first and then R2–R13 together. All are implemented within
the browser-demo scope and verified by 143 unit tests, 89 browser tests and a
production build. R13's production security contract is documented; a production
backend was not built or deployed. No external native task state was changed.
Existing framework, public interfaces, fixture fallback and accepted design are
preserved. See [[coordinated-improvements]] for the implemented decisions.

## Prioritization and deduplication

Priorities combine observed impact, evidence strength, current reach, implementation risk and effort. High risk before production is distinguished from a defect during ordinary demo use. Complexity S means a bounded local slice; M means a few coordinated modules/tests; L means a separately designed capability, not a time estimate. Source-level risks are not presented as reproduced failures.

| Order / ID | Improvement | Findings merged | Impact / effort / risk | State |
| --- | --- | --- | --- | --- |
| 1 / R1 | Reject stale competition saves | BE-01 | High integrity / M / Medium | Complete locally; 131 unit / 76 browser passed, build passed; [[r1-stale-save-protection]] |
| 2 / R2 | Make dashboard/settings/demo descriptions accurate | UX-01, AR-01, QA-01; optional FL-03 clarification | High operator clarity / S-M / Low | Implemented: saved-data dashboard and accurate scope descriptions |
| 3 / R3 | Preserve unsaved editing work | UX-02, QA-04 | High user-work preservation / M / Medium | Implemented: editor, route, filter, logout and unload guards |
| 4 / R4 | Decide saved date ownership in public season display | FL-01 | Medium policy/consistency ambiguity / S / Low-Medium | Implemented: nonblank published date with fixture fallback |
| 5 / R5 | Validate organizer uniqueness inside the store mutation | BE-03 | Medium latent integrity / S / Low | Implemented: current-data uniqueness inside mutation |
| 6 / R6 | Mark selection-changing reads pending and key their data | AR-02, QA-04 | Medium state correctness / M / Medium | Implemented: keyed pending state and safe background refresh |
| 7 / R7 | Share competition selection between match panels; link prerequisites | UX-03, UX-06 | Medium workflow clarity / M / Medium | Implemented: shared competition context and prerequisite links |
| 8 / R8 | Use an approved event timezone consistently | UX-04, FL-02 | Medium scheduling clarity / M / Medium | Implemented: PHT entry/review and unchanged UTC instants |
| 9 / R9 | Announce feedback consistently, improve phone information hierarchy | UX-05, UX-07, QA-05 | Medium usability / S-M per slice / Low-Medium | Implemented: mobile hierarchy and accessible feedback; manual audit limits retained |
| Later / R10 | Restore non-sensitive filter context via URLs | UX-08 | Low demo impact / M / Medium | Implemented: allowlisted hash-query filter state |
| Later / R11 | Make compressed bracket code easier to review | AR-04 | Medium maintainability / M / Medium | Implemented: domain bracket readability, behavior preserved |
| Measure / R12 | Assess route splitting and store/projection cost | AR-05, backend performance notes | Unmeasured / S investigation / Low | Measured: lazy route chunks and synthetic store costs; no speculative cache |
| Separate gate / R13 | Agree persistence/concurrency and production security boundary | BE-02, AR-03, QA-03 | High before shared operational use / L / High | Implemented: browser coordination and production contract; no deployed backend |

QA-02 adds a real UI lifecycle regression across approved slices; it does not justify deleting efficient seeded stage tests. QA-05 manual accessibility checks accompany affected UI changes. Documentation drift (AR-01) is consolidated with R2 rather than listed as a second implementation priority.

## First reviewable implementation slices

### R1 — Competition stale-save protection

- **Root cause:** Full form snapshot is accepted without expected record revision; only organizer reassignment checks a narrow expected value.
- **Owner:** Backend engineer, with QA review. Depends on agreement that stale settings must fail rather than silently merge.
- **Affected files:** `src/features/tournaments/games.js`, `GameManagement.jsx`, `GameForm.jsx` if reload UI is needed; `tests/game-assignments.test.js`, `tests/game-assignments.spec.js`. Audit every `games.update` caller before changing its contract; direct setup callers must remain deliberate and documented.
- **Smallest change:** Use a deterministic expected record snapshot/revision for editor saves and compare inside the existing store mutation factory. Keep current reassignment confirmation. A conflict must preserve typed fields and offer explicit reload/review rather than overwrite.
- **Acceptance:** A completed newer save survives submission of an older editor; stale capacity/visibility cannot be restored silently; ordinary saves and confirmed reassignment still work; reload/reapply succeeds. No timestamp-only uniqueness assumption.
- **Verification:** Add failing service test and sequential two-page stale editor test; run focused assignment tests, unit suite, full browser suite and build. This does not claim to fix simultaneous cross-store races (R13).

### R2 — Accurate operational dashboard and documentation

- **Root cause:** Early read-only fixture copy and counts survived introduction of managed local records.
- **Owner:** Frontend engineer plus documentation review. Read-only projections reuse existing services, no new data store.
- **Slice R2a:** `src/pages/admin/Dashboard.jsx`, `tests/admin.spec.js`: derive explicitly named pending/competition/team summaries from appropriate existing services; show unavailable on read failure, not zero. Verify empty/populated store, changes after actions and storage failure; update obsolete dashboard assertions.
- **Slice R2b:** `src/pages/admin/Settings.jsx`, `src/features/admin/DemoNotice.jsx`, `src/layouts/AdminLayout.jsx`, `src/layouts/admin/Sidebar.jsx`, `tests/admin.spec.js`: distinguish saved browser-local management from read-only content and absent shared backend. Verify copy for each route and existing navigation. Avoid announcing all pages as editable.
- **Slice R2c:** `README.md`, `docs/ARCHITECTURE.md`, `docs/ADMIN.md`: align current behavior with source, preserve historical milestone records and distinguish native tooling on other machines from this checkout. Check links and source references; no artificial unit tests for prose.
- **Acceptance:** Populated local data is reflected accurately; no universal claim that changes are unsaved; no claim of a shared database or production security. Public fixture compatibility remains unchanged.
- **Verification:** Focused admin browser cases, affected screenshots and baseline checks after code changes; Markdown validation for prose.

### R3 — Protect one editor at a time, then extend the pattern

- **Root cause:** Component-local edits are discarded by unmount, cancel or selection changes.
- **Owner:** Frontend engineer with flow/QA review. Start with the competition editor; do not change all forms in one large patch.
- **Affected boundaries:** `src/app/App.jsx`, competition `GameForm.jsx`/`GameManagement.jsx` and assignment browser tests. A small shared guard may be justified only for its actual route/cancel consumers; preserve established hash navigation.
- **Acceptance:** Dirty cancel/navigation/reload asks before discarding; declining preserves values and location; successful save clears dirty state; untouched forms do not prompt. Pending saves cannot be interrupted into inconsistent success. No browser storage autosave of applicant/private fields is introduced.
- **Verification:** Keyboard and mouse cancel; sidebar, Back/Forward and reload; failed save; normal post-save navigation. Then repeat a bounded slice for team, match and result forms, with their own dependency/caller review and regression tests.

### R4 / R5 — Bounded follow-on integrity fixes

- **R4 files:** `registrations.js` public projection, `Season.jsx`, registration-management unit/browser tests (under their existing feature/test directories). Confirm existing free-text event display date is authoritative; project only that field and preserve unpublished fixture fallback. Verify edit → publish → public refresh and private-field exclusion. Do not invent a structured date migration.
- **R5 files:** `src/features/organizers/accounts.js`, `tests/organizer-accounts.test.js`. Move create/update uniqueness checks into the store's synchronous current-document fields factory. Two account factories sharing one store must not save duplicate usernames or poison listing. Existing password-free projections and error behavior remain. Cross-tab atomicity remains R13.

## Later slices and release boundaries

- **R6:** First reproduce with deliberately delayed injected reads. Distinguish a new competition selection from harmless background refresh; prevent mismatched visible records without destroying active form edits. Test out-of-order success/error and cleanup before touching all hook consumers.
- **R7:** Lift a shared `gameId` in the existing Matches page and pass it to scheduling/results/bracket components, which already support scoped game IDs. Keep explicit review/finalization/publication steps. Add prerequisite links only after routing/context behavior is agreed. No new workspace architecture is required to solve the first slice.
- **R8:** Proposed PHT policy uses canonical UTC instants and explicit labels; stored instants are not reinterpreted. Test entry under Manila, UTC and New York/DST, plus registration window boundaries.
- **R9:** Add schedule live status first; separate field-specific validation from mobile density changes. Verify keyboard, screen-reader announcements manually, 320/360/768/1440px, long values and zoom/reflow. Preserve accepted sports design and public media choices.
- **R10–R12:** Specify deep-link state before changing route parsing; refactor bracket formatting in small behavior-preserving sections; measure actual route/roster cost before optimizing. No added dependency merely to format code or parse a small query.
- **R13:** Current queues protect a store instance, not independent writers. Before promising multi-tab reliability, approve a supported lock/transaction strategy with failure behavior and concurrent last-slot/duplicate/result tests. Before real registrations or collaboration, separately approve server-owned identity, authorization, transactional persistence, private-data controls, recovery and deployment. No backend vendor/database/framework is selected by this audit.

## Execution record required for every approved slice

Record approval and exact scope, root cause, caller/dependency review, failing regression, minimal implementation, files modified, before/after behavior, fresh pass/fail/skip counts, risks and related proposed/accepted decisions in [[implementation-changelog]]. Update [[known-issues]] only when the evidence supports resolution. Do not mark native external tasks complete, publish, push or deploy by inference.
