# D1h: temporary Single-Elimination brackets

This is direct user-authorized application work, not an AI Agent lifecycle
transition. D1d–D1g were checkpointed first, exactly as approved:

| Milestone | Local commit |
| --- | --- |
| D1d | `44315fc74c7d389f996a12c9523861d02eb8ade8` |
| D1e | `c2316da209b5a55bbe5262f1bf622637957922b7` |
| D1f | `74e073355154553abcc8e48de006fda5db441f17` |
| D1g | `d7adbd23ac6acdf036a8f4a8ccf46ff87098dfdb` |

Their patch fingerprints, per-commit staged whitespace checks and exact tree
identities passed. The post-commit application passed 111 unit tests, 71 browser
tests and production build before D1h began. Seven excluded context documents
were preserved and left unstaged. D1h itself is not committed.

## Management workflow

1. Use the existing game form to select **Single elimination**, then approve
   registrations, create teams and confirm valid lineups. Seeded fixture teams
   cannot enter generated demo brackets. Individual formats remain unsupported.
2. Admin uses `/#/admin/matches`, **Single-Elimination bracket**, and selects a
   competition. An active assigned organizer uses the same panel in
   `/#/organizer/games/:gameId`. Other formats keep their existing views.
3. Select at least two eligible teams. **Manual seed order** supports up/down
   ordering; **Team name** sorts normalized names and then stable IDs. Select
   **Preview seeding** before **Generate bracket**, then confirm the preview.
   A changed team, competition or match invalidates the old preview.
4. Higher seeds receive first-round byes when the count is not a power of two.
   Standard mirrored seeds prevent first-round bye-vs-bye matches. Byes advance
   a team without creating a match, score or result. All rounds are displayed.
5. Open **Manage rNmM** to inspect a node. Only resolved, eligible pairings can
   be scheduled. Reuse the existing D1f form; participants are fixed by the node.
   Future dates, PHT conversion, interval conflicts and format validation retain
   the existing scheduling rules.
6. If a matching unlinked schedule exists, review and **Link existing match**
   instead. It keeps the original ID, schedule and results, including reverse
   home/away orientation. This operation never creates a duplicate match.
7. Use existing D1g **Open results**, save a draft, review and finalize. Only a
   valid final advances a winner; drafts do not. The last final determines the
   champion. Scores are read from the original match, never copied to another
   editable result/standings collection.
8. **Publish bracket** requires explicit confirmation, a published actively
   assigned game, eligible seeded teams and no conflicts. The bracket starts as
   draft even if its competition is public. **Hide bracket** is explicit too.
9. Regeneration requires a new preview and destructive confirmation. Active
   linked schedules/results block it. Previous definitions are archived; no
   match, registration, team or score is silently deleted.

## Corrections and downstream conflict review

Before downstream schedules exist, a corrected finalized winner recalculates
later participants immediately. A correction draft leaves the previous final
and progression intact until finalization.

If finalization would contradict a downstream scheduled/completed match, the
domain service returns `BRACKET_CONFLICT_REVIEW_REQUIRED` with affected round,
node and match IDs plus a review token. The result UI presents this information
in a second explicit confirmation after ordinary D1g finalization review. The
token binds the review to current competition, registration, team and match data;
a changed graph requires a fresh review. Approval commits only the upstream
result. Downstream schedules/results stay byte-for-byte unchanged and become
**Conflict**; progression and champion display stop. Draft or stale result edits
cannot bypass this review.

To resolve a conflict, inspect the old linked match, enter a detachment reason,
and confirm **Detach linked match**. This archives the original match linkage:
schedule and complete result history remain available read-only in management,
while the bracket node is freed for a corrected schedule or reviewed existing
match. Archived rows no longer reserve team time or appear publicly. Detaching
an earlier node may itself leave later nodes unresolved/conflicted; the full
displayed graph revision and explicit confirmation prevent silent replacement.
There is no automatic cascading deletion or participant rewriting.

Lineup/source eligibility changes keep seed references and schedules/results but
mark affected nodes **Needs review** and block advancement. Reconfirm an eligible
lineup to restore its progression. Missing/unavailable teams are not replaced
with fixtures or assigned fabricated scores.

## Storage and services

The existing version-1 D1a key, collections, adapter, seed and confirmed reset
contract are unchanged. No database, backend, API, dependency or migration is
introduced. A competition gains optional fields:

```text
bracket: { id, method, seedIds, visibility, createdAt }
bracketHistory: [ previous bracket definitions ]
```

Its fixed seed order deterministically defines node IDs `r1m1`, `r1m2`, etc.
The combination of bracket ID, competition ID and node ID is stable. Rounds,
participants, byes, conflicts and champion are derived on reads, not independently
persisted mutable copies. Generated bracket IDs cannot reuse archived identities.
Competition format is fixed to Single elimination once a definition exists.

Existing matches gain an optional link:

```text
bracketLink: { bracketId, nodeId, detachedAt: null | UTC timestamp, detachReason }
```

