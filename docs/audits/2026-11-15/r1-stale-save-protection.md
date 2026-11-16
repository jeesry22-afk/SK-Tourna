---
date: 2026-11-15
status: Implemented and verified locally
branch: work/next-updates
base_commit: a5195ac
---

# R1 — Stale competition save protection

Related: [[improvement-roadmap]] · [[backend-audit]] BE-01 · [[implementation-changelog]] · [[known-issues]] · [[test-results]]

## Approval and root cause

The user approved R1 after the coordinator proposed it as the first implementation. Other roadmap items remain proposed. Competition forms previously submitted a complete old snapshot against the latest record without a revision comparison, allowing a sequential stale editor to restore old names, capacity or visibility. Organizer reassignment guarded only the current organizer identity.

## Change and compatibility

The competition service now returns an opaque, read-only record revision using the existing scheduling service's snapshot pattern. Editor saves compare their captured revision against the current record inside the existing store mutation queue. A mismatch throws `GAME_CHANGED`, without saved-byte changes or success notifications. The same expected snapshot accompanies the reassignment-confirmation retry. Identical timestamps do not hide changed fields.

The form preserves its typed values on conflict and offers an explicit reload that warns it replaces unsaved edits. Reload fetches the current competition/catalog and remounts the form using its revision. Failed reads preserve the old form, show the error and retain the reload action. Successful reload lets the user review and reapply changes.

Direct service calls omitting `expected` retain intentional patch semantics. Explicit `expected` values must have a matching revision. This additive interface preserves existing setup/service callers; any caller submitting a previously opened snapshot must opt into the revision contract. There is no schema/version change, persisted revision field, new dependency, cross-tab lock or backend.

## Files and responsibilities

- Coordinator: `src/features/tournaments/games.js`, `GameManagement.jsx`, `GameForm.jsx`; interface documentation in `docs/GAME_ASSIGNMENTS.md`; audit/changelog/roadmap updates.
- QA helper: `tests/game-assignments.test.js`, `tests/game-assignments.spec.js`; independent focused verification and diff review.
- Existing caller review covered `games.update`/`tournamentGames.update` in application source and synthetic test setup. The only application competition editor is `GameManagement`; it now supplies `expected` on both save paths.

## Verification

- **RED:** Focused service suite: 13 existing tests passed and all 4 added regressions failed for the expected missing stale guard. Initial restricted Node execution encountered `EPERM`; the authorized retry produced the real failing assertions.
- **GREEN:** Focused service suite: 17 passed, 0 failed/skipped. Covers identical timestamps, rejected bytes and notifications, queued competing editor saves, malformed expected values, legacy patch compatibility and reassignment safety.
- Added browser journey: two actual editor pages sharing browser storage, first save completed before stale second save; conflict retains inputs; failed reload retains them; explicit reload gets current fields; reapply/save survives refresh. Responsive conflict screenshots at 320/1440px.
- Full unit suite: **131 passed**, 0 failed/skipped; full Edge browser suite: **76 passed**, 0 failed/skipped in 5.1 minutes; production build passed. Independent QA review found no required corrections. Fresh phone/desktop conflict screenshots inspected by QA helper and coordinator; diff whitespace and local documentation links passed. Detailed results are in [[test-results]], separate from the earlier audit baseline.

## Risks and boundaries

This protects sequential stale snapshots and same-store queued writes that use the expected-record contract. It does not make independent simultaneous whole-document writers transactional (BE-02/R13), enforce production authentication or prevent navigating away from unsaved forms (R3). A complete-record comparison can conservatively reject an edit after bracket-related competition data changes; reloading is the safe recovery. Reload explicitly replaces typed values, so it is never automatic after a storage/focus notification. Existing public views and visual design remain unchanged.

No production data, deployment, commit or push is part of this change. Work remains on `work/next-updates`; `main` is unchanged.
