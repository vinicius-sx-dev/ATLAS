import assert from "node:assert/strict";
import { test } from "node:test";
import { sessionStatus } from "./study-calendar.ts";

test("calendar status follows review evidence and the learner civil day", () => {
  const now = new Date("2030-01-02T01:00:00Z");
  const session = {
    id: "fixture", title: "Review", revision: 1,
    start_at: new Date("2030-01-01T22:00:00Z"), end_at: new Date("2030-01-01T23:00:00Z"),
    done: 0, total: 2, cancelled_at: null,
  };
  assert.equal(sessionStatus(session, now, "UTC"), "MISSED");
  assert.equal(sessionStatus(session, now, "America/Sao_Paulo"), "TODAY_PENDING");
  assert.equal(sessionStatus(session, new Date("2029-12-31T18:00:00Z"), "UTC"), "FUTURE");
  assert.equal(sessionStatus({ ...session, done: 1 }, now, "UTC"), "PARTIAL");
  assert.equal(sessionStatus({ ...session, done: 2 }, now, "UTC"), "COMPLETE");
  assert.equal(sessionStatus({ ...session, cancelled_at: now }, now, "UTC"), "CANCELED");
});
