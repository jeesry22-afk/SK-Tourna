---
date: 2026-11-15
reviewer: Bolt
status: audit-complete-implementation-not-approved
scope: browser-local-business-services
---

# Backend and data audit

**Subsequent approved work:** R1 implements expected-record checks for the competition editor described in BE-01. See [[r1-stale-save-protection]] and [[test-results]]. The findings and reproductions below describe the pre-fix audit baseline; BE-02 and BE-03 remain unresolved.

Related: [[system-flow-audit]], [[architecture-audit]], [[improvement-roadmap]].

## Current implementation

There is no application backend, HTTP API, SQL database, ORM, migration system, payment processor or email sender. React calls service factories directly. `src/app/*Services.js` compose one shared store and feature services. `src/services/demoStore.js` serializes operations within that store instance; `src/services/localStorageAdapter.js` loads and replaces a single JSON document. API authentication, database query/index optimization and server request logging are therefore not current implementation review targets.

The schema is version 1 with collections `users`, `seasons`, `gameTypes`, `tournamentGames`, `registrations`, `teams`, `teamMembers`, `matches`, `highlights`, `news`, `activityEvents` (`src/services/demoData.js:1`). Collections include reserved or currently unused shapes; their presence does not establish implemented features. Core relationships are:

- Competition → season, game type, primary organizer; optional generated bracket and prior definitions.
- Registration → competition, submission roster snapshot, review status/identity.
- Managed team → approved registration and competition; editable embedded players, captain, source snapshot and lineup confirmation.
- Match → competition and two managed teams; schedule, optional result draft/history and optional bracket-node link.
- Result history remains embedded in its original match; standings and bracket progression are derived.

These are application-validated references, not database foreign keys. `validateDemoData` validates document/collection/record metadata, while feature services validate their domain fields. Synthetic fixtures and managed records coexist deliberately.

## Controls worth preserving

- Field allowlists reject caller-supplied record metadata and unsupported mutation fields.
- Registration publication, active assignment, window, capacity and duplicate checks execute inside the store mutation queue (`src/features/registrations/registrations.js:85`).
- Team imports are idempotent per registration, source changes require explicit reimport, and lineup mutations check expected source/team revisions (`src/features/teams/teams.js:102`, `:123`).
- Match/result mutations check revisions, eligibility, immutable result identity and explicit finalization/correction confirmations (`src/features/matches/scheduling.js:47`, `src/features/matches/results.js:26`).
- Bracket generation requires fresh preview; linked schedules/results block regeneration; downstream conflicts require separate reviewed confirmation (`src/features/brackets/brackets.js:17`, `src/features/matches/results.js:40`).
- Public projections intentionally omit representative emails, birth dates, player IDs, passwords, result drafts and result-review history. This is field minimization inside a demo, not a secure server boundary.
- Malformed data and failed writes preserve existing saved bytes rather than silently resetting (`src/services/localStorageAdapter.js:19`, `:29`).

## Findings

### BE-01 — Stale competition editor silently overwrites newer changes

- **Severity:** High for data integrity, including the current multi-tab demo.
- **Current behavior:** The competition editor submits a complete old form snapshot. `games.update` applies it to the latest record without an expected revision. Only organizer reassignment has a special expected-organizer guard. Newer names, capacity, dates or visibility can be replaced without warning.
- **Evidence:** `src/features/tournaments/GameManagement.jsx:27` passes full fields; `src/features/tournaments/games.js:79` performs no record-revision comparison. Contrast team/match/result revision checks noted above.
- **Fresh reproduction:** An isolated seeded in-memory store reads `mlbb-2026`; save `{name: 'Fresh title'}`; submit the old name together with a venue edit. The second save succeeds and the final name returns to `SK MLBB 2026`. No user browser storage was accessed.
- **Recommended improvement:** Return a deterministic competition revision, require expected revision for editor updates, compare inside `store.update` before validation, and provide explicit reload/review when stale. Preserve the existing organizer reassignment confirmation. Do not use timestamps alone as a reliable revision counter.
- **Expected impact:** Prevents silent loss of saved settings and accidental stale publication changes.
- **Complexity/risk:** Medium; service contract and editor callers/tests must change together. This prevents sequential stale saves; it does not solve simultaneous independent-store writes in BE-02.
- **Tests required:** Two stale editor snapshots; unrelated fields retained; stale visibility/capacity edits rejected; assignment confirmation still works; failure retains typed input; reload/reapply succeeds. Include an isolated two-page browser case with the first save completed before the second save.

