import { useEffect } from "react";
import { organizerAccounts, organizerSession } from "./organizerServices.js";
import { useOrganizerSession } from "../features/organizers/useOrganizerSession.js";
import OrganizerLogin from "../pages/auth/OrganizerLogin.jsx";
import OrganizerDashboard from "../pages/organizer/Dashboard.jsx";
import OrganizerLayout from "../layouts/OrganizerLayout.jsx";
import { AdminPageHeading } from "../features/admin/ManagementUI.jsx";
import ErrorBoundary from "./ErrorBoundary.jsx";
import { tournamentGames } from "./gameServices.js";
import GameDetails from "../pages/organizer/GameDetails.jsx";

function Redirect({ to }) {
  useEffect(() => { window.location.replace(`#${to}`); }, [to]);
  return <div className="admin-redirect" role="status">Opening organizer demo…</div>;
}

export default function OrganizerRoutes({ info, mainRef }) {
  const { loading, user, error, login, logout, retry } = useOrganizerSession(organizerSession, organizerAccounts, info.path);
  useEffect(() => { if (!loading) mainRef.current?.focus({ preventScroll: true }); }, [loading, info.path, mainRef]);
  if (loading) return <div className="admin-redirect" role="status">Checking organizer demo session…</div>;
  if (error) return <main className="admin-redirect" ref={mainRef} tabIndex={-1}><section className="organizer-session-error"><h1>Organizer session unavailable</h1><p className="admin-form-error" role="alert">{error}</p><button className="admin-button admin-button-primary" onClick={retry}>Retry session check</button><a className="admin-button admin-button-secondary" href="#/">Public website</a></section></main>;
  if (info.area === "login") return user ? <Redirect to="/organizer" /> : <OrganizerLogin mainRef={mainRef} login={login} />;
  if (!user) return <Redirect to="/organizer-login" />;
  return (
    <OrganizerLayout mainRef={mainRef} logout={logout}>
      <ErrorBoundary key={info.path}>
        {info.path === "/organizer" ? <OrganizerDashboard user={user} games={tournamentGames} /> : info.gameId ? <GameDetails user={user} games={tournamentGames} gameId={info.gameId} /> : <><AdminPageHeading eyebrow="ORGANIZER DEMO" title="Page not found" description="This organizer page is not available." /><a className="admin-button admin-button-primary" href="#/organizer">Back to organizer dashboard</a></>}
      </ErrorBoundary>
    </OrganizerLayout>
  );
}
