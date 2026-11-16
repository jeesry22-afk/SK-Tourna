---
date: 2026-11-15
reviewer: UI/UX Review Agent (Pip)
status: audit-complete
scope: existing admin, organizer and public React interfaces
implementation: none
---

# UI/UX audit

Related: [[system-overview]] · [[architecture-audit]] · [[system-flow-audit]] · [[improvement-roadmap]] · [[known-issues]]

## Scope and evidence

Reviewed the existing feature-based React application on `work/next-updates`, its public design direction, project workflow, admin/organizer shells, management forms, shared table/panel components, public season/demo pages, route handling, styles and relevant browser tests. This is an audit, not approval to redesign or change accepted behavior.

Inspected existing `test-results/admin-dashboard-1440.png` and `admin-dashboard-320.png`. They show the static dashboard at desktop/phone sizes. These screenshots were already present; this agent did not produce a fresh browser run. The coordinator owns fresh test/build evidence. Chrome DevTools MCP was unavailable. No screen-reader, real-device, contrast certification or performance measurement is claimed.

Skills read: `ui-ux-pro-max` and `frontend-ui-engineering`, plus inherited UI guideline context. The optional UI/UX local-data search could not execute: Python's Windows alias was unavailable and `py -3` pointed to a missing interpreter. No search result is claimed or relied upon; recommendations below come from the inspected implementation.

## Current behavior and strengths

- Public pages retain the documented civic sports visual identity, supplied seal, sports artwork, condensed headings and responsive cards. Existing design decisions deliberately remove extra labels, breadcrumbs and video controls. Those choices are constraints, not automatic defects to reverse.
- Admin/organizer shells are independent from the public layout while reusing management components and scoped styles. Admin navigation has semantic links, current-page state and labeled icons.
- The admin mobile menu uses a native modal dialog, Escape/native focus behavior, backdrop dismissal, body scroll locking and desktop-resize closure (`src/layouts/AdminLayout.jsx:13`). The admin main region has a skip link and route-change focus handling (`src/app/App.jsx:18`).
- Shared tables have row/column headers and a labeled keyboard-focusable horizontal scroll region (`src/features/admin/ManagementUI.jsx:28`). Horizontal table scrolling is intentional containment, not a page-overflow defect.
- Most forms retain values when save operations fail, focus a readable error summary, use native labeled fields, and disable controls during mutations. Registration/result review preserves explicit confirmation steps.
- Loading, retry, no-record and filtered-empty states exist across management/public views. The asynchronous data hook suppresses outdated responses with a revision counter (`src/features/registrations/useRegistrationData.js:6`).
- Reduced-motion overrides exist for admin transitions; accepted public reveal behavior already has reduced-motion and keyboard handling. Preserve these behaviors during incremental improvements.

## Findings

### UX-01 — Dashboard and settings contradict saved local management behavior

- **Severity:** High for operating clarity; this is not a server/security defect.
- **Current behavior:** Dashboard counts come from static category/team fixtures. Registration shows a dash and says submissions are not connected; workspace status says no submissions are collected. Settings says registration storage is not connected and account management is future work. The default demo notice says changes are not saved, while several routes now save local demo registrations/accounts/teams/matches.
- **Evidence:** `src/pages/admin/Dashboard.jsx:12-16,41`; `src/pages/admin/Settings.jsx:16-17`; `src/features/admin/DemoNotice.jsx:7`; local save/review behavior in `src/features/registrations/RegistrationManagement.jsx:17-21` and `src/features/tournaments/GameManagement.jsx:25-38`. `src/layouts/AdminLayout.jsx:36` only overrides the notice on selected routes.
- **Recommended improvement:** Derive operational counts from the existing services, distinguish category totals from saved competitions, and use accurate shared copy: “Demo — saved in this browser only; no server or email delivery.” Settings should distinguish browser storage, secure backend authentication and read-only content views. Do not imply local data is live shared data.
- **Expected impact:** Admins can trust counts and understand whether their changes saved. This is the first recommended UI slice.
- **Complexity/risk:** Small-to-medium; low risk if it only changes read models and explanatory copy. Handle storage errors as unavailable, not zero.
- **Tests required:** Empty and populated local store counts, count updates after actions, storage-failure display, registration status totals, and consistent demo copy. Update tests that currently assert the obsolete text (`tests/admin.spec.js:35`).

### UX-02 — Unsaved edits disappear on navigation, filter changes or cancellation

