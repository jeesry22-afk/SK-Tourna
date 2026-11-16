---
date: 2026-11-15
specialty: QA and testing
status: Audit complete; regression additions proposed, not approved
source_commit: a5195ac
---

# QA and testing audit

Related: [[test-results]] · [[improvement-roadmap]] · [[architecture-audit]] · [[ui-ux-audit]] · [[system-flow-audit]]

## Current behavior and evidence

The repository has meaningful tests rather than only render smoke checks. Node tests exercise pure domain factories and injected adapters. Playwright tests exercise real forms, browser persistence, assigned-organizer scope, private-field projections, native confirmation acceptance/cancellation, layout containment and failure recovery. Tests intentionally use synthetic records and fresh browser contexts; no production database or HTTP business API exists to integration-test.

Representative strengths:

- `tests/demo-store.test.js:117` checks blocked access, reads and failed persistence; `tests/demo-store-guards.test.js:11` verifies queued rules see committed data.
- `tests/registration-management.test.js:140` verifies one remaining slot admits one same-instance queued submission.
- `tests/match-results.test.js:94`, `:110` check queued reassignment and stale competing writes.
- `tests/brackets.test.js:40`, `:92`, `:110` cover stale previews, assigned scope and same-instance competing bracket actions.
- `tests/registration-management.spec.js:34` actually submits the public registration UI, inspects the same record and approves it through the organizer UI.
- `tests/match-scheduling.spec.js:94` injects persistence failure and checks unsaved changes do not appear in stored schedules.
- `tests/brackets.spec.js:26` schedules a generated node and finalizes scores through the UI, then verifies the public champion.

No skipped/focused tests were found by the source search for `test.skip`, `test.fixme`, `test.only`, `describe.skip` and `.todo(`. This is not a statement of exhaustive branch coverage. No measured code-coverage threshold is configured in `package.json`, so a coverage percentage is unknown.

## Findings

### QA-01 — Tests preserve a dashboard assertion that contradicts functional registrations

- **Severity:** Medium.
- **Current behavior:** Admin login tests require the registration metric to be an unavailable dash and require the text “Submission data not connected.” A functional local registration can exist while this passing assertion remains unchanged.
- **Evidence:** `tests/admin.spec.js:34-35`; `src/pages/admin/Dashboard.jsx:14`, `:41`; compare the real registration flow in `tests/registration-management.spec.js:34-57`.
- **Recommended improvement:** With the approved dashboard correction, replace the obsolete assertion with a scenario that creates a registration, verifies the pending dashboard count, approves/rejects it and verifies the corresponding transition. Cover the truly empty initial store separately.
- **Expected impact:** Dashboard tests protect the product's current behavior instead of fossilizing a superseded milestone.
- **Complexity/risk:** Small to medium; low test risk. Preserve login, session and failure assertions rather than weakening the test to generic text visibility.
- **Tests required:** Empty counts; one pending application; approved/rejected transition; reload persistence; failed read and accurate local-demo wording.

### QA-02 — There is no single UI journey crossing every major handoff

- **Severity:** Medium.
- **Current behavior:** Domain and stage-specific browser coverage is substantial. However, later workflow tests generally prepare prerequisite records by importing service singletons inside `page.evaluate`. That is effective for focused tests but bypasses earlier UI steps, so a collection of passing stage tests does not establish that users can discover and complete the entire tournament lifecycle.
- **Evidence:** `tests/team-management.spec.js:3-16` seeds an approved registration directly; `tests/brackets.spec.js:3-8` creates organizer, competition, registrations and confirmed teams through services; compare `tests/registration-management.spec.js:34` for UI submission and `tests/brackets.spec.js:26` for the later UI stage.
- **Recommended improvement:** Add one small representative two-team UI journey after the agreed workflow corrections: create organizer and competition, publish/open registration, submit two teams, approve applications, create/confirm lineups, generate/publish bracket, schedule/finalize, verify public output. Keep all existing fast seeded tests.
- **Expected impact:** Catches missing navigation, inconsistent selectors, failed cross-stage handoffs and undocumented setup steps without duplicating every domain rule in an enormous browser test.
- **Complexity/risk:** Medium; test runtime and selector brittleness require discipline. Use existing accessible labels and keep helper functions at real user actions.
- **Tests required:** The representative happy path plus an explicit failed-save boundary; verify no server-write request and no private fields in public projections. Assert meaningful saved/public outcomes rather than only success messages.

### QA-03 — Same-instance concurrency coverage must not imply cross-tab consistency

