# D1a: temporary browser storage foundation

**November 15 update:** The D1a description below is historical. Current browser
mutations and absent-document initialization acquire an origin-wide Web Lock.
The adapter also commits a browser IndexedDB snapshot/revision to avoid stale
localStorage renderer caches; the existing version-1 document is preserved.
Missing/denied safe storage capabilities reject writes rather than using a
misleading unlocked fallback. Injected memory adapters remain valid for tests.
See [current storage decision, failure behavior and limits](audits/2026-11-15/coordinated-improvements.md).

This is direct, user-authorized application development. It does not start,
complete, approve or otherwise change an AI Development Agent task or phase.
The agent's existing integration blockers and approval history are unchanged.

The foundation stores **temporary test data only** for later Admin/Organizer
workflows. It is not a production database, authentication or secure permissions.
Do not store real credentials or private registrations in this demo. No backend,
database, API, dependency or hosting configuration was added.

## Boundary and usage

`src/app/demoStore.js` is the single composition point. It selects the browser
adapter; construction/import has no storage side effects. Existing public and
Admin views deliberately retain their fixture imports, styling, routes and demo
session behavior. No CRUD/reset screen or organizer feature is introduced in D1a.

```js
import { demoStore } from "../app/demoStore.js"; // adjust for the caller's path

await demoStore.initialize(); // seed only if the owned key is absent
const story = await demoStore.create("news", { title: "Sample story" });
const stories = await demoStore.read("news");
const saved = await demoStore.read("news", story.id);
await demoStore.update("news", story.id, { title: "Edited sample story" });
await demoStore.remove("news", story.id);
```

All methods return promises. CRUD initializes an absent store automatically.
Reads return fresh copies; callers cannot mutate saved data through references.
Creates generate UUIDs; updates preserve ID and creation time and change update
time. Missing records reject with `NOT_FOUND`. Mutations and reads are serialized
within this one store instance; a rejected operation does not poison later work.
No successful result is returned until persistence succeeds. There is no cached
fallback that pretends an unsuccessful write was saved.

`src/services/demoStore.js` implements generic data operations without importing
localStorage, browser globals or UI. Domain services added in later tasks must own
required form fields, relationships, publishing, capacity, assigned-game scope and
role checks. D1a validates the data boundary, not those unimplemented workflows.
Screens should call those domain services rather than serialize data themselves.

## Replaceable adapter

The injected adapter has only two asynchronous operations:

```js
const adapter = {
  async load() { /* return a complete document, or null only when absent */ },
  async save(document) { /* resolve only after persistence; reject on failure */ },
};
const store = createDemoStore(adapter);
```

Import `createDemoStore` from `src/services/demoStore.js`. Unit tests exercise the
same callers using an asynchronous in-memory adapter. A future separately approved
backend can replace the selected adapter without binding management forms to
storage keys. Real authentication, server authorization and API conflict handling
remain separate work. No speculative API client exists here.

`src/services/localStorageAdapter.js` alone accesses localStorage and JSON
serialization, using `sk-tourna:demo:v1`. The document is:

```text
{ schemaVersion: 1, collections: { users, seasons, gameTypes, tournamentGames,
  registrations, teams, teamMembers, matches, highlights, news, activityEvents } }
```

Each collection is an array. Records have a unique nonempty ID within their
collection and ISO `createdAt`/`updatedAt` timestamps. Fields must be JSON-compatible;
undefined, functions, nonfinite numbers, cycles and class instances are rejected.
Caller-supplied identity/timestamp fields cannot replace store-owned metadata.
Unknown collections, duplicate IDs, missing arrays or invalid metadata are errors.
There is one version marker and no migration chain or production persistence
machinery. The whole document is written with one `setItem`; unrelated keys and
the existing sessionStorage login marker are never cleared.

## Seed mapping

`src/services/demoSeed.js` derives fresh test records from existing fixtures:

| Collection | Initial records and identity |
| --- | --- |
| `gameTypes` | Four existing categories; retain `mlbb`, `codm`, `valorant`, `basketball` IDs |
| `seasons` | Three shared years; `season-2026`, `season-2025`, `season-2024` |
| `tournamentGames` | Twelve category/year competitions; e.g. `mlbb-2026`, preserving legacy category/year fields and season ID as `legacyId` |
| `teams` | Four sample teams per game; e.g. `mlbb-2026:raiders`, with `legacyId` and `tournamentGameId` |
| `matches` | 60 existing generated sample matches; e.g. `mlbb-2026:u1`, with game-scoped `homeTeamId`/`awayTeamId`; original `home`/`away` retain legacy IDs |
| `news` | Three existing sample articles with original IDs |
| Other collections | Empty; no fake submissions, accounts, official lineups or activity |

