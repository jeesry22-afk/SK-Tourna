# D1f match scheduling implementation plan

Direct user-authorized application scope. Preserve uncommitted D1d/D1e work and
unrelated files. No Agent lifecycle changes, staging, commits or deployment.

1. Add failing unit tests for scheduling. Reuse existing matches and game/team IDs,
   discriminating managed schedules by `scheduleStatus`. Seed fixtures stay intact.
   Export the existing pure team projection/scope checks for queued eligibility
   checks, rather than adding async nested store calls or a second policy system.
2. Add `features/matches/scheduling.js` and `time.js`, composed in
   `app/matchServices.js`. Require start/end, store canonical UTC, and use fixed
   Asia/Manila (UTC+08:00) inputs, formatting and date filters. Intervals are
   half-open; adjacent matches are allowed. Reserve time for Scheduled matches
   including those needing eligibility review. Cancelled releases reservations.
3. Add shared MatchForm/MatchManagement for `/#/admin/matches` and assigned-game
   details. Create/edit/reschedule, confirmed terminal cancellation, filters and
   upcoming view. Recheck assignment and both confirmed teams in the same game
   inside the existing write queue. Reject stale edits and unsupported formats.
4. Flag invalidated participant eligibility as Needs review without mutating or
   deleting the saved schedule. Permit explicit correction/cancellation. Public
   data is whitelisted, published-game-only, and withholds invalid participants.
5. Add PublicSchedule and `/#/schedule/:gameId` for new games, plus deliberate
   integration in existing season match views. Preserve scored fixture fallbacks
   and leave bracket/standings/score code untouched. No automatic progression.
6. Add browser scenarios before wiring UI; review with Ponytail, then run complete
   unit/browser suites, production build and a preview where feasible. Record exact
   evidence, changed files and limits in `docs/DEMO_SCHEDULING.md`. Stop at D1f.

Statuses: Scheduled -> Cancelled only; rescheduling keeps the same Scheduled
record/ID. New matches and changed time/participants must be future-dated. Existing
past schedules may have location/series corrected or be cancelled. No completion,
live match, score or reopening workflow. Current supported team formats only:
Best of 3/5 for esports, Single game for Basketball; individual competitions refused.
