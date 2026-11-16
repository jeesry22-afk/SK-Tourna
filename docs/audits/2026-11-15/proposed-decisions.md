---
date: 2026-11-15
source_commit: a5195ac
reviewer: Documentation Agent
status: Demo decisions accepted; production provider and release remain undecided
---

# Proposed architecture decisions

**Implementation update:** The user approved the remaining roadmap together.
PD-01 and PD-03 are accepted for this demo. PD-02 now uses Web Locks plus a
committed IndexedDB snapshot journal to prevent stale localStorage renderer
caches losing writes; unsafe unsupported writes fail closed. The legacy
version-1 document is preserved. No production database/identity vendor or
deployment is selected; R13's production security contract remains a release
prerequisite. See [[coordinated-improvements]]. Original proposals below are
retained as history.

Related: [[architecture-audit]] · [[backend-audit]] · [[ui-ux-audit]] · [[system-flow-audit]] · [[improvement-roadmap]]

These are review proposals, not accepted ADRs or implementation authorization. This audit does not choose a database vendor, identity provider, new framework or hosting service. Once approved, record accepted decisions using the project's chosen ADR convention and retain this proposal history.

## PD-01 — Preserve the current architecture and make the demo boundary explicit

**Status:** Proposed.

**Context:** Feature services already separate business rules from React and compose around injectable persistence. Public fixtures intentionally coexist with local managed records. Older overview/UI copy can incorrectly describe the current system as entirely read-only or imply that “published” data is shared.

**Proposed decision:** Keep React/Vite, current hash URLs, feature boundaries, injected services and accepted public design. Correct current descriptions and operational read models first. Describe all management data as browser-local and all actor checks as simulations. Avoid a framework/router/state-library rewrite without a demonstrated need.

**Alternatives:** Rewrite the application now; or leave stale descriptions until a backend exists. The former adds risk without a demonstrated benefit; the latter misleads users and contributors.

**Consequences:** Smaller reviewable changes and retained existing tests/interfaces. A real backend remains separately scoped; the current adapter is not a complete backend abstraction. Verification includes accurate counts/copy, documentation links and unchanged public workflows.

## PD-02 — Define an explicit concurrency boundary before shared operation

**Status:** Proposed; mechanism undecided.

**Context:** The demo-store queue protects one instance, not independent browser tabs. Whole-document load/modify/save can lose concurrent updates. Capacity, uniqueness, assignment and result transitions require authoritative current state.

**Proposed decision:** In the present prototype document a single-writer/local-testing boundary and characterize independent-store collisions with deterministic tests. If concurrent-tab demo support is needed, separately compare a supported cross-tab lock/transaction mechanism and explicit conflict detection. Before real multi-user use, define server-owned domain commands with authenticated actor context and transactional capacity/uniqueness/revision constraints.

**Alternatives:** Treat storage events as locking; simply replace localStorage `load/save` with HTTP; adopt a specific database immediately. Storage events only notify readers; HTTP whole-document writes preserve the lost-update problem; selecting infrastructure before an approved command/security/data design is premature.

**Consequences:** No claim of production consistency from same-instance queue tests. Implementation may preserve pure rules and UI-facing service shapes, but server authorization/transactions will require a deliberate boundary. Multi-client tests must prove last-slot capacity, duplicates, stale updates and score/bracket consistency before shared operational use.

## PD-03 — Use one explicit event timezone in operational forms

**Status:** Proposed behavior change; preserve stored instants.

**Context:** Match scheduling explicitly uses Philippine Time, while registration open/close fields use the browser timezone. Operators outside UTC+8 must remember different conventions within the same workspace.

**Proposed decision:** Use Philippine Time (`Asia/Manila`, UTC+08:00) for competition registration windows and match scheduling, with clear field labels. Retain UTC ISO persistence and existing instants; opening/saving an unchanged record must not shift its time. Reuse existing tested time helpers where compatible.

**Alternatives:** Retain browser-local entry everywhere; offer a selectable timezone. The first conflicts with current match behavior; the second adds UI and conversion complexity beyond the present local event use case.

**Consequences:** More predictable entry across devices, but this changes form behavior and requires approval. Test multiple browser timezones, unchanged round trips, invalid ranges and exact registration opening/closing boundaries. No destructive data migration is proposed.

## Decision process

### R1 implementation decision — accepted within the approved slice, November 15

Use an opaque full-record snapshot revision, consistent with the existing match
scheduling pattern, for competition editor optimistic concurrency. Capture the
expected revision when the call starts and compare inside the store mutation
queue. Pass it on both initial save and reassignment retry. Return `GAME_CHANGED`
without writing when it differs. Do not persist a revision field or rely solely
on timestamps. Preserve direct partial-update calls that omit `expected`; callers
submitting a previously read editor snapshot must include it. Explicit reload
replaces form values only after successful reads. Alternatives rejected for this
slice: silent merging of full stale forms, timestamp-only comparison, making every
existing programmatic patch caller adopt a breaking signature, or introducing a
backend/lock framework. This fixes sequential stale editor writes; cross-store
transactional consistency remains PD-02. See [[r1-stale-save-protection]].

Approval should identify the proposal/slice and its acceptance tests. Record rationale, affected modules and rollback before implementation. A future accepted ADR must not retroactively describe this audit's proposals as already implemented. See [[implementation-changelog]] for the audit baseline and subsequently approved R1 work.
