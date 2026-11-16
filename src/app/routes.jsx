import { categories } from "../features/tournaments/data.js";
import { seasonsFor } from "../features/season/data.js";
import { news } from "../features/news/data.js";
import Home from "../pages/public/Home.jsx";
import Tournaments from "../pages/public/Tournaments.jsx";
import Seasons from "../pages/public/Seasons.jsx";
import Season from "../pages/public/Season.jsx";
import RegistrationPage from "../pages/public/Registration.jsx";
import DemoRegistrations from "../pages/public/DemoRegistrations.jsx";
import DemoLineups from "../pages/public/DemoLineups.jsx";
import DemoSchedule from "../pages/public/DemoSchedule.jsx";
import DemoBracket from "../pages/public/DemoBracket.jsx";
import News from "../pages/public/News.jsx";
import Article from "../pages/public/Article.jsx";
import NotFound from "../pages/public/NotFound.jsx";
import PublicLayout from "../layouts/PublicLayout.jsx";
import { adminRouteInfo } from "../features/admin/navigation.js";
import { lazy, Suspense } from "react";
import { organizerRouteInfo } from "../features/organizers/navigation.js";
import ErrorBoundary from "./ErrorBoundary.jsx";

const AdminRoutes = lazy(() => import("./adminRoutes.jsx"));
const OrganizerRoutes = lazy(() => import("./organizerRoutes.jsx"));

function PublicRoute({ route }) {
  const segments = route.split("/").filter(Boolean);
  if (!segments.length) return <Home />;
  if(segments[0]==="bracket"&&segments.length===2){try{return <DemoBracket key={segments[1]} gameId={decodeURIComponent(segments[1])}/>;}catch{return <NotFound/>;}}
  if (segments[0] === "schedule" && segments.length === 2) {
    try { return <DemoSchedule key={segments[1]} gameId={decodeURIComponent(segments[1])} />; } catch { return <NotFound />; }
  }
  if (segments[0] === "lineups" && segments.length === 2) {
    try { return <DemoLineups key={segments[1]} gameId={decodeURIComponent(segments[1])} />; } catch { return <NotFound />; }
  }
  if (segments[0] === "registrations" && segments.length <= 2) {
    let gameId;
    try { gameId = segments[1] ? decodeURIComponent(segments[1]) : undefined; } catch { return <NotFound />; }
    return <DemoRegistrations key={gameId || "catalog"} gameId={gameId} />;
  }
  if (segments[0] === "tournaments") {
    if (segments.length === 1) return <Tournaments />;
    const category = categories.find((c) => c.id === segments[1]);
    if (!category) return <NotFound />;
    if (segments.length === 2) return <Seasons category={category} />;
    const season = seasonsFor(category).find((s) => s.id === segments[2]);
    if (season && segments.length === 4 && segments[3] === "register")
      return <RegistrationPage key={`${category.id}-${season.id}`} category={category} season={season} />;
    return season && segments.length === 3 ? (
      <Season category={category} season={season} />
    ) : (
      <NotFound />
    );
  }
  if (segments[0] === "news") {
    if (segments.length === 1) return <News />;
    const article = news.find((a) => a.id === segments[1]);
    return article && segments.length === 2 ? (
      <Article article={article} />
    ) : (
      <NotFound />
    );
  }
  return <NotFound />;
}

export default function Route({ route, mainRef }) {
  const admin = adminRouteInfo(route);
  if (admin) return <ErrorBoundary key={route}><Suspense fallback={<p role="status">Loading admin workspace…</p>}><AdminRoutes info={admin} mainRef={mainRef} /></Suspense></ErrorBoundary>;
  const organizer = organizerRouteInfo(route);
  if (organizer) return <ErrorBoundary key={route}><Suspense fallback={<p role="status">Loading organizer workspace…</p>}><OrganizerRoutes info={organizer} mainRef={mainRef} /></Suspense></ErrorBoundary>;
  return (
    <PublicLayout route={route} mainRef={mainRef}>
      <ErrorBoundary key={route}>
        <PublicRoute route={route} />
      </ErrorBoundary>
    </PublicLayout>
  );
}