- **Severity:** High for recoverable user-work loss.
- **Current behavior:** Forms hold edits in component state. Sidebar navigation unmounts them without a dirty-state guard. Cancel closes immediately. Result competition/status filter changes also immediately clear the editor. A result dirty flag prevents finalizing unsaved scores, but does not protect closing the editor or leaving the route.
- **Evidence:** `src/features/tournaments/GameForm.jsx:12-16,53`; `src/features/matches/MatchForm.jsx:7-9,33`; `src/features/matches/ResultForm.jsx:12,31`; `src/features/matches/ResultManagement.jsx:18-19`; `src/app/App.jsx:11-17`. Repository search found no `beforeunload` or unsaved-navigation protection in `src`.
- **Recommended improvement:** Introduce one small reusable dirty-form guard for route navigation, editor close/cancel, relevant filter switches and tab/window unload. Offer “Keep editing” and “Discard changes.” Preserve the existing saved-draft/finalization distinction; do not autosave sensitive fields without a separate decision.
- **Expected impact:** Prevents accidental loss of competition, lineup, schedule and score entry.
- **Complexity/risk:** Medium. Hash routing and multiple editor exit paths need careful coverage. Avoid duplicate confirmation prompts and do not warn after a successful save.
- **Tests required:** Changed versus unchanged forms; sidebar, Back/Forward, Cancel, filter switch and refresh; keep/discard paths; save failure retains data; successful save clears dirty state.

### UX-03 — One match workflow requires three separate competition selections

- **Severity:** Medium.
- **Current behavior:** The Matches page mounts scheduling, results/standings and bracket management sequentially. Each panel owns a separate competition selection. A bracket node with a linked match instructs the operator to use panels above rather than opening that exact schedule/result.
- **Evidence:** `src/pages/admin/Matches.jsx:13-15`; `src/features/matches/MatchManagement.jsx:8`; `src/features/matches/ResultManagement.jsx:8`; `src/features/brackets/BracketManagement.jsx:10,22,36`.
- **Recommended improvement:** First lift one selected competition into the existing Matches page and pass its `gameId` to the three panels, which already support that prop. Add Schedule/Results/Bracket navigation or sections only after this small shared-context change works. Provide a direct action to open a linked match's editor. A larger competition workspace is an optional later step, not a prerequisite rewrite.
- **Expected impact:** Fewer selections, less scrolling and a lower chance of editing the wrong competition while moving from bracket to schedule to result.
- **Complexity/risk:** Medium; selection changes must honor UX-02 and clear only unrelated temporary editors/previews. Existing public routes/service interfaces can remain unchanged.
- **Tests required:** One competition selection scopes all three panels; switching clears stale previews; linked match opens the correct editor; protected/draft/unsupported-format states remain enforced.

### UX-04 — Registration and match editors use different timezone rules

- **Severity:** Medium; scheduling error risk for operators outside UTC+8.
- **Current behavior:** Registration open/close fields convert using the browser timezone; match fields explicitly use Philippine Time regardless of device timezone. The registration help text is truthful, but the same operator must remember two time conventions.
- **Evidence:** `src/features/tournaments/GameForm.jsx:3-9,44-46`; `src/features/matches/MatchForm.jsx:2,22,30-31`; `src/features/matches/time.js`.
- **Recommended improvement:** Adopt the existing match-time conversion helpers for registration windows and label both start/end controls “Philippine Time (UTC+8).” Preserve existing stored UTC instants and avoid altering saved dates when the form is opened without changes. Confirm this behavior change before implementation.
- **Expected impact:** Consistent event timing when organizers use devices in another timezone.
- **Complexity/risk:** Medium; storage format should remain UTC ISO. Existing saved values need round-trip tests, not a destructive migration.
- **Tests required:** Identical displayed event time under Asia/Manila and America/New_York; unchanged round trip retains exact instant; invalid ranges; registration opening inclusive/closing exclusive boundaries.

### UX-05 — Mobile information hierarchy favors large sample metrics over work

- **Severity:** Medium, usability improvement.
- **Current behavior:** At 320px four full-width metric cards appear before the season/workspace sections. Supporting text and statuses are often 9–10px. Desktop has generous whitespace but similarly small operational metadata.
- **Evidence:** Existing 320px and 1440px dashboard screenshots; `src/styles/admin.css:79-80,85,92,98-99,109,263`; `src/pages/admin/Dashboard.jsx:12-18,33-45`. The screenshot shows about four card-heights of scrolling before the next dashboard section.
- **Recommended improvement:** When implementing UX-01, use compact phone summaries and prioritize pending registrations, unconfirmed lineups and upcoming matches. Increase operational status/helper text toward readable 12–14px, with normal form/body copy aligned to the existing 14–16px design target. Retain the existing colors, identity and table scroll containment. Small font sizes alone are not asserted to be a WCAG failure.
- **Expected impact:** Faster phone scanning and less zoom/scroll effort during events.
- **Complexity/risk:** Small-to-medium, low functional risk; increased text can expose overflow.
- **Tests required:** Visual checks at 320/360/768/1440px, long team/competition names, 200% zoom/reflow, keyboard focus visibility and no document-level horizontal overflow.

