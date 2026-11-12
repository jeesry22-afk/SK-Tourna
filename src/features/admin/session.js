// Development-only UI simulation. These public values grant no server access.
export const DEMO_SESSION_KEY = "sk-tourna:admin-demo-session";
const SESSION_VALUE = "active";

export function validateDemoCredentials(username, password) {
  if (!username.trim() || !password) return "Enter your username and password.";
  if (username.trim() !== "admin" || password !== "admin123") {
    return "Incorrect username or password. Please try again.";
  }
  return "";
}

export function readDemoSession(storage) {
  try {
    return (storage ?? window.sessionStorage).getItem(DEMO_SESSION_KEY) === SESSION_VALUE;
  } catch {
    return false;
  }
}

export function startDemoSession(storage) {
  try {
    (storage ?? window.sessionStorage).setItem(DEMO_SESSION_KEY, SESSION_VALUE);
    return "";
  } catch {
    return "Session storage is unavailable. Allow session storage to use this demo.";
  }
}

export function endDemoSession(storage) {
  try {
    (storage ?? window.sessionStorage).removeItem(DEMO_SESSION_KEY);
  } catch {
    // The provider still ends the in-memory session if browser storage is blocked.
  }
}
