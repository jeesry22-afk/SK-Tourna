# D1c: game and primary-organizer assignments

This is direct user-authorized application development. It does not modify AI
Development Agent memory, tasks, phases, checkpoints, approvals or repair state.
All data and permissions described here are temporary browser-local demo behavior,
not production authentication, authorization or shared multi-user storage.

## Use the feature

1. Sign into the existing Admin demo and create active accounts in **Organizers**.
2. Open `/#/admin/tournaments`. The original public-category table is retained;
   **Tournament competitions** below it reads the existing saved competition data.
3. Choose **New game**, select an existing season/game type, and enter a title and
   relevant details. A draft can be saved as **Unassigned**.
4. Choose one active **Primary organizer**. Set **Visibility** to **Published**
   only when the assignment is valid. Save errors leave stored records unchanged.
5. Use **Edit game** to change details or assignment. Changing/removing an existing
   primary organizer prompts for confirmation; cancellation keeps the form open
   and preserves the stored relationship. A stale confirmation is refused.
6. Filter competitions by organizer, season and assigned/unassigned status.
7. Sign into `/#/organizer-login` with one of the created test accounts. The
   dashboard lists only that account's assigned games, including assigned drafts.
   Open a game to view `/#/organizer/games/:gameId`; access is rechecked by the
   service. Another organizer's game produces a generic unavailable state.

The organizer detail view displays game name, season, game type, competition
status, visibility, format, dates, venue and primary organizer. It is read-only;
there are no registration, roster, schedule/result or other D1d management actions.

## Existing model and compatibility

There is no new game model or storage key. `collections.tournamentGames` already
contains twelve competitions from D1a, separate from `matches`. Existing game IDs,
titles, season IDs, game-type IDs and legacy fields remain intact. Reads never
rewrite saved records. Creates use D1a UUIDs/timestamps; updates preserve identity
and merge only validated fields. The seed, version, adapter and public assets are
unchanged; no migrations, reseeding or wholesale fixture replacement were added.

Supported fields are `name`, `seasonId`, `gameTypeId`, `status`, `format`, `date`,
`venue`, `visibility` and `primaryOrganizerId`. A saved competition keeps its season
and game type; moving a game between associations is outside this task. Dates are
display text so the existing sample ranges remain compatible, not a new scheduling
engine. Competition status and draft/published visibility are distinct fields.

Public website routes still read their original fixtures. A local **Published**
flag governs this management demo and its assignment invariant; this task does not
cut public pages over to the demo store or claim new public content was published.

## Domain rules

### November 15: stale competition editor protection (R1)

Management projections include a read-only `revision` derived from the complete
saved competition, following the existing schedule snapshot pattern. It is not
persisted and is not a timestamp-only check. Editor saves call
`games.update(id, fields, { expected: openedCompetition })`; the service compares
the captured revision inside the store's mutation queue and rejects stale or
malformed explicitly supplied snapshots with `GAME_CHANGED` before writing.
The editor also supplies the same snapshot when retrying confirmed reassignment.

A conflict keeps entered values and offers **Reload saved competition**, with
an explicit warning that reload replaces unsaved edits. A failed reload retains
those values and remains retryable; a successful reload resets the editor to the
current saved record so changes can be reviewed and reapplied.

Existing intentional partial-update service calls that omit `expected` keep their
patch semantics. Callers editing a previously read snapshot must supply it; this
optional contract is not a server authorization or concurrency boundary. Separate
store instances can still race around whole-document writes. No schema migration,
cross-tab locking or production persistence was introduced. See
[R1 implementation record](audits/2026-11-15/r1-stale-save-protection.md).

`features/tournaments/games.js` owns all game/assignment validation:

- Primary organizer is one ID or `null`, never a list. An active organizer can
  own multiple competitions. Missing/non-organizer IDs and new inactive-owner
  assignments are rejected.
- Drafts may be unassigned. Publishing requires exactly one existing active
  organizer; a published game cannot be unassigned.
- Reassignment/removal of a non-null owner requires literal confirmation and the
  expected current owner ID. Changed ownership between prompt and save is refused.
- Existing draft links to deactivated organizers remain intact and visibly marked
  inactive. Other draft details can be edited without silently discarding that
  relationship. Publishing requires reactivation or explicit reassignment.
- Organizer deactivation in `features/organizers/accounts.js` refuses while any
  published game still belongs to that organizer. Reassign those games or change
  them to drafts first. It never unassigns games as a side effect. A refused action
  retains the active account table and shows the reason and a competition link.
- `forOrganizer(id)` and `getAssigned(id, gameId)` recheck active identity and
  ownership against current data. Unknown and other-organizer details return a
  generic denial without exposing another game's title/details. UI navigation
  also requires a valid organizer session; an Admin marker is not a substitute.

The game service reuses D1b's exported `organizerRecords` validation. Catalog and
game projections contain display identity/status only, never organizer passwords.
No account credentials or real-auth behavior was changed by this slice.

## Small storage extension

