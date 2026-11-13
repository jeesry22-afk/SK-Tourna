# D1c Game Assignment Implementation Plan

Direct application work authorized by the user; no agent-managed state changes.
Apply Superpowers planning/TDD/fresh verification inline and Ponytail simplicity
review. No Git mutations, backend, database, new routing dependency or migrations.

## Design

Reuse D1a `tournamentGames`, `seasons`, `gameTypes` and D1b `users`. Preserve seed
IDs/names/associations, public fixture reads and unrelated saved records. Add game
management below the existing category table in `/admin/tournaments` and a guarded
`/organizer/games/:gameId` read-only detail route. No registrations or match work.

The existing store's `create`/`update` will also accept a synchronous fields factory
receiving a defensive copy of the current document under the existing write queue.
This keeps cross-collection validation in services and the adapter unchanged.
It is same-instance coordination, not a cross-tab/database transaction guarantee.

`createTournamentGames(store)` exposes `catalog`, `list`, `create`, `update`,
`forOrganizer`, `getAssigned` and `subscribe`. Input fields: name, seasonId,
gameTypeId, status, format, date, venue, visibility and primaryOrganizerId.
Stored game identity/season/type stay fixed on edit; moving a competition is
outside scope. Draft owners may be null; published owners must exist and be active.
Reassignment/removal of an existing owner requires explicit confirmation tied to
the current owner. Passwords are never included in game projections.

Deactivation of an organizer owning published games is blocked in the domain
write. Draft relationships remain intact on deactivation and are labeled inactive;
editing other draft details may retain that existing link, but a new inactive
assignment or publishing with it is refused. Reassign/unassign drafts explicitly.

## Steps and verification

- [x] Write failing tests for queued fields factories and defensive snapshots;
      implement the small D1a overload without changing its adapter or seed.
- [x] Write failing game/assignment tests: legacy compatibility, create/edit,
      active/invalid owners, publication, confirmed/stale reassignment, multiple
      assignments, organizer scope, deactivation, races and failed persistence.
- [x] Implement game service, shared organizer-record validation and the protected
      deactivation write. Compose the game service from the existing demoStore.
- [x] Add Admin form/list/filters using existing components/styles. Keep the public
      category panel; scope its existing regression assertions to that table.
- [x] Replace the organizer placeholder with assigned records and an ownership-
      checked detail view. Recheck on service writes and existing session refreshes.
- [x] Run all unit tests, full browser suite and production build. Review safety,
      simplicity, saved-data preservation and responsive presentation. Document
      exact results and remaining browser-local limitations; stop after D1c.
