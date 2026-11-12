import test from "node:test";
import assert from "node:assert/strict";
import { registrationFor, validateRegistration } from "../src/features/registrations/registration.js";

const valid = () => ({
  email: "demo@gmail.com",
  teamName: "Demo team",
  category: "mlbb",
  minPlayers: 5,
  maxPlayers: 6,
  players: Array.from({ length: 5 }, (_, i) => ({
    name: `Sample ${i}`,
    gameId: `id${i}`,
    zone: "123",
    birthDate: "",
  })),
});
test("registration requires an explicitly open competition status", () => {
  for (const status of ["Starting", "In progress", "Completed", "Coming soon", undefined]) {
    assert.equal(registrationFor({ category: "mlbb", year: "2026", status }).state, "closed");
  }
  assert.equal(registrationFor({ category: "mlbb", year: "2026", status: "Registration open" }).state, "open");
});
test("registration samples distinguish free, paid, full and historical seasons", () => {
  assert.equal(
    registrationFor({ category: "mlbb", year: "2026" }).mode,
    "free",
  );
  assert.equal(
    registrationFor({ category: "basketball", year: "2026" }).mode,
    "paid",
  );
  assert.equal(
    registrationFor({ category: "valorant", year: "2026", status: "Registration open" }).state,
    "full",
  );
  assert.equal(
    registrationFor({ category: "mlbb", year: "2025" }).state,
    "closed",
  );
});
test("registration checks Gmail, roster bounds and duplicate in-game IDs", () => {
  assert.equal(validateRegistration(valid()), "");
  assert.match(
    validateRegistration({ ...valid(), email: "demo@example.org" }),
    /Gmail/,
  );
  assert.match(
    validateRegistration({ ...valid(), players: valid().players.slice(1) }),
    /5 to 6/,
  );
  const duplicate = valid();
  duplicate.players[1].gameId = " ID0 ";
  assert.match(validateRegistration(duplicate), /unique/);
  duplicate.players[1].zone = "456";
  assert.equal(validateRegistration(duplicate), "");
  duplicate.category = "codm";
  assert.match(validateRegistration(duplicate), /unique/);
  const missingZone = valid();
  missingZone.players[0].zone = "";
  assert.match(validateRegistration(missingZone), /server or zone/);
});
