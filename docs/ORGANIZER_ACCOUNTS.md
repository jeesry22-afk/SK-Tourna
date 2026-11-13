# D1b: functional organizer demo accounts

The D1b milestone below is retained as history. D1c now adds real assigned-game
lists/details and blocks deactivation while published games remain assigned;
draft relationships are preserved. See [game assignments](GAME_ASSIGNMENTS.md)
for the current rules, routes and verification. Demo session behavior is unchanged.

This is direct user-authorized application work. No AI Development Agent state,
task, phase, checkpoint or approval was modified. Implemented/tested application
behavior is not a claim of agent-managed phase completion.

## Try the feature

1. Run `npm.cmd run dev` and open `/#/admin-login`.
2. Use the existing public demo credentials `admin` / `admin123`.
3. Choose **Organizers** in Admin navigation (`/#/admin/organizers`).
4. Choose **New organizer** and enter invented test details. For example, username
   `organizer1`, display name `Demo Organizer`, demo password `organizer123`.
5. Open `/#/organizer-login` and sign in with that created account.
6. `/#/organizer` shows the current identity, active status and assigned-games
   empty state. Game assignment is deferred to D1c; there are no game actions.

No organizer is automatically injected into existing saved data. D1a's seed still
has an empty `users` collection. Create test accounts in the management screen;
there is no hidden default organizer password, migration or reset on startup.

**Non-production only:** credentials are intentionally inspectable plaintext demo
values in browser localStorage. Never enter a real password, real personal data or
other sensitive information. Route guards, roles and account checks are frontend
UX simulations. They do not provide secure authorization or real authentication.

## Admin account management

- List organizers, search by display name/username and filter active/inactive.
- Create and edit display name, username and demo password. New accounts are
  active. Leave the password blank when editing to retain the existing value.
- Usernames are trimmed/lowercased and unique across saved users. They allow
  3–32 ASCII letters/numbers/dots/underscores/hyphens, starting with a letter or
  number. `admin` is reserved. Display names allow 1–80 nonblank characters;
  passwords allow 6–64 characters and cannot be whitespace only.
- Activate or deactivate an account. Deactivation requires a native confirmation;
  cancelling leaves storage unchanged. No account deletion is implemented.
- Saves, status changes, loading, validation, failures and empty/filter results
  have visible feedback. Failed writes do not report success or replace saved data.
- Forms and tables use the existing Admin design system; the table scrolls within
  its container on small screens. Login presentation is shared with the existing
  Admin login, while authentication helpers and session keys remain separate.

## Data and service boundaries

`app/organizerServices.js` composes `createOrganizerAccounts(demoStore)` and
`createOrganizerSession(organizerAccounts)` using the existing D1a composition.
No second account store, localStorage key or adapter was created.

Organizer records live in `sk-tourna:demo:v1` → `collections.users`:

```text
{ id, createdAt, updatedAt, role: "organizer", active: boolean,
  displayName, username, demoPassword }
```

`features/organizers/accounts.js` owns field validation, duplicate checks,
create/update/status operations and credential checks. It exposes password-free
account projections to UI/session callers. Reads reject invalid/ambiguous saved
accounts, and do not choose an arbitrary first match for duplicate usernames.
Mutations are serialized within the composed service so same-instance concurrent
creates cannot both pass duplicate validation. D1a's separate-instance/tab
last-writer-wins limitation remains; no transactions or secure multi-user service
are implied. A subscriber is notified only after successful persistence.

React pages/forms do not serialize records, call localStorage or contain account
validation rules. `OrganizerForm` calls the account service through its page;
filtering uses the domain helper. No D1a API, seed, schema version, key, adapter or
reset behavior changed. Existing fixture reads stay intact outside this feature.

## Sessions, guard and invalidation

`features/organizers/session.js` owns sessionStorage access. The organizer marker
is `sk-tourna:organizer-demo-session`, containing only `{role:"organizer", id}`.
The existing Admin marker `sk-tourna:admin-demo-session=active` is unchanged.
Neither marker authenticates the other role. Each workspace requires its own
explicit login; both may coexist after both logins. Logout clears only its own
role's marker. Browser tab duplication/session restoration may copy tab sessions;
this is not a secure session lifecycle.

