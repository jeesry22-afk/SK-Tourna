import { useEffect } from "react";
import AdminLayout from "../layouts/AdminLayout.jsx";
import { useDemoAuth } from "../features/admin/DemoAuth.jsx";
import { AdminPageHeading } from "../features/admin/ManagementUI.jsx";
import AdminLogin from "../pages/auth/AdminLogin.jsx";
import Dashboard from "../pages/admin/Dashboard.jsx";
import Tournaments from "../pages/admin/Tournaments.jsx";
import Seasons from "../pages/admin/Seasons.jsx";
import Registrations from "../pages/admin/Registrations.jsx";
import Teams from "../pages/admin/Teams.jsx";
import Matches from "../pages/admin/Matches.jsx";
import Highlights from "../pages/admin/Highlights.jsx";
import News from "../pages/admin/News.jsx";
import Settings from "../pages/admin/Settings.jsx";
import Organizers from "../pages/admin/Organizers.jsx";
import ErrorBoundary from "./ErrorBoundary.jsx";

const pages = {
  "/admin": Dashboard,
  "/admin/tournaments": Tournaments,
  "/admin/seasons": Seasons,
  "/admin/registrations": Registrations,
  "/admin/teams": Teams,
  "/admin/matches": Matches,
  "/admin/highlights": Highlights,
  "/admin/news": News,
  "/admin/settings": Settings,
  "/admin/organizers": Organizers,
};

function Redirect({ to }) {
  useEffect(() => { window.location.replace(`#${to}`); }, [to]);
  return <div className="admin-redirect" role="status">Opening workspace…</div>;
}

export default function AdminRoutes({ info, mainRef }) {
  const { authenticated } = useDemoAuth();
  if (info.area === "login") {
    return authenticated ? <Redirect to="/admin" /> : <AdminLogin mainRef={mainRef} />;
  }
  if (!authenticated) return <Redirect to="/admin-login" />;
  const Page = pages[info.path];
  return (
    <AdminLayout route={info.path} title={info.label} mainRef={mainRef}>
      <ErrorBoundary key={info.path}>
        {Page ? <Page /> : <><AdminPageHeading eyebrow="WORKSPACE" title="Page not found" description="This admin page is not available." /><a className="admin-button admin-button-primary" href="#/admin">Back to dashboard</a></>}
      </ErrorBoundary>
    </AdminLayout>
  );
}
