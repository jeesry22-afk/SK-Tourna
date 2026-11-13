import { useCallback, useEffect, useRef, useState } from "react";

export function useRegistrationData(service, games, load) {
  const [state, setState] = useState({ loading: true, data: null, error: "" });
  const revision = useRef(0);
  const refresh = useCallback(async () => {
    const current = ++revision.current;
    try {
      const data = await load();
      if (current === revision.current) setState({ loading: false, data, error: "" });
    } catch (error) { if (current === revision.current) setState({ loading: false, data: null, error: error.message }); }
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
  return { ...state, refresh };
}
