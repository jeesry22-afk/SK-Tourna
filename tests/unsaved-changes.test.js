import test from "node:test";
import assert from "node:assert/strict";
import { registerUnsavedChanges, confirmUnsavedChanges } from "../src/features/forms/unsavedChanges.js";

test("clean forms do not prompt; dirty rejection keeps guard and acceptance permits discard", () => {
  let state = { dirty: false, busy: false }, prompts = 0;
  const remove = registerUnsavedChanges(() => state);
  const reject = () => { prompts++; return false; };
  try {
    assert.equal(confirmUnsavedChanges(reject), true);
    state = { dirty: true, busy: false };
    assert.equal(confirmUnsavedChanges(reject), false);
    assert.equal(confirmUnsavedChanges(reject), false);
    assert.equal(prompts, 2);
    assert.equal(confirmUnsavedChanges(() => true), true);
  } finally { remove(); }
  assert.equal(confirmUnsavedChanges(reject), true);
});

test("pending saves cannot be interrupted even if confirmation would accept", () => {
  const remove = registerUnsavedChanges(() => ({ dirty: false, busy: true }));
  try { assert.equal(confirmUnsavedChanges(() => true), false); }
  finally { remove(); }
});