Credential checks read current saved accounts and reject inactive accounts. Resume
also re-reads the account; missing/deactivated identities are signed out and do
not regain a session on reactivation. Malformed/wrong-role markers grant no access.
Read/validation failures show a retryable session error and hide the workspace.
Storage failures do not grant an in-memory-only login. Logout ends in-memory UI
access even if browser removal is blocked; this cannot guarantee erasure of a
browser-controlled marker when storage itself is unavailable.

`useOrganizerSession` rechecks on mount/route change, window focus, page visibility,
storage events and same-tab account-service notifications. Cross-tab deactivation
is reflected via the browser's storage event; a missed event is caught on the
next resume/focus/visibility check. Revision checks prevent older async results
from restoring a newer invalidated UI state. This is neither continuous server
revocation nor secure access control. No cross-device synchronization exists.

`organizerRoutes.jsx` guards the whole `/organizer` namespace. Signed-out unknown
organizer paths go to login; signed-in unknown paths show an organizer 404.
Similar public names such as `/organizer-login-extra` retain public 404 behavior.
`OrganizerLayout` is independent of Admin layout/navigation and has no account
management or game-management actions. Both login routes use the shared visual
form; Admin credential validation/session behavior remains unchanged.

## Files in this change

| Area | Paths |
| --- | --- |
| Domain/session/hook | `src/features/organizers/{accounts.js,session.js,navigation.js,useOrganizerSession.js,OrganizerForm.jsx}` |
| Shared login presentation | `src/features/auth/DemoLogin.jsx`, `src/pages/auth/{AdminLogin,OrganizerLogin}.jsx` |
| Composition and routing | `src/app/{organizerServices.js,organizerRoutes.jsx,App.jsx,routes.jsx,adminRoutes.jsx}` |
| Pages/layout | `src/pages/admin/Organizers.jsx`, `src/pages/organizer/Dashboard.jsx`, `src/layouts/OrganizerLayout.jsx` |
| Admin integration/styles | `src/features/admin/{navigation.js,DemoNotice.jsx}`, `src/layouts/AdminLayout.jsx`, `src/styles/admin.css` |
| Tests | `tests/organizer-accounts.test.js`, `tests/organizers.spec.js` |
| Documentation | This file and `docs/superpowers/plans/2026-11-13-d1b-organizers.md` |

## Verification and limits

- `npm.cmd test`: 36/36 passed (22 existing, 14 new domain/session cases).
- `npm.cmd run test:browser`: 44/44 passed (37 existing, seven new organizer cases).
- `npm.cmd run build`: passed; static Vite assets only, with existing hosting
  configuration and dependencies unchanged.
- Production preview at port 5198 passed Admin login → account creation →
  organizer login → reload. No runtime errors or local HTTP failures were observed.
  The form/dashboard screenshots were inspected at 360px and the dashboard at
  1440px; automated layout checks also cover 320px and 768px. Preview was stopped.
- Browser cases cover persisted account management, duplicate validation, editing,
  activation/deactivation confirmation, credentials, refresh/logout/history,
  role separation, cross-tab revocation, corrupt-data refusal, failed saves,
  blocked session writes and 320/768/1440px layouts.
- Test-first regressions reproduced missing post-form focus restoration and
  ambiguous stored-username acceptance; fixes passed. Test setup was corrected
  to reload before an init script and the status select received an explicit
  label. Assertions and deadlines were not relaxed.
- Existing public content, registration previews, styles/assets and read-only
  Admin functions passed their existing regression tests. No AI Agent changes,
  staging, commit, push, deployment or backend/database work occurred.
- Preservation hashes confirmed only the eight intended existing source files
  changed. D1a services/seed, public modules/assets, package/hosting configuration,
  existing user documentation edits, Git HEAD and staging index are unchanged.

Game assignment, registration/team management, match operations, production
security and cross-device collaboration remain outside D1b. Future assignment
work must add its own publication/deactivation invariants; this slice has no
assigned or published organizer-managed games. It does not claim those rules exist.
