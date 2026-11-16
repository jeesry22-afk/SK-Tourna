---
date: 2026-11-15
status: Open audit register
---

# Known issues and technical debt

## Current state after coordinated implementation

The remaining roadmap was approved together. [[coordinated-improvements]] records
the implemented fixes for the demo findings below. The original register is audit
history, not a claim that those fixes are still unimplemented. Browser contention
now uses Web Locks and committed snapshots, with real-tab regression coverage.

Current limits: no production identity/server/shared database/cross-device sync,
email, payments or deployment; coordination covers participating same-origin tabs
with supported HTTPS/localhost storage; full data purging includes localStorage
and IndexedDB. Native unload prompts are browser-dependent. Manual screen-reader,
full contrast, real-device and production load certification remain unperformed.
Other generated bracket formats remain unsupported. Synthetic store measurements
are not server-scale benchmarks. Final outcomes are in [[test-results]].

Related: [[improvement-roadmap]] · [[backend-audit]] · [[system-flow-audit]] · [[architecture-audit]] · [[ui-ux-audit]] · [[qa-audit]]

## Historical baseline register

The following table preserves the original evidence and priorities, superseded by
the current implementation state above and [[coordinated-improvements]].

| Issue | Evidence status | Severity and reach | Proposed action |
| --- | --- | --- | --- |
| Stale competition editor can overwrite newer settings (BE-01) | Resolved for the approved editor scope; 131 unit / 76 browser passed, build passed | High baseline integrity issue; protection applies to expected editor snapshots, not independent simultaneous stores | [[r1-stale-save-protection]] |
| Dashboard/settings/notice and overview docs contradict saved workflows (UX-01, AR-01, QA-01) | Source and dashboard screenshot | High operator clarity; Medium documentation | R2 accurate service counts and scope descriptions |
| Unsaved form exits discard changes (UX-02) | Source traced | High work-loss risk | R3 dirty navigation/cancel protection |
| Published saved date not projected/rendered in season hero (FL-01) | Source traced; public date ownership ambiguous, not a proven contract violation | Medium policy/consistency gap | R4 approve date ownership, projection and fallback tests |
| Duplicate organizer usernames with two service factories sharing a store (BE-03) | Reproduced in isolated probe | Medium latent; app currently composes one instance | R5 validate uniqueness inside mutation |
| Selection-changing reads retain previous visible rows (AR-02) | Source-backed risk; controlled delay repro pending | Medium | R6 keyed/pending load behavior |
| Match panels have independent competition context (UX-03) | Source traced | Medium interaction risk | R7 shared selection in existing page |
| Disabled prerequisite actions give no direct recovery link (UX-06) | Source traced | Medium | R7 contextual next steps |
| Registration browser time differs from match PHT (UX-04, FL-02) | Disclosed design; source traced | Medium operational policy risk | R8 policy approval and timezone tests |
| Phone dashboard prioritizes tall fixture cards; feedback semantics uneven (UX-05, UX-07) | Screenshot/source | Medium usability; not blanket WCAG violation | R9 compact hierarchy and accessible feedback |
| Filters cannot restore/share context (UX-08) | Source traced | Low today | R10 non-sensitive URL state |
| Compressed bracket implementation hard to review (AR-04) | Source inspection | Medium maintainability | R11 incremental formatting/refactor only |
| All routes imported eagerly (AR-05) | Source/build graph; latency unmeasured | Low measurement candidate | R12 profile before optimizing |
| Whole-document independent writers can overwrite successful changes (BE-02, AR-03, QA-03) | Isolated race reproduced; already documented | Medium disclosed demo limit; High before operational multi-writer use | R13 separate persistence/concurrency decision |
| Full UI lifecycle, delayed-load/navigation and manual accessibility coverage gaps (QA-02, QA-04, QA-05) | Existing tests inspected | Medium verification limits | Add focused regression with each approved slice; retain seeded stage tests |

## Explicit limitations, not missing implementations to silently invent

There is no production authentication, shared backend/database, payment handling, email delivery, cross-device sync, real registration delivery or deployment. Client role checks and inspectable demo passwords simulate UX. Public projections reduce displayed fields but do not secure the underlying browser document. Supporting real data requires a separately approved architecture/security project. Single-elimination is the only generated bracket format; public fixture formats remain intentionally supported as fixtures. Manual approval and finalization stages protect domain invariants and should not be removed as presumed redundant steps.

The `No automatic bracket generation` schedule text can be clarified, but explicitly triggered generation makes its literal wording defensible; FL-03 is a low-priority copy suggestion, not a proven functional defect. No production performance bottleneck, coverage percentage or full accessibility certification was established.
