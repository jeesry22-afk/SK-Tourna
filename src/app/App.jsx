import { useEffect, useRef, useState } from "react";
import { DemoAuthProvider } from "../features/admin/DemoAuth.jsx";
import { adminRouteInfo } from "../features/admin/navigation.js";
import { organizerRouteInfo } from "../features/organizers/navigation.js";
import Route from "./routes.jsx";

export default function App() {
  const readRoute = () => window.location.hash.slice(1) || "/";
  const [route, setRoute] = useState(readRoute);
  const main = useRef(null);
  useEffect(() => {
    const navigate = () => {
      setRoute(readRoute());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);
  useEffect(() => {
    const admin = adminRouteInfo(route);
    const organizer = organizerRouteInfo(route);
    document.title = admin ? `${admin.label} | SK Manga Admin` : organizer ? `${organizer.label} | SK Manga Organizer` : `${route.startsWith("/tournaments") ? "Tournaments" : route.startsWith("/news") ? "News" : "Home"} | SK Manga`;
    main.current?.focus({ preventScroll: true });
  }, [route]);
  return (
    <DemoAuthProvider>
      <Route route={route} mainRef={main} />
    </DemoAuthProvider>
  );
}

