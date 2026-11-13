# D1d: browser-local registration implementation plan

Direct user-authorized application scope, separate from AI Agent task/phase state.
The historical roadmap's registration/public-read task is
`e99b7f29-74c5-4f1e-bfa3-70a49d32c0e4`; this file does not update that task.
No Git operations, management-state writes, backend or later team/match work.

## Design and boundaries

- Keep D1a's adapter, version, collections and saved data. Registration records
  use `tournamentGameId`, team name, representative email, roster, logo metadata,
  Pending/Approved/Rejected status, submitted/reviewed timestamps and reviewer.
- Reuse the public team form and its rules. Published demo games use functional
  submission; existing fixture previews remain when no published counterpart
  exists. A public selector also exposes newly created competitions.
- Pending and Approved reserve capacity; Rejected releases it. Normalize team
  names and compare esports player IDs within a competition to reject active
  duplicates. Review is Pending -> Approved or Rejected, with an optional reason.
- Use current data inside D1c's queued fields factories for submission/review.
  Recheck active organizer ownership on every scoped read/write, including after
  reassignment. Admin role is a trusted demo caller, not real authentication.
- Default published-demo capacity is eight teams, with five to six players.
  Add optional capacity/window fields to the existing competition form/service.
  Missing windows impose no date limit; competition status still must be open.
  Preserve paid/in-person registration. Store logo metadata only, not image bytes.
- Share an accessible review queue between Admin and assigned-game details.
  Preserve fixture pages, matches, schedules, styles, routing and Cloudflare config.

## Testable steps

1. Write failing domain tests for submissions, validation, duplicates, statuses,
   scopes, current ownership, capacity/windows, failed writes and saved-data
   compatibility. Implement `features/registrations/registrations.js` and
   `policy.js`; compose in `app/registrationServices.js`. Test game configuration.
2. Add browser scenarios before wiring public selection/routes and the existing
   `Registration.jsx` form. Exercise confirmation, persistence, full/closed games,
   existing preview fallback and failed storage without false success.
3. Add `RegistrationManagement.jsx` for Admin/Organizer details with status,
   competition/organizer filters, totals, detail inspection and confirmed review.
   Revalidate on service changes, storage events, focus and visibility.
4. Run scoped Ponytail review against connected callers. Run all unit and browser
   tests plus production build. Preserve unrelated documentation and report actual
   evidence/limits in `docs/DEMO_REGISTRATIONS.md`. Stop for user review.
