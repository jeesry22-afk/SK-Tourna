# D1d: temporary registration workflow

Direct Codex application work authorized by the user. This does not update or
complete any AI Agent task, phase, checkpoint or approval. No backend, database,
email, real authentication, deployment or cross-device synchronization is added.

## Try the workflow

1. Sign into the Admin demo, create an active organizer, and edit or create a
   competition in `/#/admin/tournaments`. Assign that organizer, publish the game,
   and set its competition status to **Registration open**.
2. Set **Team capacity** and optional **Registration opens/closes** fields. Dates
   are entered in the browser's local time and saved as UTC ISO timestamps. The
   opening boundary is inclusive; the closing boundary is exclusive. Blank dates
   impose no time limit. Existing date-range display text is not parsed as a
   registration window. Capacity defaults to eight for older saved games.
3. Open **Demo registrations** from the public Tournament page, or visit
   `/#/registrations`. Select an eligible published competition. New games use
   `/#/registrations/:gameId`; the existing `/#/tournaments/:category/:year/register`
   form also becomes functional for its published saved counterpart.
4. Enter invented team, Gmail and player details, choose a demo logo, and submit.
   The confirmation means **saved in this browser only**, with Pending status.
   No email or server submission occurs. A pending entry holds one local slot.
5. Sign into the assigned organizer demo and open that game's details. Inspect
   its registration queue, filter statuses, and approve or reject with explicit
   confirmation. Rejection can include a reason. Refresh retains the decision.
6. Admin's `/#/admin/registrations` has the same review component across all
   competitions, with competition, current organizer and status filters.

All current competition types register teams; no separate individual-participant
model exists. Existing paid Basketball registration remains in-person only.
Games without a published demo counterpart retain their original static public
pages and clearly labeled non-saving registration previews. Seeded games start
as drafts: visiting a public page does not publish them or create organizer
accounts. Unpublished games are absent from the functional public selector.

## Rules and saved shape

Records use D1a's existing `collections.registrations` and no new storage key:

```text
id, createdAt, updatedAt                 (D1a-owned stable metadata)
tournamentGameId                        (existing competition identity)
teamName, email                         (team and representative contact)
players[]                               (existing form's roster fields)
logo: {name, type, size}                 (file metadata only)
status: Pending | Approved | Rejected
submittedAt, reviewedAt                 (ISO timestamp; reviewedAt initially null)
reviewedBy                              (demo role/id; initially null)
rejectionReason                         (optional, maximum 500 characters)
```

- Only published, valid, assigned-to-active-organizer, open free competitions
  accept online submissions. Windows and remaining capacity are rechecked when
  saving, including if the form was opened before conditions changed.
- Pending and Approved hold slots. Rejected holds none; it also releases duplicate
  identifiers for a corrected submission. Existing sample fixture teams do not
  represent saved applications and are not included in these counts.
- Team identities compare trimmed, case-insensitive names with normalized spacing.
  An esports player ID (plus zone for MLBB) cannot occur on another Pending or
  Approved registration in the same competition. Other competitions are separate.
- Reuse the existing Gmail, five-to-six player roster, in-game ID/zone, and logo
  validation. Saved logos contain no image bytes or usable object URLs. The image
  preview lasts only on the form; review shows file metadata. No upload service.
- Review is **Pending -> Approved** or **Pending -> Rejected**. Terminal decisions
  cannot be overwritten or reopened in this slice. The queue sorts oldest first;
  it does not enforce first-in-first-out review as an additional lock.
- Totals respect competition/organizer filters and include all three statuses;
  the status filter selects visible rows. Rejected rows remain inspectable.
- Assignment is read from the game, not copied onto a submission. Reassignment
  immediately changes which organizer can read/review existing registrations.
  Active account and ownership checks run on every scoped read and queued review.
- No submission or approval creates a team, public roster, bracket or match.
  No private contact/player data is projected onto the public selector or pages.

## Implementation and preservation

`app/registrationServices.js` composes `createRegistrations(demoStore)` once.
The domain service owns validation, duplicate/capacity/window checks, scope and
transitions. `policy.js` supplies status/capacity/window rules shared with the
existing competition service. Submission/review use D1c's synchronous queued
fields factories so checks observe earlier writes on the shared store instance.