### BE-02 — Independent stores can lose successfully reported writes

- **Severity:** Medium in the disclosed single-browser demo; High blocker before shared or reliable multi-tab use.
- **Current behavior:** Each store has its own promise queue. Two stores can read the same document, each mutate its own copy, and overwrite one another. A single `setItem` replacement is atomic, but the surrounding read-check-write sequence is not a transaction.
- **Evidence:** `src/services/demoStore.js:7`, `:13`, `:69`; `src/services/localStorageAdapter.js:29`. Existing `docs/DEMO_STORAGE.md:132` explicitly documents last-writer-wins across tabs/store instances, so this is a known limitation rather than a newly discovered undocumented guarantee violation.
- **Fresh reproduction:** Two independently constructed stores share an isolated in-memory adapter and a barrier that lets both load the same snapshot. Both `create('news', ...)` operations fulfill; the final document contains only one of the two new records.
- **Recommended improvement:** Keep the existing limitation visible while the demo remains local. If reliable multi-tab editing is approved, serialize all mutations across participating tabs with an appropriate supported lock/transaction strategy, reload within that lock and test unavailable-lock behavior. Before real collaboration, move authoritative mutations to a transactional backend with uniqueness constraints and concurrency controls. Select infrastructure in a separate proposed ADR; do not add an unrelated distributed architecture now.
- **Expected impact:** Prevents false success and lost registrations/results under actual concurrent writers.
- **Complexity/risk:** Medium for a constrained browser-only lock; High for a production persistence/authentication project. Refresh events alone do not solve write races.
- **Tests required:** Two independent stores/pages concurrently contend for the final slot, duplicate identity, account name and edits to unrelated collections; exactly intended operations survive. Exercise failed writes, abandoned locks and queued retries.

### BE-03 — Account uniqueness check is outside the shared store queue

- **Severity:** Medium, latent with current singleton composition; reproducible when the exported account factory is used twice against the same store.
- **Current behavior:** `createOrganizerAccounts` uses a private service queue, reads existing users to check uniqueness, then performs a separate generic store mutation. Two service instances do not share that private queue.
- **Evidence:** `src/features/organizers/accounts.js:50`, `:79`, `:82`, `:87`, `:90`. Other domain services use synchronous fields factories for current-data validation inside store writes.
- **Fresh reproduction:** Two account service instances share one isolated `createDemoStore`. Concurrent creates with the same synthetic username both fulfill and save two records. The next account listing throws `INVALID_ACCOUNT` because usernames are ambiguous. The current app composes one account-service instance, so this reproduction is not evidence of an ordinary same-instance UI failure.
- **Recommended improvement:** Move create/update uniqueness and record-existence checks into the `store.create/update` fields factory using the current document. Keep password-free projections and existing input validation. This addresses the shared-store race independently of BE-02.
- **Expected impact:** Prevents persisted ambiguity from making organizer features unavailable during service reuse and future integrations.
- **Complexity/risk:** Low; bounded service change and concurrency regressions. No need to alter user-facing authentication policy.
- **Tests required:** Same-store/two-service duplicate creates; simultaneous renames to the same username; update of a missing user; failure leaves bytes unchanged; existing same-instance account tests continue passing.

## Explicit production boundary, not a surprise vulnerability

Client-side admin markers, organizer role objects and inspectable demo password values are intentionally bypassable (`src/features/admin/session.js`, `src/features/organizers/session.js`, `src/features/organizers/accounts.js:15`). This is prominently documented as a development simulation. Local public projection allowlists do not hide the underlying localStorage document from a person using that browser. Do not classify the existing demo as a securely authenticated deployed system.

