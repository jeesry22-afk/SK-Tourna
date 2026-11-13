# D1f: temporary match scheduling

Direct user-authorized Codex application development. No AI Agent state, approval,
task, phase or checkpoint changes. D1d/D1e and unrelated working files are preserved.
No backend, database, production authentication, deployment, score calculation or
automatic bracket generation is introduced. Git staging/commits require separate
explicit approval; earlier staging proposals must be re-reviewed after these changes.

## Schedule a match

1. Use D1d/D1e to approve registrations, create their managed teams, choose captains
   and confirm valid lineups. Seeded sample teams are not eligible demo participants.
2. Admin opens **Matches**, `/#/admin/matches`. An organizer opens an assigned game
   at `/#/organizer/games/:gameId` and uses its **Match scheduling** panel.
3. Choose **New match**, a competition and two distinct confirmed teams from it.
   Enter start and end, venue/online-lobby description, and a supported series:
   **Best of 3/5** for the existing esports, **Single game** for Basketball.
4. Dates and times always use **PHT / Asia/Manila / UTC+08:00**, even when the
   browser is set to another timezone. The end is required to enforce overlaps;
   the application does not guess how long a match will last.
5. Save, refresh, and inspect the persisted schedule. Use **Edit schedule** to edit
   venue/series or reschedule start/end while retaining its ID and creation time.
6. **Cancel match** requires explicit confirmation. Cancellation keeps the record,
   releases its time reservations, and is terminal in this milestone. Create a new
   schedule rather than reopening a cancelled one. No delete operation is added.
7. Filter by competition, Philippine start date, status, or **Upcoming only**.
   Upcoming means non-cancelled start times at/after the current clock, including
   future schedules whose participant eligibility needs review.

Existing Admin/Organizer session guards still apply. Admin can manage all games;
active organizers can read/write only currently assigned competitions. Reassignment
changes access immediately through data revalidation and again on each service
operation. Frontend guards and caller role flags remain demo restrictions, not
production authorization.

## Data and transitions

New scheduling records use the existing `collections.matches`:

```text
id, createdAt, updatedAt                  (D1a-owned metadata)
tournamentGameId                         (existing game; season derived from game)
homeTeamId, awayTeamId                    (existing managed team IDs)
startsAt, endsAt                         (canonical UTC ISO timestamps)
timeZone: Asia/Manila
venue, series
scheduleStatus: Scheduled | Cancelled
cancelledAt                              (UTC ISO timestamp or initially null)
```

`scheduleStatus` distinguishes these records from the sixty original scored
fixture matches. No fixture ID, participant, score, date or bracket field is
rewritten. The store key, schema version, seed, adapter and reset contract are
unchanged. There is no migration or second persistence system.

- New schedules and changed participants/times must start in the future. End must
  be strictly after start. Past schedules can have venue/series corrected or be
  cancelled; no automatic live/completed/result state is inferred from the clock.
- Rescheduling keeps status Scheduled. Scheduled -> Cancelled is the only status
  transition; caller-supplied scores, statuses, metadata or a different competition
  are rejected. Existing competition/game-type/season associations stay fixed.
- Two teams must be distinct, belong to the same competition, and have currently
  valid Confirmed lineups. This reuses D1e's pure team projection and scope rules,
  including approved-registration integrity and active-organizer checks.
- Supported formats are the existing team competitions. Unknown or explicitly
  individual competitions are refused clearly, not converted into team matches.
- Intervals are half-open `[start, end)`. Adjacent matches are allowed; an overlap
  involving either selected team is refused, including simultaneous queued saves
  through the shared store. Venue sharing and overlapping players on different
  team IDs are not an additional scheduling model in this milestone.
- A roster edit, source correction or eligibility loss does not mutate/delete a
  schedule. Management flags Scheduled records as **Needs review**, keeps their
  time reserved and allows explicit participant/time correction or cancellation.
  Reconfirming a valid lineup can restore eligibility without rewriting the match.
- A displayed schedule content revision is required for edits/cancellation.
  Changes since opening the form produce a reload error instead of overwriting
  newer data. All scope, eligibility, interval and conflict checks use current
  data inside D1c's existing synchronous queued fields factory.
- Invalid saved schedule data fails closed and remains intact. Failed persistence
  never emits a successful change notification or false success message.

## Timezone contract