The adapter, schema version, key, seed and reset contract are unchanged. Reads
never rewrite existing saved data. Existing registrations are not invented or
reseeded. Optional capacity/windows are added through normal game edits. Malformed
or unavailable storage produces an error and a retry, never false success, a
reset, or a silent fallback to a non-saving form. UI subscriptions recheck changes
on service events, storage events, focus and visibility without resetting an
unfinished form merely because a successful availability read returns.

`RegistrationManagement.jsx` is shared by Admin and assigned-game details. The
existing public `Registration.jsx` stays the form/rules presentation, with an
optional submission callback. Components neither serialize records nor directly
access localStorage. Public fixture imports, media, match logic, dependencies and
Cloudflare configuration are preserved. New selectors use existing design styles.

## Review and verification

Scoped Ponytail review covered domain boundaries, all new callers, existing
fixtures, assignment/session guards, failed writes, privacy, and small-screen
containment. Kept one store and the existing game model, form and table patterns;
no migration engine, general persistence framework or dependency was added.

Unit and browser tests cover successful/invalid submissions, duplicate identities,
same-instance competing writes, capacity, window boundaries, stable IDs, refresh,
review transitions, rejection reasons, active ownership/reassignment, Admin
filters, storage failures, corrupt-data preservation, new game selection, fixture
fallback and 320/768/1440px review layout. Full-suite evidence is reported with the
completed implementation rather than inferred from these acceptance cases.

Verified November 13, 2026:

| Check | Result |
| --- | --- |
| `npm.cmd test` | 63/63 passed: 52 existing plus 11 new domain cases |
| `npm.cmd run test:browser` | 55/55 passed: 49 existing plus six new registration scenarios; retries disabled |
| Focused registration browser run | 6/6 passed before the full suite |
| `npm.cmd run build` | Passed, 106 modules; existing static Vite/Cloudflare setup |
| Production preview | Public submit -> refresh -> Admin approve -> assigned organizer persisted view passed |
| Preview runtime/assets | No page errors or local HTTP failures observed |
| Layout | 320/768/1440px automated containment; 360px Organizer and 1440px Admin screenshots inspected |
| Preservation | All baseline files outside the 13 intended application/test edits remain byte-identical, including seven unrelated user documentation changes |
| Git/Agent | HEAD unchanged, index empty; no Agent state writes, commit, push or deployment |

The existing Admin empty-queue assertion now checks the functional table/empty
state instead of the removed placeholder heading. All other assertions remain.
No existing test was removed and no timeout/retry setting was relaxed. Source
was held unchanged for the final complete browser run.

## Changed files

| Area | Created | Modified |
| --- | --- | --- |
| Domain/composition | `src/app/registrationServices.js`, `src/features/registrations/{registrations,policy}.js` | `src/features/tournaments/games.js` |
| Public integration | `src/features/registrations/PublicRegistration.jsx`, `src/pages/public/DemoRegistrations.jsx` | `src/features/registrations/Registration.jsx`, `src/pages/public/{Registration,Season,Tournaments}.jsx`, `src/app/routes.jsx` |
| Review UI/data | `src/features/registrations/RegistrationManagement.jsx`, `src/features/registrations/useRegistrationData.js` | `src/pages/admin/Registrations.jsx`, `src/pages/organizer/GameDetails.jsx`, `src/layouts/AdminLayout.jsx` |
| Competition configuration/styles | None | `src/features/tournaments/GameForm.jsx`, `src/styles/{admin,global}.css` |
| Tests | `tests/registration-management.{test,spec}.js` | `tests/admin.spec.js` |
| Documentation | This file, `docs/superpowers/plans/2026-11-13-d1d-registrations.md` | None |

## Limits and next scope

This is a same-browser/origin temporary workflow demo. Browser users can inspect
or alter accounts, sessions and data; role checks are not production security.
Never enter real contact information or credentials. Separate tabs/store instances
retain D1a's last-writer-wins limitation for overlapping writes; this is not shared
multi-user storage or a database transaction mechanism. Clearing browser data
removes submissions. Receipt/status data is not a private applicant portal.

Next proposed task, subject to separate authorization: manage approved teams and
lineups from approved registrations without duplicate team creation. Scheduling,
brackets, results/scoring and backend work remain separate future tasks.