Seed timestamps are fixed for reproducible resets. Games are unassigned drafts;
their existing sample competition status, dates and scores are preserved.
This does not publish a game without an organizer. The home video has no verified
game association, so it is left in its original public fixture rather than given
invented ownership. Existing fixtures and public route IDs are unchanged.

## Failures and confirmed reset

Malformed or incompatible saved data is an error, never an instruction to reseed.
Original bytes remain intact. Storage failures do not trigger automatic reset or
silent memory-only operation. Consumers must show an error and offer retry;
reset is a separate destructive choice for test data only.

| Error code | Meaning |
| --- | --- |
| `INVALID_DATA` | Malformed document, JSON-incompatible fields or invalid metadata |
| `UNSUPPORTED_VERSION` | Saved document is not version 1; no migration attempted |
| `STORAGE_UNAVAILABLE` | Browser storage could not be accessed/read |
| `WRITE_FAILED` | Save failed, including blocked storage or quota; existing bytes retained |
| `CONFIRMATION_REQUIRED` | Reset was not explicitly confirmed |
| `UNKNOWN_COLLECTION` / `NOT_FOUND` | Unsupported collection or missing record |
| `CONFLICT` | A generated ID collided with an existing record |

Future reset UI must obtain the user's confirmation before calling:

```js
if (window.confirm("Replace this browser's temporary demo test data with samples?")) {
  await demoStore.reset({ confirmed: true });
}
```

Only literal `true` authorizes reset. The operation validates a fresh seed and
replaces just the demo key; it does not delete existing bytes first. It also works
after corrupt/unsupported data is detected, but only after confirmation. Failed
reset writes retain the prior data. D1a adds the confirmed API, not a reset UI.

## Scope limits and verification

Data belongs to one browser profile/origin and can be edited or cleared by its
user. Cloudflare does not synchronize localStorage. Separate tabs/store instances
are last-writer-wins, without transactions or conflict detection. Reads reload the
current document; subscriptions, React hooks and automatic rerendering are D1b
work. No cross-device collaboration or production retention guarantee is implied.

Node tests cover the seed, CRUD, async adapter substitution, input isolation,
validation, initialization, corruption, blocked/quota failures, retries and reset.
Playwright imports the actual application composition module on existing pages
and verifies browser reload persistence and corrupt-data/reset behavior. There is
no test-only application route or new UI. Run:

```powershell
npm.cmd test
npm.cmd run test:browser
npm.cmd run build
```

See `docs/superpowers/plans/2026-11-13-d1a-storage.md` for this task's bounded
implementation checklist. These application documents are not agent checkpoints.

## Verified November 13, 2026

- `npm.cmd test`: 22/22 passed (12 existing, 10 new storage cases).
- `npm.cmd run test:browser`: 37/37 passed (35 existing, two new storage cases).
- `npm.cmd run build`: passed; no dependencies or deployment configuration changed.
- After the final null-reset guard change, all 22 unit tests, production build
  and both storage browser cases passed again. The full browser run preceded only
  that guard; existing UI code was unchanged throughout.
- Initial baseline browser run: 34/35 passed, with the existing Eastside Five
  lineup-dialog keyboard case timing out. It passed unmodified in a targeted run
  and the full final suite. No lineup code, assertions or timeout was changed.
- The first new corruption browser case used the wrong heading text; its locator
  was corrected to the existing singular `Tournament`, with no application change.
- Ponytail review found the null-reset edge case; a failing regression preceded
  its two-line fix. The selected implementation has no remaining identified
  blocking finding for the documented single-instance temporary-demo scope.
- Baseline hash comparison: every pre-existing tracked/untracked project file
  preserved, including user-modified documentation; Git HEAD/index unchanged.
  No files were staged, committed or pushed. AI Development Agent files and
  managed state were not modified or updated.

The recommended next bounded task is D1b domain-facing services/hooks and update
subscriptions, with domain validation and deliberate view integration. It has
not started. No organizer accounts, assignments or other features were added.

## Subsequent D1c extension

The D1a milestone above is retained as history. D1c adds synchronous fields
factories to `create`/`update` so domain rules can inspect a defensive copy of the
current document within the existing write queue. Plain-object calls and the
load/save adapter are unchanged. See [game assignments](GAME_ASSIGNMENTS.md) for
the API, invariant checks, verification and unchanged browser-local limitations.
