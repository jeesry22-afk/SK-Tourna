# D1e: browser-local teams and lineups

Direct user-authorized application work. No AI Agent task, phase, checkpoint or
approval is updated. This extends the uncommitted D1d implementation; it does not
commit it. No backend, database, production authentication or deployment is added.

## Use the workflow

1. Submit a demo registration to a published open free competition and approve it
   through D1d. Approval alone still does not create a team or publish a roster.
2. The assigned organizer opens `/#/organizer/games/:gameId`. Admin can instead
   open `/#/admin/teams`, with competition, organizer, search and lineup filters.
3. In **Teams and lineups**, select an **Approved registration** and choose
   **Create team**. The team starts as Draft. Repeating the operation returns the
   existing team and preserves edits, including under same-store concurrent calls.
4. Edit the name, representative name/Gmail, and players. Choose a captain from
   saved players. Save newly added players before selecting one as captain.
   Saved player removals require confirmation; removing the captain clears that
   selection. Every edit returns a confirmed lineup to Draft.
5. **Confirm lineup** checks the current source, captain, roster bounds, fields
   and player identities. Confirmation explicitly warns about public names for
   published competitions. Incomplete/invalid rosters cannot be confirmed.
6. Refresh retains records. Registered counts reflect the source registration;
   current counts reflect the managed roster; confirmed counts include only valid
   confirmed lineups. Source registration ID, competition and status are shown.
7. Published competitions expose **Confirmed lineups** links in the public demo
   competition selector. Existing season Lineups views use confirmed demo data
   when available, otherwise their original sample cards/dialogs remain.

All four current game types are team competitions. Default bounds remain five to
six including substitutes. Admin can configure **Minimum players** and **Maximum
players** in the existing game form (integers 1–30). These bounds also control new
public demo submissions. Existing registrations retain their submission-time
bounds; older records without that optional snapshot retain the original 5–6
validation. Oversized older approved rosters can be imported as Draft and trimmed,
but cannot be confirmed until they meet current bounds. No migration or reset.

Unknown or explicitly individual formats are refused by team services, rather
than being coerced into teams. No individual competition model is introduced.
Paid Basketball registration remains in-person only; lineup management supports
valid approved Basketball test records without adding paid-registration intake.

## Identity, confirmation and source consistency

- MLBB identities use normalized in-game ID plus zone; CODM/Valorant use in-game
  ID. A player cannot occur twice within a roster or on another active registration
  or managed team in that competition. Draft rosters reserve populated identities.
- Current managed rosters replace their original registration's player reservations.
  Removing/editing a member therefore releases the old identity. Pending entries
  without managed teams still reserve their submitted players.
- While an approved source correction awaits explicit reimport, both corrected and
  managed identities stay reserved. No correction silently frees or overwrites a
  team's existing members. Normalized active team names also remain unique.
- Basketball uses matching full name/birth date as a **possible duplicate**, per
  the existing registration policy. Management displays the matches. Confirmation
  requires explicit human acknowledgement; this is not proof of identity. Birth
  dates must be real, non-future dates and jersey numbers must be distinct within
  a confirmed team. Public data contains names/jerseys/captain only.
- One team links immutably to one approved registration and its competition.
  Team/representative edits do not edit that registration. Repeated approvals or
  imports cannot silently create another team or reset its roster.
- A changed source is flagged **Needs review**. Explicit **Reimport registration**
  requires confirmation before replacing team edits and resetting to Draft.
  Matching existing player IDs are retained one-to-one, even for matching
  Basketball identities. New identities receive new stable IDs.
- Rejected, missing or mismatched sources leave teams preserved and **Unavailable**;
  they cannot be edited/confirmed or projected publicly. D1d's terminal review
  rules remain intact; no source-edit/reopen workflow is added here.
- Stored confirmations made invalid by a source correction, roster-bound change
  or duplicate identity are withheld publicly and displayed as **Needs review**.
  Reads do not rewrite or delete records to achieve this.
- Saving/reimporting/confirming checks the displayed team and source content for
  staleness, inside the existing store queue. A stale form must reload. Active
  organizer identity and current assignment are checked on each service read/write.
  Reassignment removes an open former-owner workspace and grants the new owner
  access without changing the registration/team relationship.

## Storage and public boundaries

Use the existing `collections.teams`, preserving all 48 seeded fixture-team
records. Managed teams are distinguished by `registrationId` and include:

```text
id, createdAt, updatedAt                 (D1a metadata)
registrationId, tournamentGameId         (immutable source/game relationships)
name, representativeName, email
players: [{id, name, gameId, zone, birthDate, jersey}]
captainId                               (one current player ID, or null in Draft)
lineupStatus: Draft | Confirmed
sourceSnapshot                          (source fields requiring explicit reimport)
reviewedDuplicateKeys                    (Basketball human-review acknowledgement)
```

