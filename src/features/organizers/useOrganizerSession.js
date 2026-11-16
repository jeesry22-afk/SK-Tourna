import { useCallback, useEffect, useRef, useState } from "react";
import { confirmUnsavedChanges } from "../forms/unsavedChanges.js";

export function useOrganizerSession(session, accounts, route) {
  const [state, setState] = useState({ loading: true, user: null, error: "" });
  const revision = useRef(0);
  const resume = useCallback(async () => {
    const current = ++revision.current;
    setState(current => current.user ? current : { loading: true, user: null, error: "" });
    try {
      const user = await session.resume();
      if (current === revision.current) setState({ loading: false, user, error: "" });
    } catch (error) {
      if (current === revision.current) setState({ loading: false, user: null, error: error.message });
    }
  }, [session]);
  useEffect(() => {
    resume();
    const refresh = () => resume();
    const visible = () => { if (document.visibilityState === "visible") resume(); };
    const unsubscribe = accounts.subscribe(refresh);
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", refresh);
    document.addEventListener("visibilitychange", visible);
    return () => {
      revision.current++; unsubscribe();
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", refresh);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [route, accounts, resume]);
  const login = async (username, password) => {
    const current = ++revision.current;
    try {
      const user = await session.login(username, password);
      if (current === revision.current) setState({ loading: false, user, error: "" });
      return "";
    } catch (error) { return error.message; }
  };
  const logout = () => {
    if (!confirmUnsavedChanges()) return;
    revision.current++; session.logout();
    setState({ loading: false, user: null, error: "" });
  };
  return { ...state, login, logout, retry: resume };
}
