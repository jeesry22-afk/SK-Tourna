import { useCallback, useEffect, useRef, useState } from "react";

export function useRegistrationData(service, games, load) {
  const [state, setState] = useState({ load: null, loading: true, data: null, error: "" });
  const revision = useRef(0);
  const refresh = useCallback(async () => {
    const current = ++revision.current;
    try {
      const data = await load();
      if (current === revision.current) setState({ load, loading: false, data, error: "" });
    } catch (error) { if (current === revision.current) setState({ load, loading: false, data: null, error: error.message }); }
  }, [load]);
  useEffect(() => {
    refresh(); const stop = service.subscribe(refresh), stopGames = games.subscribe(refresh);
    const visible = () => { if (document.visibilityState === "visible") refresh(); };
    window.addEventListener("storage", refresh); window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", visible);
    return () => {
      revision.current++; stop(); stopGames(); window.removeEventListener("storage", refresh); window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [service, games, refresh]);
  // A new selection must never render rows or errors from the previous selection.
  // Refreshes with the same reader keep visible data and active forms mounted.
  return state.load === load ? { ...state, refresh } : { loading: true, data: null, error: "", refresh };
}
