---
date: 2026-11-15
scope: R2, R4, R9 dashboard
status: Implemented; focused verification pending
---

# Dashboard, demo descriptions and public dates

Related: [[improvement-roadmap]] · [[known-issues]] · [[test-results]] · [[implementation-changelog]]

The user authorized all remaining roadmap items together. This bounded slice keeps
the existing visual identity, feature services, public archives and synthetic data.
No backend, dependency, production data, deployment or native task state changed.

## Problem and root cause

Dashboard counts and notice/settings text were left over from read-only Phase 2,
despite working browser-local registration and management services. Four large
phone cards delayed access to operational work. Public season headings overlaid
saved name/status but always displayed the fixture date, leaving date ownership
ambiguous after competition edits.

## Before and after

- Four fixture/unsupported values become saved competition, pending registration,
  managed-team and future-match totals from the existing domain services. Seeded
  competitions count as saved competitions; fixture teams do not count as managed
  teams. Failed reads show unavailable dashes and retry instead of false zeroes.
- Subscriptions to competition, registration, team, schedule, result and account
  services plus storage/focus/visibility refresh update the summaries. Request
  revisions discard stale replies and cleanup stops listeners on unmount.
- Pending registrations, draft lineups, schedules requiring review and result
  drafts link to their work queues. The separate sample-season/content views are
  retained and labeled as fixtures. Counts are not claimed as live server data.
- Phone metrics use a compact two-column layout with operational work next.
  Status/helper text is larger; wide tables keep their existing scoped scrolling.
- All demo notices and Settings describe saved browser-local management, absent
  shared server/email and simulated login accurately. News/highlights stay read-only.
- Approved display policy: a published saved competition's nonblank free-text
  `date` becomes the matching public season heading date. Empty or unpublished
  saved dates retain the fixture display. Only this display field was added to the
  existing allowlisted public projection; no private fields or migration added.

## Owned files

`src/pages/admin/Dashboard.jsx`, `Settings.jsx`, `src/features/admin/DemoNotice.jsx`,
`src/layouts/AdminLayout.jsx`, `src/layouts/admin/Sidebar.jsx`,
`src/styles/admin.css`, public-date projection in
`src/features/registrations/registrations.js`, date heading in
`src/pages/public/Season.jsx`, schedule explanatory copy in
`src/features/matches/PublicSchedule.jsx`, `README.md`, `docs/ARCHITECTURE.md`,
`docs/ADMIN.md`, `tests/admin.spec.js` and
`tests/dashboard-improvements.spec.js`. Other workers own routing, forms,
date/time conversion, domain queues and full verification.

## Verification

Before runtime changes, the two new browser regressions failed as expected:
dashboard showed `4 / — / 4 / 1` rather than `12 / 0 / 0 / 0`; the public saved
December date remained the November fixture. Existing login/security assertions
were retained when replacing only the obsolete dashboard assertion. Focused green
and full-suite results are recorded after execution in [[test-results]].

The regression also verifies saved submission/approval/team counts, persistence,
failed reads as unavailable, published-date refresh/reload and blank/unpublished
date fallback. Responsive and keyboard checks reuse the existing admin suite.

## Limits

Counts are local read models and refresh on changes/focus, not a server feed or
atomic cross-service snapshot. Full multi-user production authentication,
persistence and manual accessibility certification are not provided by this slice.
The architecture and admin files retain explicitly labeled historical migration
lists/test evidence rather than representing them as fresh checks.
