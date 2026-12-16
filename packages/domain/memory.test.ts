import assert from "node:assert/strict";
import { test } from "node:test";
import { scheduleMemoryReview } from "./memory.ts";

test("matches the pinned FSRS-6 initial Good reference vector", () => {
  const first = scheduleMemoryReview(null, "good", new Date("2026-01-01T00:00:00Z"));
  assert.equal(first.policyVersion, "fsrs6-ts5.4.2-atlas1");
  assert.equal(first.card.stability, 2.3065);
  assert.equal(first.card.difficulty, 2.11810397);
  assert.equal(first.card.due.toISOString(), "2026-01-04T00:00:00.000Z");
  assert.equal(first.card.reps, 1);
});

test("replays deterministically and reacts differently to retention outcomes", () => {
  const first = scheduleMemoryReview(null, "good", new Date("2026-01-01T00:00:00Z"));
  const now = first.card.due;
  const good = scheduleMemoryReview(first.card, "good", now);
  const lapse = scheduleMemoryReview(first.card, "again", now);
  assert.deepEqual(good, scheduleMemoryReview(first.card, "good", now));
  assert.ok(lapse.card.due < good.card.due);
  assert.equal(lapse.card.lapses, 1);
  assert.equal(good.card.reps, 2);
  assert.throws(() => scheduleMemoryReview(first.card, "good", new Date("2026-01-01T00:00:00Z")), RangeError);
  assert.throws(() => scheduleMemoryReview(null, "good", now, 1.01), RangeError);
});