The adapter is still just async `load()` / `save(document)`. D1a's store now allows
`create(collection, fieldsFactory)` and `update(collection, id, fieldsFactory)` in
addition to the existing plain-object calls. A factory receives a defensive copy
of the current document while the existing store mutation queue is held, and must
synchronously return ordinary fields or throw a domain error:

```js
await store.update("users", organizerId, data => {
  // The actual account service performs identity and published-game checks here.
  if (data.collections.tournamentGames.some(game =>
    game.primaryOrganizerId === organizerId && game.visibility === "published")) {
    throw new Error("Reassign published games before deactivation.");
  }
  return { active: false };
});
```

Metadata validation and persistence remain in D1a. Factories cannot mutate other
records through the snapshot, replace IDs/timestamps or return asynchronous data.
Unsupported promise results are rejected without an unhandled rejection or save.
Rules are evaluated against the document actually used by the queued write,
avoiding stale read/check/write gaps between publication and deactivation.

This is not a database transaction API. Separate store instances/tabs retain
whole-document last-writer-wins behavior and can lose overlapping edits. Raw
localStorage/D1a access in developer tools can bypass domain services. Production
concurrency, server authorization and durable shared storage remain future work.

## View updates and scope

`app/gameServices.js` composes the service from the same `demoStore` used by D1b.
Admin filters/forms call its methods; components do not read or serialize browser
storage. Service subscribers are notified only after a successful save.

`useAssignedGames` independently rechecks on game-service updates, storage events,
focus and visibility changes. It does not depend on a session check remounting the
view: React may batch a valid unchanged session refresh into one render. Revision
checks withhold obsolete asynchronous results. A reassigned game becomes
unavailable in its former owner's open detail view; the new owner sees it in the
dashboard. Browser refresh also reloads the same stored assignments.

These are frontend demo restrictions. Browser users can inspect and alter both
data and sessions; they are not a production security boundary or a cross-device
collaboration mechanism. No real personal data or credentials should be entered.

## Files changed for D1c

| Responsibility | Files |
| --- | --- |
| Conditional queued writes | `src/services/demoStore.js` |
| Game domain/composition | `src/features/tournaments/games.js`, `src/app/gameServices.js` |
| Admin game UI | `src/features/tournaments/{GameForm,GameManagement}.jsx`, `src/pages/admin/Tournaments.jsx`, `src/styles/admin.css` |
| Deactivation/identity reuse | `src/features/organizers/accounts.js`, `src/pages/admin/Organizers.jsx` |
| Assignment data and views | `src/features/organizers/useAssignedGames.js`, `src/pages/organizer/{Dashboard,GameDetails}.jsx` |
| Route/notice integration | `src/features/organizers/navigation.js`, `src/app/organizerRoutes.jsx`, `src/layouts/AdminLayout.jsx` |
| Tests | `tests/demo-store-guards.test.js`, `tests/game-assignments.test.js`, `tests/game-assignments.spec.js`, scoped updates to `tests/admin.spec.js` |
| Documentation | This file, the D1c implementation plan and small D1a/D1b cross-reference additions |

The existing category-table regression now selects that table explicitly because
there is also a competition table. Its count/filter assertions were retained, and
the new management panel has separate functional tests. No assertions were removed
or timeouts increased to obtain passing results.

## Verified November 13, 2026

| Check | Result |
| --- | --- |
| Baseline `npm.cmd test` | 36/36 passed before D1c edits |
| Final `npm.cmd test` | 52/52 passed; 16 new storage/game/route cases |
| `npm.cmd run test:browser` | 49/49 passed; 44 existing and five new assignment flows |
| `npm.cmd run build` | Passed, 99 modules transformed; existing static Vite configuration |
| Production preview | Account creation, assignment/publication, organizer list/reload, own detail and unassigned denial passed |
| Runtime/assets in preview | No page errors or local HTTP failures observed |
| Presentation | Browser layout assertions at 320/768/1440px; 360px form/dashboard and 1440px detail screenshots inspected |
| Preservation | No unexpected baseline file changes; original seed, public modules/assets, package/configuration, unrelated edits, HEAD and index preserved |

Test-first regressions covered queued cross-collection checks, failed writes,
metadata/snapshot protection, inactive/nonexistent organizers, multiple ownership,
publish/unassign rules, stale confirmation, organizer-scoped reads and rejected
async factory results. Browser failures exposed an obsolete open-game view after
cross-tab reassignment and a hidden account table after refused deactivation.
The former now independently revalidates assignment data; the latter distinguishes
operation errors from loading errors. Both regressions pass. Initial detail-link
locators were corrected to account for their visible game-type subtitles; no
assertions or deadlines were relaxed.

Ponytail review retained the existing store/model, two-method persistence adapter,
route pattern and UI components. The only storage extension is the synchronous
in-queue fields factory needed for current-data domain checks. No production
migration, locking framework, dependency or second persistence layer was added.

The local preview was stopped. No staging, commit, push, deployment, backend
resource creation, AI Agent command or managed-state mutation occurred. D1c
application behavior is implemented and tested; agent phase/task approval and
D1d implementation were not performed.
