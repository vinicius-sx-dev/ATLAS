import assert from "node:assert/strict";
import { test } from "node:test";
import { observeBkt } from "./bkt.ts";

const parameters = { initialMastery: 0.5, learn: 0.1, slip: 0.2, guess: 0.2 };

test("conditions on the first observation before applying learning", () => {
  assert.ok(Math.abs(observeBkt(null, true, parameters) - 0.82) < 1e-12);
  assert.ok(Math.abs(observeBkt(null, false, parameters) - 0.28) < 1e-12);
});

test("uses the current estimate when one exists, including zero", () => {
  assert.equal(observeBkt(0, true, parameters), 0.1);
  assert.equal(observeBkt(1, false, parameters), 1);
});

test("rejects invalid priors and impossible observations", () => {
  assert.throws(() => observeBkt(Number.NaN, true, parameters), RangeError);
  assert.throws(() => observeBkt(0, true, { ...parameters, guess: 0 }), RangeError);
});
