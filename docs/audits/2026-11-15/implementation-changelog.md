---
date: 2026-11-15
source_commit: a5195ac
branch: work/next-updates
status: Baseline audit plus approved R1 implementation
---

# Implementation changelog

## November 15, 2026 — Approved coordinated R2–R13 work

Coordinator integrated dashboard, flow and data worker changes, then completed
editing guards, PHT entry/review display, field feedback, lazy route loading,
cross-tab committed snapshots and the full UI lifecycle regression. Root causes,
affected files, before/after behavior, decisions, tests and remaining limits are
recorded in [[coordinated-improvements]]; final checks are in [[test-results]].
No commit, push, production data operation or deployment occurred. The user’s
“Do that all in one” authorizes these roadmap slices; it does not imply a
server-backed product was built or released.

Related: [[README]] · [[test-results]] · [[improvement-roadmap]] · [[known-issues]] · [[proposed-decisions]]

## November 15, 2026 — R1 approved stale competition save protection

- **Responsible:** Coordinator implementation/documentation; QA helper regression tests, focused browser verification and runtime diff review.
- **Approval:** User replied “Approved” to the explicit R1 proposal. R2–R13 remain proposed.
- **Problem/root cause:** An old complete competition form could overwrite newer settings because only reassignment had a narrow expected-state check.
- **Before → after:** Silent old-form overwrite → `GAME_CHANGED`, retained typed input and explicit reload/review/reapply. Failed reload keeps typed input and a retry action; background data refresh does not replace the editor snapshot.
- **Files:** `src/features/tournaments/games.js`, `GameManagement.jsx`, `GameForm.jsx`; `tests/game-assignments.test.js`, `tests/game-assignments.spec.js`; `docs/GAME_ASSIGNMENTS.md` and linked audit implementation/verification/status records.
- **Reason:** Prevent loss of newer settings while preserving existing organizer safeguards, patch callers and the local demo architecture.
- **Tests:** Four new service regressions failed before the fix (13 old tests passed). After the fix: focused 17 service and 6 browser tests passed; full 131 unit tests, 76 browser tests (5.1 minutes) and production build passed, zero failed/skipped. See [[test-results]]. No assertions were skipped or weakened.
- **Review:** QA helper found no required correctness changes; inspected 320/1440px conflict screenshots. No full screen-reader/contrast audit is claimed.
- **Decision:** Accepted R1 snapshot contract recorded in [[proposed-decisions]]; full-record comparison rather than timestamps alone, optional expected snapshot to preserve intentional direct patch calls.
- **Rollback:** Revert only R1 hunks in the three competition modules and their new regression cases if needed; preserve audit notes and unrelated work. No stored schema/data migration must be undone.
- **Risks:** Independent simultaneous store writers remain unsupported; direct service callers editing old snapshots must supply `expected`. General unsaved-navigation guards are R3, not implemented here.
- **Source/deployment:** Local uncommitted work on `work/next-updates`; `main` unchanged. No commit, push or deployment.

Detailed record: [[r1-stale-save-protection]]. The audit-only entry below describes the earlier baseline, not the final implementation state.

## November 15, 2026 — Discovery, specialist review and documentation baseline

| Field | Record |
| --- | --- |
| Responsible agents | Coordinator/Technical Lead; UI/UX Review; Architecture Review; Backend Review; System Flow Review; QA/Testing; Documentation |
| Source and branch | Audited application source `a5195ac`, `work/next-updates`; `main` is not the implementation target |
| Problem | Existing features expanded beyond older read-only overview documents; contributors lacked one current cross-specialty audit and an ordered improvement plan |
| Root cause | Milestone feature documentation and runtime changes advanced independently of dashboard/settings copy and top-level descriptions; independent technical/UX risks needed consolidation |
| Before | Working browser-local tournament demo, distributed historical feature documentation and no consolidated audit for this source revision |
| After | Current system map, specialist findings, proposed decisions, prioritized roadmap, known issues and fresh verification record under `docs/audits/2026-11-15/`; application behavior remains unchanged |
| Reason | Establish evidence and approval boundaries before improving the system incrementally |
| Architectural relationship | [[proposed-decisions]] PD-01/02/03 are Proposed, not accepted or implemented decisions |
| Production/source effects | No runtime rewrite, data migration, production record change, commit, push, external upload or deployment performed as part of this audit documentation |

### Documentation files and ownership

- Documentation Agent: `README.md`, `system-overview.md`, `proposed-decisions.md`, `implementation-changelog.md` in this audit directory.
- UI/UX Review Agent: `ui-ux-audit.md`.
- Architecture Review Agent: `architecture-audit.md`.
- Backend/System Flow reviewers: `backend-audit.md`, `system-flow-audit.md`.
- QA/Testing reviewer: `qa-audit.md`; the coordinator records any actual additional test-file changes and results in [[test-results]].
- Coordinator: `improvement-roadmap.md`, `known-issues.md`, `test-results.md` and consolidation/index validation.

This ownership list describes the audit artifact set, not authorization to modify another agent's files. Final changed-file evidence and test-file scope belong in the coordinator's record.

### Verification and limitations

Fresh coordinator-reported baseline: `npm test` **127 passed, 0 failed/skipped**; full browser suite **75 passed, 0 failed/skipped** in approximately five minutes; `npm run build` passed; `npm audit` reported zero known vulnerabilities for the installed dependency tree. Use [[test-results]] for commands, evidence and limitations; no historical browser result is substituted here.

Documentation Agent read existing source/configuration/reports and checked its four owned files. It did not rerun competing application suites. Earlier UI review inspected existing desktop/mobile screenshots and explicitly did not claim them as fresh captures.

The project documentation directory is the available record destination. No configured Obsidian vault/connector or external synchronization was found. No external project-management/native task phase, checkpoint or approval state was changed. The records use Markdown and Obsidian wikilinks only.

### Remaining risks and next boundary

Runtime findings remain unresolved by this documentation task. The backend reviewer reproduced stale competition edits overwriting newer saved fields, independent stores losing a successful write, and duplicate account creation when two service factories share one store. The last reproduction is latent under current singleton composition, not an ordinary same-instance UI failure. Demo credentials and client-side roles are unsuitable for production identity; static and managed views can diverge; unsaved edits and selection feedback need targeted review. See [[known-issues]] for deduplicated severity and [[improvement-roadmap]] for acceptance tests and ordering.

Before implementing an approved slice, add an entry with its root cause, exact affected files, before/after behavior, reason, responsible agent, fresh checks and failures/skips, remaining risks and linked accepted/proposed decision. Do not report a proposed improvement as completed simply because its tests or documentation were planned.