Domain calls accept canonical UTC strings, for example
`2026-11-20T16:30:00.000Z`. The corresponding form value is
`2026-11-21T00:30` in Philippine time. Inputs reject nonexistent calendar dates;
conversion never uses the browser's local timezone or DST offset. Displays use
`Intl.DateTimeFormat` with `timeZone: "Asia/Manila"` and an explicit UTC+08:00 label.
Date filtering uses the Philippine **start** day, including UTC-day boundaries.
Minute-resolution forms preserve an original timestamp's finer precision when
that field is not edited. This slice has one explicit event timezone, not a
multi-timezone configuration framework.

## Public integration

Published, actively assigned competitions expose `/#/schedule/:gameId` through the
public demo competition selector. Existing season pages show the demo schedule
below open registration or in their Matches & results tab. When no suitable
published demo schedule exists, existing scored fixture views remain fallbacks.

Public cards contain opposing team display names, start/end in PHT, venue, format
and Scheduled/Cancelled status. They contain no contacts, rosters, birth dates,
source registration IDs, private in-game IDs or scores. Ineligible participant
schedules are withheld. If managed schedules exist but all need review, the public
page explains this rather than substituting fixture scores as the managed schedule.
Cancellation remains visible when participant lineups are still eligible.

Bracket, standings, scoring and fixture-generation components are untouched and
continue to use their original illustrative data. Creating a schedule does not
create or advance a bracket, team, registration, result or score.

## Changed files

| Area | Created | Modified relative to D1e baseline |
| --- | --- | --- |
| Domain/composition | `src/features/matches/{scheduling,time}.js`, `src/app/matchServices.js` | `src/features/teams/teams.js` (export existing pure scope/projection) |
| Shared scheduling UI | `src/features/matches/{MatchForm,MatchManagement}.jsx`, `src/pages/admin/Matches.jsx` | `src/app/adminRoutes.jsx`, `src/features/admin/navigation.js`, `src/layouts/AdminLayout.jsx`, `src/pages/organizer/GameDetails.jsx`, `src/styles/admin.css` |
| Public schedule | `src/features/matches/PublicSchedule.jsx`, `src/pages/public/DemoSchedule.jsx` | `src/app/routes.jsx`, `src/pages/public/{Season,DemoRegistrations}.jsx`, `src/styles/global.css` |
| Tests | `tests/match-scheduling.{test,spec}.js` | `tests/admin.spec.js` (include new protected route) |
| Documentation | This file, `docs/superpowers/plans/2026-11-14-d1f-scheduling.md` | None |

## Verification and limitations

Scoped Ponytail review traced the current team/registration eligibility, queued
writes, all new callers, public projection, timezone conversion and existing fixture
consumers. Reused the original store, table/form styles and revalidation hook;
added no dependency or persistence abstraction. Exact final verification results
are below.

Verified November 14, 2026:

| Check | Result |
| --- | --- |
| `npm.cmd test` | 94/94 passed: 80 existing and 14 new scheduling cases |
| `npm.cmd run test:browser` | 67/67 passed: 62 existing and five new scheduling scenarios; retries disabled |
| Focused browser run | 18/18 passed across scheduling, Admin and registration suites before final run |
| `npm.cmd run build` | Passed, 121 modules; static Vite/Cloudflare configuration unchanged |
| Compiled production preview | Admin scheduling -> reload -> assigned organizer edit -> public display -> cancellation -> public cancellation passed |
| Timezone preview | New York browser input 10:00 PHT saved as 02:00 UTC and displayed consistently |
| Runtime/assets | No page errors, local HTTP failures or backend writes observed in production preview |
| Layout | Automated 320/768/1440px management containment; 360px form and 320px public screenshots inspected |
| Preservation | All baseline files outside 11 intended modifications remain byte-identical; fixture matches/bracket sources, D1d/D1e work outside integration points, configuration and unrelated docs preserved |
| Git/Agent | HEAD unchanged, index empty, no Agent state writes, staging, commits, pushes or deployments |

The file inventory contains 12 additions and 11 modifications relative to the
pre-D1f working tree. No existing test was removed or assertion relaxed. The Admin
guard/navigation loop now includes the new protected Matches route. Application
source remained unchanged during the final full browser run. Preview was stopped.

This is a same-browser/origin temporary demo; use invented data and lobby details.
There is no secure authorization or cross-device synchronization. Separate tabs
retain D1a's last-writer-wins limitation for concurrent whole-document writes.
Operator-selected end times enforce declared intervals, not real match duration.
Existing free-form season/game date-range text is not parsed as an enforced event
window. Upcoming filters are recomputed on reads/revalidation, not a live timer.
No venue booking, individual-entry scheduling, recurrence, notifications, automatic
live/completion tracking, scores or bracket generation is implemented.
