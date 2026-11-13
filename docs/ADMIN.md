# Admin control panel: development preview

Phase 2 is a responsive, frontend-only organizer workspace. It reads the existing
public sample fixtures. It has no backend, database, external authentication,
private records, or persistent management operations.

## Open the demo

Run `npm run dev`, then open `/#/admin-login` on the local Vite URL.

- Development username: `admin`
- Development password: `admin123`

These values are intentionally public demo credentials. Client-side comparison
and route guards are not production authentication or authorization. Do not enter
real credentials or sensitive information. A visitor can bypass this simulation
in browser tools; it grants no server access or privileged functionality.

The login validates missing and incorrect details, supports password visibility,
and redirects to `/#/admin` after success. `sessionStorage` holds only the marker
`sk-tourna:admin-demo-session=active`, never the password. The provider keeps the
current tab's demo state across hash navigation and reads that marker on reload.
Closing the tab normally ends its session; browser duplication/session restore
can copy or restore session storage. It is not a secure session lifecycle.

All `/admin` hash paths redirect to login without a valid demo marker. Already
signed-in users visiting login return to the dashboard. Topbar Log out and
Settings' End demo session clear the marker and in-memory state. Reload and
browser history cannot display admin pages while signed out. Blocked session
storage produces a login error rather than authenticating.

## Routes and data

The app retains its existing hash router. These are browser URLs with `/#/`, not
new server paths that require hosting rewrites.

| Hash route | View and current behavior |
| --- | --- |
| `/admin-login` | Development login, independent of both website shells |
| `/admin` | Dashboard: 4 sample categories, 4 sample teams, 1 supplied highlight; registration count unavailable |
| `/admin/tournaments` | Existing categories, search, season counts, public links |
| `/admin/seasons` | 12 existing sample seasons, category/status filters, public links |
| `/admin/registrations` | Explicit not-connected state; no invented submissions or queue |
| `/admin/teams` | Existing sample teams, tags and public identifiers; no private player data |
| `/admin/highlights` | Supplied video with native preview controls and download link |
| `/admin/news` | Existing sample articles and links to their public pages |
| `/admin/settings` | Read-only connection/session information and end-session action |
| Unknown `/admin/*` | Login if signed out; admin not-found view if signed in |

Dashboard counts are derived from the public arrays. The registration total is
shown as an unavailable dash, not zero. Latest-season rows come from the newest
season group in the existing ordered fixtures. Sample statuses use the same
`seasonStatus` mapping as the public UI. Search and filters operate in memory and
do not alter fixtures. Public registration forms still collect nothing.

## Architecture and presentation

- `src/app/routes.jsx` selects the login/admin/public area before public matching.
- `src/app/adminRoutes.jsx` handles demo guards, redirect effects and admin pages.
- `src/app/App.jsx` retains hash navigation, scroll reset, route titles and main
  focus, with `DemoAuthProvider` supplying the demo session.
- `src/layouts/AdminLayout.jsx` is independent of `PublicLayout`. Its sidebar and
  topbar live in `src/layouts/admin/`.
- `src/features/admin/` owns session helpers, context, route metadata, icons,
  fixture-derived season views and shared admin presentation components.
- `src/pages/auth/AdminLogin.jsx` contains the login form. Each management view
  has its own file in `src/pages/admin/`.
- `src/styles/admin.css` uses admin-prefixed classes. It overrides inherited
  public element styling only inside the admin/login roots. Existing public
  layouts, pages, feature data, assets and global CSS are unchanged.

The desktop sidebar has active navigation; tablet/phone navigation uses a native
modal dialog with focus containment, Escape support, backdrop dismissal, scroll
locking and focus return. It closes on navigation and desktop resize. Wide tables
have labeled keyboard-focusable scroll regions. Forms have explicit labels and
focused validation messages. Reduced-motion preferences are respected.

## Created and modified files

Created:

```text
docs/ADMIN.md
src/app/adminRoutes.jsx
src/features/admin/AdminIcon.jsx
src/features/admin/DemoAuth.jsx
src/features/admin/DemoNotice.jsx
src/features/admin/ManagementUI.jsx
src/features/admin/data.js
src/features/admin/navigation.js
src/features/admin/session.js
src/layouts/AdminLayout.jsx
src/layouts/admin/Sidebar.jsx
src/layouts/admin/Topbar.jsx
src/pages/auth/AdminLogin.jsx
src/pages/admin/Dashboard.jsx
src/pages/admin/Tournaments.jsx
src/pages/admin/Seasons.jsx
src/pages/admin/Registrations.jsx
src/pages/admin/Teams.jsx
src/pages/admin/Highlights.jsx
src/pages/admin/News.jsx
src/pages/admin/Settings.jsx
src/styles/admin.css
tests/admin-session.test.js
tests/admin.spec.js
```

Modified: `src/app/App.jsx`, `src/app/routes.jsx`, `src/app/main.jsx`,
`tests/browsing.spec.js`, `README.md`, `DESIGN.md`, `docs/ARCHITECTURE.md`.
The former reserved-admin not-found browser case now covers invalid public
namespace boundaries; admin routing is tested in the new admin suite.

## Verification and future work

Run `npm test`, `npm run test:browser`, and `npm run build`. Admin tests cover
validation, wrong credentials, visibility toggle, every protected direct route,
session reload, login redirect, logout/history, blocked storage, read-only data,
search/filters, missing routes, responsive layouts and mobile keyboard navigation.
The public browser suite continues to cover the existing website.

Verification completed on November 12, 2026:

- Production build, all 12 unit tests and all 35 browser tests passed.
- Production-preview checks passed for 9 admin routes (including an unknown
  route) and 26 public routes, with no runtime errors, local asset HTTP failures,
  or non-read network requests. Login, logout and season filters also passed.
- Responsive browser checks covered 320, 360, 768 and 1440 pixel widths; desktop
  dashboard and mobile login/dashboard screenshots were visually reviewed.
- All 134 local imports resolved. All 39 existing public files/assets were
  unchanged. Package manifests and lockfile were unchanged. Diff and new-file
  whitespace checks passed; the 31 source/document/test changes remain unstaged.

Real organizer sessions, server-side role enforcement, registration storage and
review, atomic capacity/player validation, email delivery, uploads, CRUD,
publishing, account management and persistent settings require future backend
implementation. Follow [REGISTRATION.md](REGISTRATION.md) when adding those
operations. No fake save/delete success states, external integrations, production
secrets or new package dependencies were added. This phase does not deploy, commit
or push the application.