**High release gate if real people/data are introduced:** approve a server-owned identity/session/authorization and persistence design first. It must derive actor identity server-side, enforce current assignment on every operation, protect credentials appropriately, validate uploads server-side, enforce database uniqueness/capacity atomically, minimize public fields and specify retention/recovery. Tests must demonstrate unauthorized callers cannot read/mutate another organizer's competition, publish drafts, forge results or obtain private roster fields. This is a proposed future capability, not implemented work or a reason to silently rewrite the prototype.

## Performance, integration and observability

The store clones and validates the whole document on reads/writes; several projections repeatedly scan collections. No representative load benchmark was run, so no performance defect, latency target or indexing solution is asserted. First measure realistic approved roster/event volumes; optimize repeated projections locally only if measured. There is no network request tracing or operational backend logging because there is no backend. Existing finalized result history and bracket archives are valuable domain records; `activityEvents` alone is not evidence of a complete audit log.

## Fresh verification and limits

Reviewer executed three standalone Node reproductions with synthetic seeded in-memory adapters: stale competition edit, account-factory uniqueness race, and independent-store lost update. All reproduced the outputs described above. These were ephemeral investigative commands, not committed regression tests and not changes to existing checks. The coordinator owns repository-wide unit/browser/build results. No application files, real records, dependencies, production configuration, commits, pushes or deployments were changed by this review.

### Repeatable synthetic investigation

Run this as an ES module from the repository root (`node --input-type=module` with the script supplied on standard input, or an ignored temporary `.mjs` file). It creates only in-memory data. The test intentionally demonstrates existing unsafe outcomes; expected output is described in each comment. Do not substitute the real browser adapter.

```javascript
import { createDemoStore } from './src/services/demoStore.js';
import { createDemoSeed } from './src/services/demoSeed.js';
import { createOrganizerAccounts } from './src/features/organizers/accounts.js';
import { createTournamentGames } from './src/features/tournaments/games.js';

let saved = createDemoSeed();
const adapter = {
  async load() { return structuredClone(saved); },
  async save(data) { saved = structuredClone(data); },
};

// BE-01: a later stale full-form save silently restores the old title.
const games = createTournamentGames(createDemoStore(adapter));
const original = (await games.list()).find(row => row.id === 'mlbb-2026');
await games.update(original.id, { name: 'Fresh title' });
await games.update(original.id, { name: original.name, venue: 'Stale editor venue' });
console.log('BE-01 fresh title retained:',
  (await games.list()).find(row => row.id === original.id).name === 'Fresh title');
// Observed: false.

// BE-03: two factory instances share the SAME serialized store.
saved = createDemoSeed();
const store = createDemoStore(adapter);
const left = createOrganizerAccounts(store), right = createOrganizerAccounts(store);
const input = { displayName: 'Synthetic account', username: 'audit-same', password: 'synthetic-only' };
console.log('BE-03 creates:', (await Promise.allSettled([
  left.create(input), right.create(input),
])).map(result => result.status));
try { await left.list(); } catch (error) { console.log('BE-03 next read:', error.code); }
// Observed: both fulfilled; next read INVALID_ACCOUNT.

// BE-02: TWO store queues read the same synthetic snapshot before either save.
saved = createDemoSeed();
let bothLoaded = 0, release, first = true;
const gate = new Promise(resolve => { release = resolve; });
const raceAdapter = {
  async load() {
    const copy = structuredClone(saved);
    if (first) {
      bothLoaded++;
      if (bothLoaded === 2) { first = false; release(); }
      await gate;
    }
    return copy;
  },
  async save(data) { saved = structuredClone(data); },
};
const one = createDemoStore(raceAdapter), two = createDemoStore(raceAdapter);
await Promise.all([
  one.create('news', { title: 'Audit one' }),
  two.create('news', { title: 'Audit two' }),
]);
console.log('BE-02 saved additions:',
  saved.collections.news.filter(row => ['Audit one', 'Audit two'].includes(row.title)).length);
// Observed: 1, although both writes fulfilled.
```