### UX-06 — Action prerequisites are not directly actionable

- **Severity:** Medium.
- **Current behavior:** New match disables when no eligible teams exist. A separate message says to confirm lineups, but gives no direct navigation to the required competition/team workflow. Bracket empty state similarly says no eligible teams exist without an action to fix it. All disabled buttons receive a wait cursor, including permanent prerequisite failures.
- **Evidence:** `src/features/matches/MatchManagement.jsx:29,39`; `src/features/brackets/BracketManagement.jsx:27`; `src/styles/admin.css:280`.
- **Recommended improvement:** Show the precise missing prerequisite near the action and link to Teams/lineup confirmation for the selected competition. Distinguish loading from unavailable states and reserve the wait cursor for work in progress. Keep backend/domain validation authoritative.
- **Expected impact:** Operators can recover from an empty initial setup without reading developer documentation.
- **Complexity/risk:** Small if starting with the selected competition and existing routes; medium if requiring new deep links.
- **Tests required:** Zero, one and two eligible teams; teams from another competition; draft/unconfirmed/revoked eligibility; keyboard-readable prerequisite text and correct next-step link.

### UX-07 — Feedback accessibility is inconsistent across panels

- **Severity:** Medium.
- **Current behavior:** Registration/result/competition success messages have `role="status"`, but schedule save/cancel success is an ordinary paragraph. Schedule and result loading messages also lack a live status. Management form errors focus a summary, but most individual invalid fields are not marked or linked to an error.
- **Evidence:** `src/features/matches/MatchManagement.jsx:30,32`; compare `src/features/matches/ResultManagement.jsx:15-16` and `src/features/registrations/RegistrationManagement.jsx:25`; `src/features/tournaments/GameForm.jsx:30-46`. The login already demonstrates linked `aria-invalid`/`aria-describedby` behavior (`src/features/auth/DemoLogin.jsx:30-32`).
- **Recommended improvement:** Reuse one lightweight status/error presentation pattern; announce successful mutations politely and associate field-specific validation errors with the affected fields. Keep error-summary focus as a fallback for domain-wide failures, and avoid announcing the same error twice.
- **Expected impact:** Keyboard and screen-reader users receive comparable save/error feedback across management screens.
- **Complexity/risk:** Small for live statuses; medium for mapping domain validation to fields without changing service contracts.
- **Tests required:** Accessible live-region roles; field error associations and focus order; failed save retains entered values; manual screen-reader check of save/retry flows. Automated role assertions do not certify announcement behavior.

### UX-08 — Filters and selected work cannot be restored or shared by URL

- **Severity:** Low for the current single-browser prototype; Medium for longer real workflows.
- **Current behavior:** Competition, date, status and result selections live only in component state. Refresh returns to default filters, and two different filtered queues use the same hash route.
- **Evidence:** `src/features/registrations/RegistrationManagement.jsx:7-8`; `src/features/matches/MatchManagement.jsx:8`; `src/features/matches/ResultManagement.jsx:8`; `src/app/App.jsx:8-16`. Existing route matching expects current hash paths, so adding query parsing must be deliberate.
- **Recommended improvement:** After shared competition context, encode only non-sensitive selection/filter identifiers in supported hash query parameters. Keep unsaved form content and applicant details out of URLs. Preserve existing route links and Back/Forward behavior.
- **Expected impact:** Restores the operator's working context and supports direct dashboard/prerequisite links.
- **Complexity/risk:** Medium; affects router parsing and route/title matching. Do not introduce a routing library solely for this small feature.
- **Tests required:** Refresh persistence, invalid/deleted IDs, URL encoding, Back/Forward, existing direct routes and no sensitive information in URLs.

## Recommended sequence

1. Correct operational facts and demo wording (UX-01); update outdated assertions.
2. Protect editing work (UX-02) before changing selection/navigation behavior.
3. Share competition context in the existing Matches page (UX-03), then add useful prerequisite links (UX-06).
4. Align registration timezone behavior (UX-04) as an explicitly reviewed behavior change.
5. Improve feedback semantics (UX-07) and phone information density (UX-05) in bounded slices.
6. Persist non-sensitive navigation/filter state (UX-08) once its routing contract is settled.

## Implementation and verification record

No UI, domain service, configuration or test was modified by this agent. Only this audit document was created. No deployment, commit, push or production action occurred. Fresh full-suite/build outcomes belong in the coordinator's QA record; this document does not claim historical screenshots or inherited test output as fresh verification.
