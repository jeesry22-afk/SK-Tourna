---
date: 2026-11-15
reviewer: Bolt
status: audit-complete-implementation-not-approved
---

# System flow audit

Related: [[backend-audit]], [[ui-ux-audit]], [[architecture-audit]], [[improvement-roadmap]].

## Actual flow boundary

Current flow is **user action → React component → in-process service → queued JSON-document mutation → localStorage → service notification/storage or focus event → refreshed React state**. There is no API request or database transaction in this path. Other browsers/devices do not receive these writes.

## End-to-end workflow map

| Stage | Entry point and business logic | Persistence/response/UI handling | Important conditions |
| --- | --- | --- | --- |
| Organizer setup | Admin Organizers → `accounts.create/update/setActive` | `users`; password-free projections; service subscriptions and session revalidation | Demo accounts only; username checks have BE-03 race across factory instances; deactivation blocked while published games remain assigned |
| Competition setup | Admin Tournaments → `GameManagement`/`GameForm` → `games.create/update` | `tournamentGames`; list reload after notifications | Fixed season/type; active primary organizer required to publish; reassignment confirmed; stale general edits have BE-01 |
| Public registration | Demo catalog or saved counterpart of season form → `registrations.submit` | `registrations`, Pending; local save confirmation; capacity refresh | Published, active assignment, free mode, open window, roster validity, capacity and duplicate reservations checked inside mutation |
| Review | Admin/assigned organizer → `registrations.queue/review` | Pending → Approved/Rejected with reviewer/time; local message and queue refresh | Current actor scope rechecked during write; only Pending can transition; rejection releases held slot; no email |
| Team import | Approved queue → `teams.fromRegistration` | One managed `teams` record per approved source; returns existing team on repeat | Approval does not itself create a team or publish names |
| Lineup | `TeamForm` → `teams.update/confirm/reimport` | Embedded players/captain, source snapshot and Draft/Confirmed state | Edits return to Draft; source/team revisions checked; duplicates/roster rules revalidated; only eligible Confirmed projections become public |
| Scheduling | Matches or assigned game → `scheduling.create/update/cancel` | Managed `matches`; PHT instants, explicit end, schedule status | Two eligible confirmed teams; future edits; overlap protection; cancelled records retained; finalized matches cannot be cancelled here |
| Results | `ResultManagement`/`ResultForm` → `results.saveDraft/finalize` | Embedded draft/history; latest final projected; derived standings refreshed | Original participants/format locked after result work; drafts not public; correction reason/confirmation; previous final survives until replacement finalized |
| Bracket | `BracketManagement` → `preview/generate/schedule/link/setPublished/detach` | Definition on competition; node links on matches; archive retained | Single elimination only; current preview required; explicit separate publication; finalized winners/byes advance; downstream conflict review blocks unsafe progression |
| Public display | `Season`, `PublicSchedule`, `PublicLineups`, `PublicStandings`, `PublicBracket` | Public service projections combined with preserved fixture fallback | No private contacts/identifiers/history in projections; fixture preservation is deliberate; saved date overlay is missing in FL-01 |

`useRegistrationData` uses request revisions to discard late responses and subscribes to feature/game events plus storage, focus and visibility changes (`src/features/registrations/useRegistrationData.js:5`). Notifications refresh UI after successful writes and listener exceptions do not roll back persisted changes. This is useful state refresh, not a concurrency or security guarantee.

## Findings

### FL-01 — Saved competition and public fixture dates have different display sources

- **Severity:** Medium usability/design gap; not a confirmed violation of the original fixture-preservation contract.
- **Current behavior:** An administrator can edit the competition's `date`, and that value is saved, but the public season header continues to display its original fixture date. Saved name/status and format are already used selectively, producing a mixed old/new view.
- **Evidence:** `src/features/tournaments/games.js:44` saves the date; `src/features/registrations/registrations.js:10` builds the public competition projection without `date`; `src/pages/public/Season.jsx:26` overlays saved name/status, while `:45` always renders `season.date`.
- **Purpose/dependency check:** `docs/GAME_ASSIGNMENTS.md:26` documents dates on organizer details, and `:45` explicitly preserves public fixture routes in the original assignment phase. Later registration integration overlays selected saved fields. No explicit requirement was found promising a saved-date overlay. The omission is therefore a decision to clarify, not proof that the earlier implementation was wrong.
- **Recommended improvement:** Decide the authoritative public display contract for saved competitions, add approved display fields to the existing public projection and overlay them consistently in `Season`. Preserve fixture fallback for competitions without a published saved counterpart. Do not globally replace intentional sample archives.
- **Expected impact:** Prevents public schedules and admin event details from contradicting one another.
- **Complexity/risk:** Low to Medium; projection and public rendering/tests. Confirm whether this free-text display date or a new structured event range should be authoritative before widening the data model.
- **Tests required:** Edit and publish an existing seeded competition with a distinctive synthetic date; assert the matching public season heading updates after reload and subscription refresh. Unpublished fixtures and other seasons must retain their existing behavior; public projection must still omit private fields.
- **Evidence level:** Source-traced end to end; not a newly executed browser reproduction in this review.

