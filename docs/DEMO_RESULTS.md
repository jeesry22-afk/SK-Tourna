# D1g: temporary match results and standings

Direct user-authorized SK-Tourna application development. This does not update
or complete any AI Agent task, phase, checkpoint or approval. It extends D1a–D1f
in the existing browser-local demo. No backend, database, real authentication,
new dependency, deployment or automatic bracket generation.

## Management workflow

1. Create an eligible match using D1f. Admin opens `/#/admin/matches`; an assigned
   organizer opens `/#/organizer/games/:gameId`.
2. In **Match results and standings**, choose **Open results**. Result editing
   is separate from the schedule editor. Competition/result-state filters are
   available; choose one competition to display its derived standings.
3. Enter each played game's scores in order. Add/remove the last game as needed;
   leave blanks for an incomplete draft. **Save result draft** preserves these
   values after refresh. Drafts are not public and do not count toward standings.
4. Review the saved draft, then **Finalize saved draft** and confirm the scores.
   Unsaved changes must be saved before finalization. The service derives the
   winner rather than trusting a caller-supplied winner or participant ID.
5. To correct a final, enter replacement scores and a required reason, explicitly
   confirm **Save correction draft**, review it, then confirm finalization again.
   The previous final stays public and counted until the correction is finalized.
6. **Result history** retains all finalized versions, game scores, winner,
   timestamp, reviewing role/account identity and correction reasons. It is
   management-only. Draft saves are not additional finalized history entries.
7. Cancellation and eligibility-review flags stay separate from result state.
   Cancelled matches are read-only in the result editor; their saved drafts and
   history are retained. Finalized matches cannot be cancelled through the
   schedule editor. Participants and format stay locked once result work exists;
   a different pairing needs a new schedule. Venue/time editing remains D1f work.

## Scoring contract

| Competition | Supported match formats | Per-game input | Valid final |
| --- | --- | --- | --- |
| MLBB, CODM, Valorant | Best of 1, 3 or 5 | `1:0` or `0:1`, meaning the game winner | First to 1, 2 or 3 game wins |
| Basketball | Single game (BO1) | Whole point scores from 0 to 999 | One complete non-tied score |

These are explicit demo scoring policies, not official event rules. Esports
game winners represent map/game outcomes, not kills or Valorant/CODM round
counts. No per-round, quarter, overtime, forfeit or dispute subsystem is added.
Basketball does not acquire esports BO3/BO5 behavior. Unknown/individual formats
remain unsupported rather than being coerced into team competitions.

Reject negative/fractional/out-of-range scores, caller-supplied winners/identity,
missing final scores, ties, insufficient series wins and games after a series
has been decided. Empty/partially filled drafts may be saved. This testing demo
permits entering results for future scheduled dates; no live match clock is
inferred. No score or bracket is generated automatically.

## Persistence and consistency

`src/features/matches/results.js` owns scope, transitions and writes.
`resultRules.js` owns score/result-history validation. `standings.js` derives
rankings. They use the same injectable D1a store and queued field factories;
none imports React or localStorage.

The original `matches` record gains only an optional result object:

```text
result: {
  draft: null | { games, savedAt, savedBy, correctionReason },
  history: [{
    version, matchId, tournamentGameId, homeTeamId, awayTeamId, series,
    gameTypeId, games, homeScore, awayScore, winnerTeamId,
    finalizedAt, reviewedBy, correctionReason
  }]
}
```

Scores are pairs of numbers or draft-only nulls. History version numbers start
at one and form stable per-match revision identities. Each finalized revision
retains the original match/competition/participant/format IDs. Existing D1a
metadata, scheduling fields, sixty scored fixtures, collection names, storage
key, schema version, seed and reset contract are preserved. There is no new
results or standings store and no migration/reset of saved records.

Every result write requires the full displayed match-content revision, checks
current active organizer assignment and current confirmed-team eligibility
inside the store's queue, validates the complete replacement result, and saves
before emitting a success notification. Stale result/schedule edits require an
explicit reload. Corrupt saved history, mismatched identities or inconsistent
scores/winners fail closed without rewriting existing bytes. Failed writes
preserve the previous document.

Reassignment immediately changes read/write access. Lineup/source changes keep
finalized history but may flag a match for review: such results are withheld
publicly and excluded from current standings until eligibility is restored.
No historical result is silently deleted or reassigned to another team.

## Derived standings and public data

Only the existing **Round robin** team format supports a standings table.
Single/Double elimination report that standings are unsupported and retain the
existing illustrative bracket view; D1h bracket generation is not started.

- Esports preserve the prototype's three points per series win, then points,
  wins, normalized team name and stable ID. Game wins/losses are shown as useful
  totals but do not alter this ranking policy. No draws are accepted.
