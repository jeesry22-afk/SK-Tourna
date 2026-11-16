import { useEffect, useState } from "react";

export function useAssignedGames(games, organizerId, gameId) {
  const key = `${organizerId}:${gameId || ""}`;
  const [state, setState] = useState({ key, loading: true, data: null, error: "" });
  useEffect(() => {
    let alive = true, revision = 0;
    const load = async () => {
      const current = ++revision;
      setState(current => current.key === key && current.data ? current : { key, loading: true, data: null, error: "" });
      try {
        const data = gameId ? await games.getAssigned(organizerId, gameId) : await games.forOrganizer(organizerId);
        if (alive && current === revision) setState({ key, loading: false, data, error: "" });
      } catch (error) { if (alive && current === revision) setState({ key, loading: false, data: null, error: error.message }); }
    };
    load(); const stop = games.subscribe(load);
    // A valid unchanged session does not necessarily remount its game view.
    const refresh = () => load();
    const visible = () => { if (document.visibilityState === "visible") load(); };
    window.addEventListener("storage", refresh); window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", visible);
    return () => {
      alive = false; stop(); window.removeEventListener("storage", refresh); window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [games, organizerId, gameId, key]);
  return state.key === key ? state : { loading: true, data: null, error: "" };
}
