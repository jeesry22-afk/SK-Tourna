import { useEffect, useRef, useState } from "react";
import { DemoAuthProvider } from "../features/admin/DemoAuth.jsx";
import { adminRouteInfo } from "../features/admin/navigation.js";
import { organizerRouteInfo } from "../features/organizers/navigation.js";
import Route from "./routes.jsx";
import { confirmUnsavedChanges } from "../features/forms/unsavedChanges.js";

export default function App() {
  const readRoute = () => (window.location.hash.slice(1) || "/").split("?")[0];
  const [route, setRoute] = useState(readRoute);
  const main = useRef(null);
  useEffect(() => {
    let currentHash = window.location.hash;
    let currentIndex = Number.isInteger(history.state?.tournaIndex) ? history.state.tournaIndex : 0;
    let approvedHash = null, restoring = false;
    history.replaceState({ ...history.state, tournaIndex: currentIndex }, "");
    const click = event => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest?.("a[href]");
      if (!link || link.target && link.target !== "_self" || link.hasAttribute("download")) return;
      const target = new URL(link.href, window.location.href);
      if (target.hash && !target.hash.startsWith("#/")) {
        const element = document.getElementById(target.hash.slice(1));
        if (element) { event.preventDefault(); element.focus(); element.scrollIntoView(); return; }
      }
      if (!target.hash) return;
      if (target.origin !== location.origin || target.pathname !== location.pathname || target.search !== location.search || target.hash === currentHash) return;
      if (!confirmUnsavedChanges()) { event.preventDefault(); event.stopPropagation(); }
      else approvedHash = target.hash;
    };
    const navigate = () => {
      if (restoring) { restoring = false; return; }
      const nextHash = window.location.hash;
      if (nextHash === currentHash) { setRoute(readRoute()); return; }
      const targetIndex = history.state?.tournaIndex;
      const accepted = approvedHash === nextHash || confirmUnsavedChanges();
      approvedHash = null;
      if (!accepted) {
        if (targetIndex === currentIndex) {
          history.replaceState({ ...history.state, tournaIndex: currentIndex }, "", `${location.pathname}${location.search}${currentHash}`);
          return;
        }
        // Undo a rejected Back/Forward or programmatic hash change without replacing its history entry.
        restoring = true;
        history.go(Number.isInteger(targetIndex) ? currentIndex - targetIndex : -1);
        return;
      }
      currentIndex = Number.isInteger(targetIndex) ? targetIndex : currentIndex + 1;
      history.replaceState({ ...history.state, tournaIndex: currentIndex }, "");
      const pathChanged = (currentHash.slice(1) || "/").split("?")[0] !== readRoute();
      currentHash = nextHash;
      setRoute(readRoute());
      if (pathChanged) window.scrollTo({ top: 0 });
      window.dispatchEvent(new Event("workspace-navigation"));
    };
    const approved = event => { approvedHash = event.detail; };
    document.addEventListener("click", click, true);
    window.addEventListener("workspace-navigation-approved", approved);
    window.addEventListener("hashchange", navigate);
    return () => { document.removeEventListener("click", click, true); window.removeEventListener("workspace-navigation-approved", approved); window.removeEventListener("hashchange", navigate); };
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

