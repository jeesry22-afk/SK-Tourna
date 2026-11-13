import test from "node:test";
import assert from "node:assert/strict";
import { DEMO_SESSION_KEY, endDemoSession, readDemoSession, startDemoSession, validateDemoCredentials } from "../src/features/admin/session.js";
import { adminRouteInfo } from "../src/features/admin/navigation.js";

const memoryStorage = () => {
  const values = new Map();
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key), values };
};

test("demo login requires the supplied development credentials and validates missing fields", () => {
  assert.match(validateDemoCredentials("", ""), /Enter your username and password/);
  assert.match(validateDemoCredentials("   ", "admin123"), /Enter/);
  assert.match(validateDemoCredentials("admin", "wrong"), /Incorrect/);
  assert.match(validateDemoCredentials("Admin", "admin123"), /Incorrect/);
  assert.match(validateDemoCredentials("admin", "admin123 "), /Incorrect/);
  assert.equal(validateDemoCredentials(" admin ", "admin123"), "");
});

test("demo sessions store only a marker, persist through reads, and clear on logout", () => {
  const storage = memoryStorage();
  storage.setItem("other-app-data", "keep");
  assert.equal(readDemoSession(storage), false);
  assert.equal(startDemoSession(storage), "");
  assert.equal(readDemoSession(storage), true);
  assert.equal(storage.getItem(DEMO_SESSION_KEY), "active");
  assert.equal([...storage.values.values()].includes("admin123"), false);
  endDemoSession(storage);
  assert.equal(readDemoSession(storage), false);
  assert.equal(storage.getItem("other-app-data"), "keep");
});

test("missing and malformed demo markers do not authenticate", () => {
  const storage = memoryStorage();
  for (const value of ["", "true", "admin", '{"authenticated":true}']) {
    storage.setItem(DEMO_SESSION_KEY, value);
    assert.equal(readDemoSession(storage), false);
  }
});

test("blocked browser storage fails closed and reports a usable login error", () => {
  const storage = {
    getItem() { throw new Error("Blocked"); },
    setItem() { throw new Error("Blocked"); },
    removeItem() { throw new Error("Blocked"); },
  };
  assert.equal(readDemoSession(storage), false);
  assert.match(startDemoSession(storage), /Session storage is unavailable/);
  assert.doesNotThrow(() => endDemoSession(storage));
});

test("admin route classification respects exact namespace boundaries", () => {
  assert.equal(adminRouteInfo("/admin/").path, "/admin");
  assert.equal(adminRouteInfo("/admin/seasons").label, "Seasons");
  assert.equal(adminRouteInfo("/admin/unknown").label, "Page not found");
  assert.equal(adminRouteInfo("/admin-login").area, "login");
  for (const route of ["/", "/administrator", "/admin-login-extra", "/admin-login/extra", "/news"]) {
    assert.equal(adminRouteInfo(route), null);
  }
});
