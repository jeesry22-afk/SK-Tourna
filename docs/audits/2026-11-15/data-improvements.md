---
date: 2026-11-15
owner: Backend/data implementation agent
status: Implemented locally; browser and full-suite verification owned by coordinator
scope: R5, R11 domain modules, R13 browser consistency and production boundary
---

# Data consistency and bracket maintainability improvements

**Coordinator integration update:** Real-tab testing found Web Locks alone could
still produce false success from a stale renderer localStorage cache. The final
adapter adds a committed IndexedDB snapshot with a mirror revision token; it
retains legacy data and rolls back mirror changes on commit failure. Missing
snapshot capability also fails closed. Exact scope, new regression evidence and
production limits supersede the initial worker-only result below; see
[[coordinated-improvements]] and [[test-results]].

Related: [[backend-audit]] · [[architecture-audit]] · [[improvement-roadmap]] · [[implementation-changelog]] · [[test-results]]

The user approved the remaining roadmap as one coordinated effort. These changes
preserve the browser-local demo. They do not add a backend, real identity provider,
database, deployment, production records or cross-device synchronization.

## R5 — Organizer uniqueness at the write boundary

**Root cause:** Account factories checked uniqueness in a separate read before a
store mutation. Two account-service instances could both pass the check and then
persist ambiguous usernames, making subsequent account reads fail.

**Change:** Account create/update now validate the latest account collection and
check uniqueness inside the store's synchronous fields factory. Update also checks
record existence there. Existing input allowlists, password-free projections,
service ordering, errors and notifications remain. A rejected mutation emits no
successful notification and does not replace saved bytes.

**Files:** `src/features/organizers/accounts.js`,
`tests/organizer-accounts.test.js`.

## R13 — Cooperative same-origin browser write lock

**Root cause:** A per-store queue protected only one JavaScript instance. Independent
tabs could read the same whole-document state and overwrite one another's changes.

**Decision:** Browser adapters expose an optional `withLock(operation)` capability.
The localStorage adapter uses an exclusive Web Lock named `sk-tourna:demo:v1`.
Every store mutation holds that lock across load, current-state rule evaluation
and persistence. Seeding also rechecks absence while holding the lock, preventing
an initializer from replacing another tab's newly saved data. The per-store queue
remains to preserve local operation ordering and recovery from rejected operations.
No nested lock acquisition occurs.

Existing valid documents remain readable if Web Locks are unavailable. Mutations
and first-time seeding fail closed with `LOCK_UNAVAILABLE` and guidance to use a
supporting browser over HTTPS or localhost. Plain HTTP LAN previews may therefore
be read-only when saved data exists, or unable to initialize demo management.
There is no unlocked success fallback. Malformed documents and quota/write failures
still preserve prior bytes. A failed lock callback releases the lock and allows
later retries.

The pure injected memory adapter interface remains compatible: `withLock` is
optional for adapters whose concurrency policy is owned by their caller. Supplying
only `load/save` is not a claim of independent-writer safety. Browser unit fixtures
inject a test lock manager rather than weakening the browser fallback.

