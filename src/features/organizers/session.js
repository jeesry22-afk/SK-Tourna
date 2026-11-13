import { DemoStorageError } from "../../services/demoData.js";

export const ORGANIZER_SESSION_KEY = "sk-tourna:organizer-demo-session";

export function createOrganizerSession(accounts, getStorage = () => window.sessionStorage) {
  let ended = false;
  const unavailable = cause => new DemoStorageError("SESSION_UNAVAILABLE", "Session storage is unavailable. Allow session storage to use organizer demo login.", cause);
  function logout() {
    ended = true;
    try { getStorage().removeItem(ORGANIZER_SESSION_KEY); } catch { /* End in-memory access even when browser storage is blocked. */ }
  }
  return {
    async login(username, password) {
      const account = await accounts.authenticate(username, password);
      try { getStorage().setItem(ORGANIZER_SESSION_KEY, JSON.stringify({ role: "organizer", id: account.id })); }
      catch (cause) { throw unavailable(cause); }
      ended = false;
      return account;
    },
    async resume() {
      if (ended) return null;
      let raw;
      try { raw = getStorage().getItem(ORGANIZER_SESSION_KEY); } catch (cause) { throw unavailable(cause); }
      if (raw === null) return null;
      let marker;
      try { marker = JSON.parse(raw); } catch { logout(); return null; }
      if (!marker || Object.keys(marker).sort().join() !== "id,role" || marker.role !== "organizer" || typeof marker.id !== "string" || !marker.id) {
        logout(); return null;
      }
      try {
        const account = await accounts.get(marker.id);
        if (!account.active) { logout(); return null; }
        return account;
      } catch (error) {
        if (error.code === "NOT_FOUND") { logout(); return null; }
        throw error;
      }
    },
    logout,
  };
}
