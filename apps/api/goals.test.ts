import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { Pool } from "pg";
import { createGoal } from "./goals.ts";
import { recordReview } from "./flashcard-reviews.ts";

import { changeStudySession, createStudySession, listStudySessions, updateStudyTimer } from "./study-calendar.ts";

const connectionString = process.env.ATLAS_TEST_DATABASE_URL;
test("rejects cross-matrix skills atomically and enrolls in prerequisites in order", { skip: !connectionString }, async () => {
  const pool = new Pool({ connectionString });
  const user = randomUUID();
  const source = randomUUID();
  const matrix = randomUUID();
  const base = randomUUID();
  const advanced = randomUUID();
  const outside = randomUUID();
  const flashcard = randomUUID();
  const unavailableFlashcard = randomUUID();
  const secondCard = randomUUID();
  try {
    await pool.query("INSERT INTO atlas_user(id, email, password_hash, verified_at) VALUES ($1, $2, 'unused-test', now())", [user, user + "@example.test"]);
    await pool.query(`
      INSERT INTO curriculum_source(id, url, title, publisher, consulted_on, edition_label, rights_note)
      VALUES ($1, 'https://example.test', 'Test fixture', 'Test fixture', current_date, $2, 'Test fixture')
    `, [source, source]);
    await pool.query(`
      INSERT INTO curriculum_matrix(id, objective, edition, phase, version, source_id, published_at)
      VALUES ($1, 'TEST_ONLY', $2, 'test', 1, $3, now())
    `, [matrix, matrix, source]);
    await pool.query(`
      INSERT INTO curriculum_skill(id, code, subject, title)
      SELECT id, id::text, 'Test fixture', 'Test fixture' FROM unnest($1::uuid[]) AS skill(id)
    `, [[base, advanced, outside]]);
    await pool.query(`
      INSERT INTO curriculum_matrix_skill(matrix_id, skill_id, source_locator)
      VALUES ($1, $2, 'Test fixture'), ($1, $3, 'Test fixture')
    `, [matrix, base, advanced]);
    await assert.rejects(pool.query(`
      INSERT INTO curriculum_prerequisite(matrix_id, skill_id, prerequisite_id) VALUES ($1, $2, $3)
    `, [matrix, advanced, outside]), { code: "23503" });
    await pool.query(`
      INSERT INTO curriculum_prerequisite(matrix_id, skill_id, prerequisite_id) VALUES ($1, $2, $3)
    `, [matrix, advanced, base]);
    await assert.rejects(
      createGoal(pool, user, { matrixId: matrix, targetDate: "2030-01-01", skillIds: [outside] }),
      { code: "OUTSIDE_MATRIX" },
    );
    assert.equal((await pool.query("SELECT id FROM student_goal WHERE user_id = $1", [user])).rowCount, 0);
    const goal = await createGoal(pool, user, { matrixId: matrix, targetDate: "2030-01-01", skillIds: [advanced] });
    assert.deepEqual(goal.orderedSkillIds, [base, advanced]);
    assert.equal((await pool.query("SELECT skill_id FROM student_goal_skill WHERE goal_id = $1", [goal.id])).rowCount, 2);
    await pool.query(`
      INSERT INTO flashcard(id, skill_id, source_id, prompt, answer, published_at)
      VALUES ($1, $2, $3, 'Fixture question', 'Fixture answer', now()),
             ($4, $5, $3, 'Other fixture question', 'Fixture answer', now()),
             ($6, $7, $3, 'Second fixture question', 'Fixture answer', now())
    `, [flashcard, advanced, source, unavailableFlashcard, outside, secondCard, base]);
    await assert.rejects(recordReview(pool, user, { flashcardId: unavailableFlashcard, requestId: randomUUID(), rating: "good" }),
      { message: "REVIEW_UNAVAILABLE" });
    const input = { flashcardId: flashcard, requestId: randomUUID(), rating: "good" } as const;
    const [first, replayed] = await Promise.all([recordReview(pool, user, input), recordReview(pool, user, input)]);
    assert.deepEqual(first, replayed);
    assert.equal(first.version, 1);
    await assert.rejects(recordReview(pool, user, { ...input, rating: "hard" }), { message: "REQUEST_ID_REUSED" });
    const second = await recordReview(pool, user, { ...input, requestId: randomUUID(), rating: "again" });
    assert.equal(second.version, 2);
    assert.equal((await pool.query("SELECT request_id FROM flashcard_review_event WHERE user_id = $1", [user])).rowCount, 2);
    const date = (day: number, hour: number) => new Date(Date.UTC(2030, 0, day, hour));
    const template = { goalId: goal.id, title: "Revisão", flashcardIds: [flashcard, secondCard] };
    const firstSlot = await createStudySession(pool, user, { ...template, start: date(1, 10), end: date(1, 11) });
    const otherSlot = await createStudySession(pool, user, { ...template, start: date(2, 14), end: date(2, 15) });
    await assert.rejects(createStudySession(pool, user, { ...template, start: date(1, 10), end: date(1, 12) }),
      { message: "SESSION_OVERLAP" });
    const resized = await changeStudySession(pool, user, {
      kind: "move", id: firstSlot.id, revision: 1, start: date(1, 10), end: new Date("2030-01-01T10:45:00Z"),
    }, false);
    assert.equal(resized[0].end.toISOString(), "2030-01-01T10:45:00.000Z");
    const swap = { kind: "swap", id: firstSlot.id, revision: 2, otherId: otherSlot.id, otherRevision: 1 } as const;
    const preview = await changeStudySession(pool, user, swap, true);
    assert.equal(preview[0].start.toISOString(), date(2, 14).toISOString());
    let scheduled = await listStudySessions(pool, user, "2030-01-01", "2030-01-07", "UTC");
    assert.equal(scheduled[0].id, firstSlot.id);
    assert.ok(scheduled.every((item) => item.state === "FUTURE"));
    const timer = await updateStudyTimer(pool, user, firstSlot.id, "start");
    assert.equal(timer.active, true);
    await assert.rejects(updateStudyTimer(pool, user, otherSlot.id, "start"), {message: "OTHER_TIMER_ACTIVE"});
    const heartbeat = await updateStudyTimer(pool, user, firstSlot.id, "heartbeat", timer.revision);
    const repeated = await updateStudyTimer(pool, user, firstSlot.id, "heartbeat", timer.revision);
    assert.deepEqual(heartbeat, repeated);
    await pool.query("UPDATE study_session_timer SET last_seen_at = now() - interval '31 seconds' WHERE session_id = $1", [firstSlot.id]);
    const expired = await updateStudyTimer(pool, user, firstSlot.id, "heartbeat", heartbeat.revision);
    assert.equal(expired.active, false);
    assert.equal(expired.verifiedMs, heartbeat.verifiedMs);
    const started = await updateStudyTimer(pool, user, otherSlot.id, "start");
    assert.equal((await updateStudyTimer(pool, user, otherSlot.id, "pause", started.revision)).active, false);

    await changeStudySession(pool, user, swap, false);
    await assert.rejects(changeStudySession(pool, user, swap, false), { message: "SESSION_MISSING_STALE_OR_STARTED" });
    await changeStudySession(pool, user, { kind: "cancel", id: otherSlot.id, revision: 2 }, false);
    await recordReview(pool, user, { flashcardId: flashcard, requestId: randomUUID(), rating: "good", sessionId: firstSlot.id });
    scheduled = await listStudySessions(pool, user, "2030-01-01", "2030-01-07", "UTC");
    assert.equal(scheduled.find(({ id }) => id === firstSlot.id)?.state, "PARTIAL");
    assert.equal(scheduled.find(({ id }) => id === otherSlot.id)?.state, "CANCELED");
    await recordReview(pool, user, { flashcardId: secondCard, requestId: randomUUID(), rating: "good", sessionId: firstSlot.id });
    scheduled = await listStudySessions(pool, user, "2030-01-01", "2030-01-07", "UTC");
    assert.equal(scheduled.find(({ id }) => id === firstSlot.id)?.state, "COMPLETE");
    assert.equal((await pool.query("SELECT id FROM study_calendar_change WHERE session_id = ANY($1::uuid[])", [[firstSlot.id, otherSlot.id]])).rowCount, 4);


  } finally {
    await pool.query("DELETE FROM atlas_user WHERE id = $1", [user]);
    await pool.query("DELETE FROM flashcard WHERE id = ANY($1::uuid[])", [[flashcard, unavailableFlashcard, secondCard]]);
    await pool.query("DELETE FROM curriculum_prerequisite WHERE matrix_id = $1", [matrix]);
    await pool.query("DELETE FROM curriculum_matrix_skill WHERE matrix_id = $1", [matrix]);
    await pool.query("DELETE FROM curriculum_matrix WHERE id = $1", [matrix]);
    await pool.query("DELETE FROM curriculum_source WHERE id = $1", [source]);
    await pool.query("DELETE FROM curriculum_skill WHERE id = ANY($1::uuid[])", [[base, advanced, outside]]);
    await pool.end();
  }
});
