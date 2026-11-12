import { useEffect, useRef, useState } from "react";
import PublicLayout from "../layouts/PublicLayout.jsx";
import ErrorBoundary from "./ErrorBoundary.jsx";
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
    document.title = `${route.startsWith("/tournaments") ? "Tournaments" : route.startsWith("/news") ? "News" : "Home"} | SK Manga`;
    main.current?.focus({ preventScroll: true });
  }, [route]);
  return (
    <PublicLayout route={route} mainRef={main}>
      <ErrorBoundary key={route}>
        <Route route={route} />
      </ErrorBoundary>
    </PublicLayout>
  );
}