**Contract source:** The [W3C Web Locks specification](https://www.w3.org/TR/web-locks/)
defines same-resource exclusive coordination and release after an asynchronous
callback settles. This implementation uses the default exclusive mode and holds
the callback until persistence settles; it does not use `steal` or `ifAvailable`.

**Files:** `src/services/demoStore.js`, `localStorageAdapter.js`,
`tests/demo-store.test.js`, `tests/demo-store-concurrency.test.js`,
`tests/cross-tab-writes.spec.js`.

### Boundary that remains

Web Locks coordinate only participating writers sharing the origin/storage bucket
in one browser profile. They do not coordinate other devices, servers, profiles or
tools that directly mutate localStorage without taking the lock. Client-side
actors and demo passwords are still inspectable and bypassable. The whole document
is still local, not a securely authorized shared database. Existing R1 revisions
remain necessary: locking prevents overlapping lost writes but does not make an
old editor snapshot current.

## R11 — Readable bracket domain modules

The two compressed domain modules were expanded into readable statements, blocks
and object layouts using the already-installed Rolldown parser/code generator with
compression and identifier mangling disabled. Normalized parsed syntax was compared
before writing, ignoring only source positions, literal raw spelling and redundant
parenthesis nodes. Both matched; both existing explanatory comments were retained.
No seeding, score, publication, review, identity or lifecycle rule changed. No new
formatter dependency was installed.

**Files:** `src/features/brackets/brackets.js`, `engine.js`.

## Verification evidence

- Initial new R5/concurrency regressions: **14 passed, 4 failed** as expected before
  the fixes. Failures reproduced duplicate account creation, lost unrelated writes,
  duplicate seeding and missing fail-closed lock behavior.
- Focused storage/account/guard tests after implementation: **33 passed**, zero
  failed/skipped. Includes actual last-slot registration contention through two
  independently constructed stores, duplicate account factories/renames, failed
  write recovery, safe seeding, unsupported locks and denied-lock retry without
  masking errors thrown after lock acquisition.
- Existing bracket domain tests after formatting: **16 passed**, zero failed/skipped.
- New real-browser concurrency file has three cases; coordinator owns scheduling
  and recording its actual execution. No browser pass is claimed here prematurely.
- Focused changed-file whitespace checks had no findings; Git warned that the two
  formatted files' LF will normalize to the checkout's CRLF policy when touched.
- Full suite/build results belong in [[test-results]]. No tests were disabled and
  no assertion/quality threshold was lowered.

## Production persistence and security decision boundary

The accepted action for the current roadmap is cooperative browser consistency plus
an explicit production contract, not a silent provider choice. A future production
project must review and implement the following before collecting real records:

1. **Identity and authorization:** Authenticate users server-side, protect credentials
   with the selected identity system, issue secure sessions, and derive actor identity
   on the server. Revalidate active organizer assignment on every protected read and
   write; never accept a client-supplied `role` or organizer ID as authorization.
2. **Commands, not remote whole-document replacement:** Define server commands for
   competition settings/assignment/publication, registration submission/review,
   team import/edit/confirmation, scheduling/cancellation, result draft/finalization/
   correction, and bracket preview/generation/link/publication/conflict resolution.
   Preserve the existing domain invariants and error codes where appropriate.
3. **Transactional constraints:** Enforce normalized organizer usernames and roster
   identity reservations uniquely; atomically check capacity and insert a submission;
   validate current team eligibility and schedule overlaps; compare expected revisions
   for edits; finalize results/bracket progression against one consistent state. Keep
   application validation and add database constraints for invariants that can be
   represented there. Define transaction isolation/retry behavior explicitly.
4. **Privacy and input boundaries:** Validate schema and bounds server-side, validate
   uploaded file content/type/size, separate public projections from private contact/
   identity fields, restrict roster publication, and define retention/deletion policy.
   Do not copy inspectable demo passwords into production identity records.
5. **Reliability and review evidence:** Specify idempotency for duplicate submissions
   and retried domain commands, conflict responses that preserve typed work, structured
   private-data-minimized audit events for consequential actions, monitored errors,
   backups and a tested recovery procedure. Preserve original result history and
   explicit reviewed correction/detachment boundaries.
6. **Acceptance:** Concurrent clients contest one last slot and one identity without
   double acceptance; unrelated writes survive; stale edits fail without data loss;
   revoked actors cannot read or mutate old assignments; public responses omit private
   fields/drafts; failed transactions and retries do not publish partial success;
   backup restoration preserves relationships and finalization history.

Database/identity/hosting vendors, operational budget, retention rules and rollout
authorization remain undecided. No production endpoint, migration, external upload
or deployment is created by this note. Rollback of these local changes requires
reverting only the owned R5/R11/R13 hunks; no stored-schema migration must be undone.
