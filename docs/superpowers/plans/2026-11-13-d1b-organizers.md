# D1b Organizer Accounts Implementation Plan

Direct application scope authorized by the user. Execute inline using Superpowers
planning, TDD and fresh verification; Ponytail reviews simplicity. This document
does not change any AI Agent task, phase, memory, checkpoint or approval.

## Design and boundaries

Use the existing D1a `users` collection, adapter and composition point. Introduce
an organizer domain service (validation, normalized unique usernames, CRUD/status,
credential checking, public account projections), a separate sessionStorage helper,
and thin React forms/route guards. Admin auth stays unchanged. Public and existing
read-only management views retain fixture reads. No backend, database, dependency,
game assignment, registration or match work. No automatic Git operations.

`accounts`: `list()`, `get(id)`, `create({displayName, username, password})`,
`update(id, {displayName, username, password?})`,
`setActive(id, active, {confirmed?})`, `authenticate(username, password)`,
`subscribe(listener)`. Results omit passwords. Stored credentials are explicitly
temporary/plaintext demo values, never real passwords. Username comparisons are
case-insensitive; `admin` is reserved. Deactivation needs literal confirmation.

`session`: `login(username,password)`, `resume()`, `logout()`. Store only organizer
role/id under a distinct sessionStorage key. Resume rereads the current account;
missing, malformed or inactive identities grant no UI access. Focus, visibility,
storage events and same-tab account mutations trigger revalidation. These are
demo UX checks, not secure authorization or cross-device synchronization.

## Testable steps

- [x] Add failing account/session tests using the real D1a store and disposable
      memory adapters. Verify identity, persistence, duplicate races, edits,
      activation/deactivation, failed writes, credentials and role separation.
- [x] Implement `features/organizers/accounts.js`, `session.js`, `navigation.js`
      and `app/organizerServices.js`; preserve the D1a seed and existing saved data.
- [x] Add `/admin/organizers` with search/status filtering, inline create/edit
      form, pending/error/success states and confirmed deactivation. Add navigation
      and correct the demo notice for this writable local-data page only.
- [x] Add `/organizer-login` and guarded `/organizer`, a responsive independent
      organizer layout, identity/status, logout and assigned-games empty state.
      Reuse existing presentation primitives/styles. No game actions or routes.
- [x] Add browser tests for account CRUD/status/persistence, credentials, refresh,
      disabled-session revocation, logout, role boundaries, unavailable storage,
      mobile layouts and unchanged existing views. No test-only application routes.
- [x] Run unit tests, full browser suite and production build; review selected
      changes and preservation hashes. Document results/limits and stop at D1b.
