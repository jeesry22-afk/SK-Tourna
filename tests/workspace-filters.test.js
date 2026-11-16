import test from "node:test";
import assert from "node:assert/strict";
import { readWorkspaceFilters, workspaceFilterHash } from "../src/features/admin/useWorkspaceFilters.js";

test("workspace filters encode only allowed operational state and preserve other allowed filters", () => {
  const hash = workspaceFilterHash("#/admin/matches?game=mlbb-2026&date=2099-06-15", { status: "Needs review", email: "private@example.com", upcoming: "true" });
  const state = readWorkspaceFilters(hash);
  assert.equal(state.game, "mlbb-2026"); assert.equal(state.date, "2099-06-15");
  assert.equal(state.status, "Needs review"); assert.equal(state.upcoming, "true");
  assert(!hash.includes("private")); assert(hash.startsWith("#/admin/matches?"));
  const cleared = workspaceFilterHash(hash, { game: "", status: "", upcoming: "", date: "" });
  assert.equal(cleared, "#/admin/matches");
});

test("workspace filters preserve encoded IDs and discard unknown query fields on updates", () => {
  const hash = workspaceFilterHash("#/admin/registrations?password=secret", { game: "demo:one two", status: "Pending" });
  assert.equal(readWorkspaceFilters(hash).game, "demo:one two");
  assert(!hash.includes("secret")); assert.equal(readWorkspaceFilters("#/admin").status, "");
});
