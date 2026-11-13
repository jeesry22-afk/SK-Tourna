import test from "node:test";
import assert from "node:assert/strict";
import { seasonStatus } from "../src/features/season/season-status.js";

test("season ribbons distinguish coming soon, starting and completed", () => {
  assert.deepEqual(seasonStatus("Coming soon"), {
    label: "Coming soon",
    tone: "coming-soon",
  });
  assert.deepEqual(seasonStatus("Upcoming"), {
    label: "Coming soon",
    tone: "coming-soon",
  });
  assert.deepEqual(seasonStatus("In progress"), {
    label: "Starting",
    tone: "starting",
  });
  assert.deepEqual(seasonStatus("Completed"), {
    label: "Completed",
    tone: "completed",
  });
  assert.deepEqual(seasonStatus("Awaiting approval"), {
    label: "Awaiting approval",
    tone: "unannounced",
  });
});