Embedding the roster allows one queued save for team/player/captain changes.
The unused `teamMembers` collection is preserved; it is not a second source of
truth. No key, schema-version, adapter, seed, reset or dependency change. D1a's
two-method replaceable adapter and D1c's queued fields factories remain unchanged.
D1d's saved-registration validation is shared rather than duplicated. Failed
writes never report success; malformed data is preserved with an actionable error.

`app/teamServices.js` composes the feature service once. Shared TeamManagement and
TeamForm power Admin and organizer views. Existing data subscriptions revalidate
on local service events, storage events, focus and visibility. Components do not
serialize data or call localStorage directly.

The public service whitelists team display identity and player names, captain and
Basketball jerseys. It never returns email, representative details, source IDs,
birth dates or private game/zone IDs. Only valid confirmed teams on published,
actively assigned competitions appear. `/#/lineups/:gameId` supports newly created
games; existing season fixtures remain fallbacks. Existing match/team fixture IDs,
brackets, standings, schedules and scoring are untouched.

## Changed files

| Area | Created | Modified from D1d baseline |
| --- | --- | --- |
| Team service/composition | `src/features/teams/teams.js`, `src/app/teamServices.js` | None |
| Team management | `src/features/teams/{TeamForm,TeamManagement}.jsx` | `src/pages/admin/Teams.jsx`, `src/pages/organizer/GameDetails.jsx`, `src/layouts/AdminLayout.jsx`, `src/styles/admin.css` |
| Roster/registration rules | `src/features/lineups/roster.js` | `src/features/registrations/{policy,registrations}.js`, `src/features/registrations/Registration.jsx`, `src/features/tournaments/{games.js,GameForm.jsx}` |
| Public integration | `src/features/lineups/PublicLineups.jsx`, `src/pages/public/DemoLineups.jsx` | `src/features/lineups/Lineups.jsx`, `src/pages/public/{Season,DemoRegistrations}.jsx`, `src/app/routes.jsx` |
| Tests | `tests/team-management.{test,spec}.js` | `tests/lineups.spec.js` (two deterministic keyboard/dialog regressions) |
| Docs | This file, `docs/superpowers/plans/2026-11-13-d1e-teams.md` | None |

## Verification and review

Scoped Ponytail review traced imports, callers, saved/fixture data, registration
reservations, role scope, stale saves, source corrections and public projections.
Test-first regressions covered oversized approved imports, one-to-one Basketball
ID reuse, collisions with pending teams, invalid sources and unresolved identity
corrections. No new persistence abstraction or dependency was needed.

The first full browser run passed 59/60 but reproduced the pre-existing lineup
keyboard failure. Native dialog close restores focus before dispatching its queued
close event. The old React handler could then steal focus back from the next card
or clear a newer selection. Two deterministic tests reproduced both problems.
Lineups now preserve newer focus/selection and key each team's dialog independently.
The original fixture test plus both regressions passed three consecutive runs
(9/9). Existing assertions, timeouts and retry settings were retained.

Verified November 14, 2026:

| Check | Result |
| --- | --- |
| `npm.cmd test` | 80/80 passed: 63 existing plus 17 new team/roster cases |
| `npm.cmd run test:browser` | 62/62 passed: 55 existing, five team scenarios and two dialog regressions; retries disabled |
| Focused team browser suite | 5/5 passed |
| Dialog regression repetitions | 9/9 passed, with original fixture test and both new cases repeated three times |
| `npm.cmd run build` | Passed; 113 modules, existing static Vite/Cloudflare configuration |
| Final production preview | Admin import/edit/captain/confirm -> refresh -> public season lineup -> assigned organizer passed |
| Preview runtime/assets | No page errors or local HTTP failures observed |
| Presentation | Automated 320/768/1440px containment; 360px editor/public-dialog screenshots inspected |
| Preservation | All baseline files outside 14 intended application/test edits remain byte-identical; D1d work and unrelated user docs preserved |
| Git/Agent | HEAD unchanged, index empty, no Agent state writes, commits, pushes or deployments |

Source was held unchanged for the final complete browser run. Preview processes
were stopped. Local checklists and test passes do not complete AI Agent tasks or
phases or authorize Git operations. The inventory above contains 11 new files and
14 modifications relative to the D1d working-tree baseline.

## Remaining limits

Browser-local temporary data and frontend permissions are non-production. Use
invented contact/player details. There is no cross-device synchronization;
separate tabs/store instances retain the existing last-writer-wins limitation for
overlapping writes. JSON content comparisons detect stale same-store forms; they
are not signed audit evidence or production concurrency control. No team deletion,
bulk roster import, individual-entry workflow or paid-registration intake is added.
Scheduling, brackets, results, scoring and real backend integration remain later,
separately authorized work.
