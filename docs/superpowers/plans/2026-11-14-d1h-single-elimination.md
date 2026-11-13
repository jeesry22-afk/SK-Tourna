# D1h: Single-Elimination Bracket Implementation Plan

Direct user-authorized application scope D1h. D1d–D1g checkpoints were created
and verified first (111 unit, 71 browser tests, production build). These are local
execution notes, not AI Agent lifecycle updates. Follow Superpowers test-first
implementation/fresh verification and Ponytail simplicity review. No D1h commit.

## Design and scope

Use optional `bracket`/`bracketHistory` fields on an existing tournamentGame;
reuse the current storage interface, key and schema. Save one confirmed seed
order with stable bracket/node identities, then derive rounds, byes and winners
from existing matches and their finalized result history. No second score store.
Manual seed order or normalized-name order are deterministic. Standard mirrored
seeding gives higher seeds first-round byes; no scores or fake matches for byes.

Only Single elimination team competitions are eligible. Preview must match the
current competition/teams/matches revision at generation. Duplicate generation
is blocked; regeneration requires explicit confirmation and is blocked while
active linked matches exist. Preserve old definitions and all original matches.

Match linking updates an existing row, never creates its duplicate. Scheduling
uses D1f, validates resolved participants and node uniqueness in its queue.
Result drafts do not advance. D1g finalization/correction derives progression;
new downstream schedule/result conflicts require explicit review bound to the
current bracket/matches. Never retarget or erase downstream records silently.
Explicit detach archives a linked match with reason/confirmation, preserving
scores/schedules while freeing the bracket node. Conflicts/eligibility loss block
further progression and champion display until resolved. Recheck all scope inside
queued writes; stale previews/edits fail with reload instructions.

Bracket publication is explicit and separate from game publication. Public
projections expose rounds, eligible team display names, final scores and champion
only; no drafts, reasons, accounts or registration details. Keep static bracket
fixtures when no published demo bracket exists. No Double Elimination generation.

## Testable slices and file map

- [x] Domain tests first: `tests/brackets.test.js`, then implement pure seeding,
  graph projection/conflicts in `src/features/brackets/engine.js` and scoped
  preview/generate/publish/link/detach/schedule APIs in `brackets.js`.
  Compose in `src/app/bracketServices.js`. Cover 2/4/6/8/16 teams, byes,
  deterministic ordering, duplicates, stale preview, ownership/reassignment,
  linking, persistence, draft/final progression, correction conflicts and champion.
- [x] Integrate shared guards in scheduling/results/game services. Prevent unresolved
  or conflicting node scheduling/results, duplicate links and format changes with
  active bracket data. Require reviewed downstream conflicts on finalization.
  Preserve archived linked matches and all prior fixture/registration semantics.
- [x] Build shared `BracketView.jsx` and `BracketManagement.jsx`; compose on existing
  Admin Matches and Organizer GameDetails. Preview seeding, confirm generation,
  publish, select node, schedule or link existing match, review/detach conflicts.
  Reuse MatchForm and existing result management; add only needed CSS.
- [x] Add `PublicBracket.jsx` and public `/#/bracket/:gameId` route with catalog
  link and season integration. Keep original fixture components untouched.
- [x] Browser tests in `tests/brackets.spec.js` exercise preview/confirmation,
  byes, scheduling/linking, result progression/correction, publication/privacy,
  ownership, refresh and responsive layouts. Run full unit/browser/build,
  review data loss/privacy and simplicity, document exact inventory/limits and
  verification in `docs/DEMO_BRACKETS.md`. Preserve unrelated baseline hashes,
  HEAD/index and the seven excluded documents; stop after D1h without committing.