`engine.js` implements seeding, validation, projection and shared match guards.
`brackets.js` implements scoped preview/generate/publication/link/detach and
delegates scheduling to D1f. D1f/D1g invoke the same pure guards inside existing
queued write factories. Every preview/mutation checks current ownership and the
expected content revision; no successful notification precedes persistence.
Bracket changes invalidate existing scheduling/result subscribers so link and
archive actions update other panels immediately. Invalid saved definitions or
links fail safely without reset. Same-store queued duplicate generation and
scheduling admit only one operation.

## Public views

`/#/bracket/:gameId` is linked from the demo competition catalog. Existing season
Bracket tabs use the published demo graph when available, otherwise retain their
original fixture brackets. The existing fixture component and generator are
unchanged. Published graphs show rounds, display names, final scores, bye/winner
progression, review states and champion. Linked schedules/results are withheld
from other public demo projections until their bracket is published, and are
withheld again if archived or conflicted. Ordinary unlinked D1f/D1g behavior is
unchanged.

Public projections exclude draft scores, correction/detachment reasons, reviewing
accounts, registration contacts, in-game identities, birth dates and result
history. Unavailable seeded teams use a public placeholder. Frontend permissions
remain demo restrictions, not secure authorization.

## Changed-file inventory

Created:

```text
docs/DEMO_BRACKETS.md
docs/superpowers/plans/2026-11-14-d1h-single-elimination.md
src/app/bracketServices.js
src/features/brackets/BracketManagement.jsx
src/features/brackets/BracketView.jsx
src/features/brackets/PublicBracket.jsx
src/features/brackets/brackets.js
src/features/brackets/engine.js
src/pages/public/DemoBracket.jsx
tests/brackets.spec.js
tests/brackets.test.js
```

Modified:

```text
src/app/routes.jsx
src/features/matches/MatchForm.jsx
src/features/matches/MatchManagement.jsx
src/features/matches/ResultForm.jsx
src/features/matches/ResultManagement.jsx
src/features/matches/results.js
src/features/matches/scheduling.js
src/features/matches/standings.js
src/features/tournaments/games.js
src/pages/admin/Matches.jsx
src/pages/organizer/GameDetails.jsx
src/pages/public/DemoRegistrations.jsx
src/pages/public/Season.jsx
src/styles/admin.css
src/styles/global.css
```

## Verification and limits

Verified November 14, 2026:

| Check | Result |
| --- | --- |
| `npm.cmd test` | 127/127 passed: 111 existing plus 16 bracket cases |
| `npm.cmd run test:browser` | 75/75 passed: 71 existing plus four bracket workflows; retries disabled |
| `npm.cmd run build` | Passed; 135 modules; no dependency or deployment configuration changes |
| Focused bracket browser suite | 4/4 passed |
| Compiled production preview | Generation, confirmed regeneration, publication, D1f schedule, D1g final, refresh and public champion/season bracket passed |
| Preview errors/assets/writes | No page errors, local HTTP failures or backend writes observed |
| Presentation | 320/768/1440px containment; 1440px/320px bracket and 360px public champion screenshots inspected |
| Git | Four approved D1d–D1g commits only; D1h unstaged and uncommitted |

The initial browser preview assertion counted both the Bye state and its empty
opponent label. It was scoped to actual node states; the two correct byes were
unchanged. All existing tests remain intact. Source was unchanged during the
final full browser run; only task documentation was finalized afterward.
The compiled-preview server was stopped.

Ponytail review traced seeding through stored definitions, queued links,
schedule/result guards, corrected progression, detachment, subscriptions and
public projections. No remaining blocking finding was identified for the
documented browser-local scope. This is a scoped Codex review, not independently
admitted AI Agent verification or a production security audit.

Run `npm.cmd test`, `npm.cmd run test:browser`, `npm.cmd run build`.
Domain tests exercise 2/4/6/8/16 teams, bye allocation, deterministic ordering,
stale/duplicate/concurrent operations, schedule reuse, drafts/finals, corrections,
downstream conflicts, champion, scope, persistence, publication and corruption.
Browser tests exercise actual management/public flows, stale preview,
reassignment, confirmed linking and conflict resolution, with 320/768/1440px
containment. A compiled-only preview also exercises generation, regeneration,
publication, D1f scheduling, D1g finalization, refresh and public champion.

Only Single Elimination is implemented. No Double Elimination, consolation,
third-place match, reseeding mid-generation, forfeit/dispute workflow, live match
clock or official event seeding policy. Counts 2–1024 validate against eligible
teams; automated count coverage is 2/4/6/8/16, with browser scenarios up to six.
No large-bracket performance claim is made. Byes are explicit structural advances.

Use invented test information only. Browser-local records are temporary and
frontend role restrictions are not production security. D1a retains its existing
separate-tab/store-instance last-writer-wins limitation; queued same-instance
checks are not backend transactions. There is no cross-device synchronization or
secure audit log. No AI Agent state is changed and no D1h commit is authorized.
