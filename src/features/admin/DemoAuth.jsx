import { createContext, useContext, useState } from "react";
import { endDemoSession, readDemoSession, startDemoSession, validateDemoCredentials } from "./session.js";
import { confirmUnsavedChanges } from "../forms/unsavedChanges.js";

const DemoAuthContext = createContext(null);

export function DemoAuthProvider({ children }) {
  const [authenticated, setAuthenticated] = useState(readDemoSession);
  const login = (username, password) => {
    const issue = validateDemoCredentials(username, password) || startDemoSession();
    if (!issue) setAuthenticated(true);
    return issue;
  };
  const logout = () => {
    if (!confirmUnsavedChanges()) return;
    endDemoSession();
    setAuthenticated(false);
  };
  return (
    <DemoAuthContext.Provider value={{ authenticated, login, logout }}>
      {children}
    </DemoAuthContext.Provider>
  );
}

export const useDemoAuth = () => useContext(DemoAuthContext);