- **Severity:** High before shared operational use; current scope is an acknowledged local demo.
- **Current behavior:** Concurrent tests use one factory/store queue. Sequential fresh-adapter persistence is covered, and browser tests use multiple pages to test refresh/revocation, but these do not characterize overlapping independent store writes to the same whole-document storage key.
- **Evidence:** `tests/demo-store.test.js:69`, `:90-98`; `tests/registration-management.test.js:48`, `:140`; `tests/brackets.test.js:110-113`; implementation `src/services/demoStore.js:7-23`. The limitation is already acknowledged in `docs/DEMO_REGISTRATIONS.md:144-148`.
- **Recommended improvement:** Add a deterministic two-store characterization with a controlled load/save barrier and record that cross-instance concurrent writes are unsupported. When shared writes are separately approved, replace that limitation with actual transaction/conflict acceptance tests against the authoritative backend. Do not rename current same-instance tests as multi-user guarantees.
- **Expected impact:** Prevents an unjustified production-consistency claim and provides a precise acceptance boundary for future storage work.
- **Complexity/risk:** Small characterization test; high complexity for true shared-write remediation. No important data or browser profiles should be used.
- **Tests required:** Independent stores, simultaneous capacity reservation, duplicate identity and unrelated-record update; assert exact final bytes and distinguish successful calls from durable outcomes. Future backend tests must show the intended invariant under two actual clients.

### QA-04 — Delayed data changes and unfinished-form navigation lack targeted regression coverage

- **Severity:** Medium.
- **Current behavior:** Existing tests cover stale domain writes, reassignments, failed persistence and preservation of an unfinished public registration during revalidation. They do not cover the shared hook showing prior-selection data while a changed load is pending, nor a leave/stay decision when navigating away from a dirty competition or match form.
- **Evidence:** Hook behavior at `src/features/registrations/useRegistrationData.js:4-16`; local competition filter in `src/features/matches/MatchManagement.jsx:8-12`; existing positive revalidation case `tests/registration-management.spec.js:159`; result service stale-write coverage `tests/match-results.test.js:110` is a different layer.
- **Recommended improvement:** Add controlled-delay selection/retry tests alongside the approved hook correction. Add dirty-form cancel, sidebar navigation, hash back/forward and reload tests alongside the approved unsaved-edit protection. Do not silently discard data merely to simplify test expectations.
- **Expected impact:** Protects UI context and entered work in realistic asynchronous interactions, while retaining the already-tested domain checks.
- **Complexity/risk:** Medium; use controllable promises/events instead of fixed sleeps. Do not monkey-patch production source or disable failure checks.
- **Tests required:** A-to-B selection with delayed A completion; stale error after B success; pending selection hides/disables A actions; failed B load and retry; dirty stay/leave and save success; failed save retains entered values.

### QA-05 — Responsive containment checks are stronger than current accessibility evidence

- **Severity:** Medium coverage gap; no new accessibility failure is established by this finding alone.
- **Current behavior:** Browser tests check narrow widths, visible controls, keyboard-operable navigation and some focus restoration. Source contains no automated Axe integration or complete management-form keyboard journey. A no-overflow assertion does not prove legibility, screen-reader announcements, contrast or touch usability.
- **Evidence:** `tests/admin.spec.js:114-147`; `tests/match-scheduling.spec.js:94-97`; `tests/brackets.spec.js:21-23`; `playwright.config.js:8-12` uses one Edge channel by default, with no browser/device project matrix. Search found keyboard-specific public coverage in `tests/keyboard.spec.js` but no full admin lifecycle keyboard-only test.
- **Recommended improvement:** For changed screens, add focused keyboard and accessibility assertions: labels, first-error focus, save announcements, disabled-action explanation, dialog focus restoration and table access. Perform manual screenshot/contrast review of meaningful states. Add browser/device coverage only against agreed supported targets rather than introducing a large matrix without a product requirement.
- **Expected impact:** More credible accessibility evidence and fewer operational problems on small screens and assistive technology.
- **Complexity/risk:** Small to medium per affected flow; low behavioral risk. Automated scanning is helpful but is not accessibility certification.
- **Tests required:** Keyboard-only registration review and match edit; announced save/error states; mobile content and focus containment; representative empty/loading/error states; agreed browsers and a real touch-device pass before a public launch.

## Fresh checks and limitations

Results supplied directly by the coordinator during this audit, not rerun by this specialist:

| Check | Available result |
| --- | --- |
| `npm test` | 127 passed, zero failed/skipped; initial sandbox `EPERM` was resolved by the coordinator's escalation and rerun. |
| `npm run build` | Passed; 135 transformed modules; emitted JS 441.52 kB, gzip 126.31 kB. Bundle size is not a measured loading-time result. |
| `npm audit --json` | Zero known vulnerabilities reported. This is dependency-advisory evidence, not a security certification. |
| Targeted admin browser suite, earlier in this session | Seven tests passed. |
| Full Playwright browser suite | Coordinator confirmed all 75 passed, zero failed/skipped, in 5.0 minutes. See [[test-results]] for the consolidated execution record. |

This specialist ran read-only source searches and test inspection only. One Windows wildcard search syntax failed and was rerun with `rg` directory/glob arguments; this did not execute or affect application tests. No test source, application source, dependencies, configuration or production state was changed. Required regression tests above remain planned until their associated behavior changes are approved. Existing expectations were not deleted, skipped or lowered.