- Basketball ranks by match wins, point difference, points scored, normalized
  team name and stable ID. It displays basketball points for/against, not the
  esports three-point award.
- Names use NFC normalization, trimmed/collapsed whitespace and lowercase;
  lexical comparison and stable ID avoid insertion-order or locale ties.
- Played, wins, losses, scores for/against, points where applicable, win rate
  and ordinal rank are calculated on each read from current eligible finalized
  matches. A zero-match team has zero win rate. Draft/cancelled/review-flagged
  results and static fixture matches never count in demo standings.

These deterministic policies are labelled **demo** in management/public views;
official league and tie-break rules require separate approval.

Public `/#/schedule/:gameId` and existing season Matches & results views show
only finalized eligible scores, winner and played-game outcomes alongside the
schedule. Round robin season views expose a Standings tab using the saved
competition format, and standalone schedule pages include the supported table.
Existing fixture views remain fallbacks when no published demo schedules exist.
When demo matches require review, explain the empty state rather than substitute
fixture scores. Public projections exclude drafts, history, reasons, reviewing
accounts and private registration/contact/player identity fields.

## Verification

Run `npm.cmd test`, `npm.cmd run test:browser` and `npm.cmd run build`.
`tests/match-results.test.js` covers scoring, transitions, scope/reassignment,
stale/queued edits, preserved identities/history/fixtures, corruption/write
failures, refresh and sport-specific ranking/tie-breaks. Browser cases exercise
actual entry/finalization/corrections/history, BO1/BO3/BO5, public projection,
standings, ownership, stale reload, quota failure and responsive layouts.

### Verified November 14, 2026

| Check | Result |
| --- | --- |
| `npm.cmd test` | 111/111 passed: 94 existing plus 17 result/standings cases |
| `npm.cmd run test:browser` | 71/71 passed: 67 existing plus four result workflows; retries disabled |
| `npm.cmd run build` | Passed; 128 modules; existing static hosting configuration |
| Focused result/registration browser run | 10/10 passed after empty-state fix |
| Compiled production preview | Admin draft -> refresh -> finalization -> public scores -> season standings passed |
| Preview errors/assets/network writes | No page errors, HTTP failures or backend writes observed |
| Responsive checks | 320/768/1440px containment; 320px editor, 360px public result and 1440px standings screenshots inspected |
| Preservation | All unrelated pre-D1g files byte-identical; original fixture/bracket sources, configuration, HEAD and empty index preserved |

The first full run reported 69/71: the new empty result table introduced a
second live status element beside registration review confirmations. Rendering
the static empty result state as ordinary text fixed both failures without
changing existing tests or the shared table. All affected tests and the complete
suite were rerun successfully. One new test was also corrected to reopen the
Standings tab after reload, preserving the existing default-tab behavior.

Ponytail review followed domain inputs through queued writes, schedule identity,
history, subscriptions, management UI and public projections. The scoped review
identified no remaining blocking issue for the documented single-browser demo.
This was a Codex review, not independently admitted AI Agent verification or a
production security audit. No existing tests were removed or relaxed. Source
remained unchanged during the final full browser run; only documentation was
updated afterward. The temporary compiled-preview server was stopped.

## Changed-file inventory

Relative to the pre-D1g working tree, 11 files were added:

```text
docs/DEMO_RESULTS.md
docs/superpowers/plans/2026-11-14-d1g-results.md
src/features/matches/PublicStandings.jsx
src/features/matches/ResultForm.jsx
src/features/matches/ResultManagement.jsx
src/features/matches/StandingsTable.jsx
src/features/matches/resultRules.js
src/features/matches/results.js
src/features/matches/standings.js
tests/match-results.spec.js
tests/match-results.test.js
```

Eleven existing files were extended, preserving their prior uncommitted work:

```text
src/app/matchServices.js
src/features/matches/MatchForm.jsx
src/features/matches/MatchManagement.jsx
src/features/matches/PublicSchedule.jsx
src/features/matches/scheduling.js
src/features/registrations/registrations.js
src/pages/admin/Matches.jsx
src/pages/public/DemoSchedule.jsx
src/pages/organizer/GameDetails.jsx
src/pages/public/Season.jsx
src/styles/admin.css
```

`registrations.js` only adds the saved competition format to its existing public
game projection so season tabs use the correct format. Existing registration
rules, bracket/fixture scoring, seed, adapter, authentication, routes, package
dependencies, Cloudflare configuration and unrelated documentation are unchanged.

## Limits

Use invented test information only. Browser accounts and role guards are not
secure authorization; public means this browser/origin's demo view. There is
no cross-device sync. D1a's separate-tab/store-instance whole-document
last-writer-wins limitation remains; content-revision checks and the shared
queue do not create a backend transaction system. The history is not a secure
audit log against a user editing localStorage. This milestone neither claims
agent-managed approval nor starts D1h.
