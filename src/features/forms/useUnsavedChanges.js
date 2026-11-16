import { useEffect, useRef } from "react";
import { registerUnsavedChanges } from "./unsavedChanges.js";

export function useUnsavedChanges(dirty, busy = false) {
  const state = useRef({ dirty, busy });
  state.current = { dirty, busy };
  useEffect(() => registerUnsavedChanges(() => state.current), []);
  useEffect(() => {
    if (!dirty && !busy) return;
    const warn = event => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, busy]);
  return () => !state.current.busy && (!state.current.dirty || window.confirm("Discard your unsaved changes?"));
}