### FL-02 — Registration and match scheduling use different time-entry conventions

- **Severity:** Medium operational usability risk; current behavior is disclosed, not a proven conversion defect.
- **Current behavior:** Registration open/close inputs interpret browser-local times, while match start/end inputs use Philippine Time independent of browser location. An organizer traveling or using a differently configured machine must switch mental conventions within the same admin workspace. Submission/review timestamps use browser-default `toLocaleString` without an explicit zone label.
- **Evidence:** `src/features/tournaments/GameForm.jsx:4` and `:46`; `src/features/matches/time.js`; `src/features/registrations/RegistrationManagement.jsx:38` and `:46`.
- **Recommended improvement:** Approve one event-time convention, preferably the already-established PHT match convention for this project, and use it consistently for registration entry/display. Share conversion/formatting helpers and label the zone beside fields. Keep persisted instants in canonical UTC. Existing stored instants must not be reinterpreted or migrated destructively.
- **Expected impact:** Reduces accidental early/late closure and makes admin review times unambiguous.
- **Complexity/risk:** Medium because date behavior is a public contract; policy and compatibility tests precede the change.
- **Tests required:** Run the same entry/display flow under Asia/Manila, UTC and America/New_York (including DST dates), verify canonical stored instants and inclusive-open/exclusive-close boundaries, and preserve existing saved values.

### FL-03 — Schedule copy leaves the distinction between explicit generation and automatic progression unclear

- **Severity:** Low; optional wording improvement, not a verified functional defect.
- **Current behavior:** Public schedule text says `No automatic bracket generation` even though a Single-Elimination generation workflow is available. Generation is explicit/manual-triggered and not every format is supported; the blanket wording no longer explains the distinction well.
- **Evidence:** `src/features/matches/PublicSchedule.jsx:19`; `src/features/brackets/brackets.js:17` implements previewed generation; `src/features/brackets/PublicBracket.jsx` correctly describes finalized results/byes and the Double Elimination limitation.
- **Recommended improvement:** Use precise copy such as `Brackets are generated separately for supported Single-Elimination competitions` where relevant, or remove the unrelated sentence from schedules. Keep unsupported format limitations explicit in their own views.
- **Expected impact:** Reduces contradictions when reviewing the working demo.
- **Complexity/risk:** Low; copy-only improvement after approval.
- **Tests required:** Update any affected text assertions; confirm schedule and bracket screens continue explaining local-only persistence and draft/public states accurately.

## Cross-cutting issues and intentional steps

- BE-01/BE-02 in [[backend-audit]] affect the whole flow: valid-looking saves may overwrite newer data or independently queued writes.
- Team creation after approval, explicit captain/lineup confirmation, result draft/finalization, bracket preview/publication and correction-conflict review each implement a meaningful invariant. They are not automatically redundant clicks to remove. Streamline navigation around these checkpoints while retaining explicit decisions.
- Editing a confirmed team intentionally returns it to Draft and can withhold dependent public matches/results until eligibility is restored. Treat this as a consequential operation to explain in the UI, not a reason to bypass eligibility validation.
- Static fixture fallback for unpublished or unmapped sample records is deliberate compatibility behavior. Avoid counting sample fallback as real saved output or silently deleting it during refactoring.
- Failed writes throw and preserve prior stored bytes; UI retry handlers exist. Reloading current data after conflicts should preserve unsaved form input until the user explicitly chooses to discard/reapply it.

## Verification and limitations

This reviewer traced source paths through each stage and executed the three synthetic backend reproductions recorded in [[backend-audit]]. No user records or browser storage were mutated, no workflows were rewritten, and no new API/database exists as a result of this audit. Coordinator owns fresh unit/browser/build results and consolidated QA coverage gaps. Visual design and full accessibility assessment are owned by the UI reviewer. All recommended behavior changes remain proposed until approved.
