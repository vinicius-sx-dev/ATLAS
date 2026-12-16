import assert from "node:assert/strict";
import { test } from "node:test";
import { orderCurriculum } from "./curriculum.ts";

test("adds each prerequisite before its dependents exactly once", () => {
  assert.deepEqual(orderCurriculum([
    { id: "a", prerequisiteIds: [] },
    { id: "b", prerequisiteIds: ["a"] },
    { id: "c", prerequisiteIds: ["b", "a"] },
  ], ["c", "b"]), ["a", "b", "c"]);
});

test("rejects selection and dependencies outside the supplied matrix", () => {
  assert.throws(() => orderCurriculum([], ["outside"]), { code: "OUTSIDE_MATRIX" });
  assert.throws(() => orderCurriculum([{ id: "a", prerequisiteIds: ["outside"] }], ["a"]), { code: "OUTSIDE_MATRIX" });
});

test("rejects cycles and duplicate IDs", () => {
  assert.throws(() => orderCurriculum([
    { id: "a", prerequisiteIds: ["b"] },
    { id: "b", prerequisiteIds: ["a"] },
  ], ["a"]), { code: "PREREQUISITE_CYCLE" });
  assert.throws(() => orderCurriculum([
    { id: "a", prerequisiteIds: [] },
    { id: "a", prerequisiteIds: [] },
  ], ["a"]), { code: "DUPLICATE_TOPIC" });
});
