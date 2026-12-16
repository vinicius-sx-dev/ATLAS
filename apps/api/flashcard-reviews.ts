import type { Pool } from "pg";
import { memoryPolicyVersion, scheduleMemoryReview, type MemoryRating, type MemoryCard } from "../../packages/domain/memory.ts";

export class ReviewConflict extends Error {}

type ReviewResult = { flashcardId: string; version: number; dueAt: Date; policyVersion: string };

export async function recordReview(
  pool: Pool, userId: string, input: { flashcardId: string; requestId: string; rating: MemoryRating },
): Promise<ReviewResult> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const account = await client.query("SELECT id FROM atlas_user WHERE id = $1 AND verified_at IS NOT NULL FOR UPDATE", [userId]);
    if (account.rowCount !== 1) throw new ReviewConflict("REVIEW_UNAVAILABLE");
    const { rows: [replayed] } = await client.query<ReviewResult & { rating: MemoryRating }>(`
      SELECT flashcard_id AS "flashcardId", review_version AS version, due_at AS "dueAt", policy_version AS "policyVersion", rating
      FROM flashcard_review_event WHERE user_id = $1 AND request_id = $2
    `, [userId, input.requestId]);
    if (replayed) {
      if (replayed.flashcardId !== input.flashcardId || replayed.rating !== input.rating) {
        throw new ReviewConflict("REQUEST_ID_REUSED");
      }
      await client.query("COMMIT");
      const { rating: _rating, ...saved } = replayed;
      return saved;
    }
    const allowed = await client.query(`
      SELECT flashcard.id FROM flashcard WHERE id = $2 AND published_at IS NOT NULL AND retired_at IS NULL
      AND EXISTS (
        SELECT 1 FROM student_goal JOIN student_goal_skill ON student_goal_skill.goal_id = student_goal.id
        WHERE student_goal.user_id = $1 AND student_goal_skill.skill_id = flashcard.skill_id
      ) FOR SHARE
    `, [userId, input.flashcardId]);
    if (allowed.rowCount !== 1) throw new ReviewConflict("REVIEW_UNAVAILABLE");
    const { rows: [memory] } = await client.query<{
      version: number; policy_version: string; card_state: MemoryCard; desired_retention: string;
    }>(`
      SELECT version, policy_version, card_state, desired_retention
      FROM learner_flashcard_memory WHERE user_id = $1 AND flashcard_id = $2
    `, [userId, input.flashcardId]);
    if (memory && memory.policy_version !== memoryPolicyVersion) throw new ReviewConflict("POLICY_MIGRATION_REQUIRED");
    const { rows: [{ reviewed_at: now }] } = await client.query<{ reviewed_at: Date }>("SELECT clock_timestamp() AS reviewed_at");
    const result = scheduleMemoryReview(memory?.card_state ?? null, input.rating, now, Number(memory?.desired_retention ?? 0.9));
    const version = (memory?.version ?? 0) + 1;
    await client.query(`
      INSERT INTO learner_flashcard_memory
        (user_id, flashcard_id, version, policy_version, desired_retention, due_at, last_review_at, card_state)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      ON CONFLICT (user_id, flashcard_id) DO UPDATE
      SET version = excluded.version, due_at = excluded.due_at,
          last_review_at = excluded.last_review_at, card_state = excluded.card_state
    `, [userId, input.flashcardId, version, result.policyVersion, result.desiredRetention, result.card.due, now, result.card]);
    await client.query(`
      INSERT INTO flashcard_review_event
        (user_id, flashcard_id, request_id, review_version, occurred_at, rating, policy_version, due_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    `, [userId, input.flashcardId, input.requestId, version, now, input.rating, result.policyVersion, result.card.due]);
    await client.query("COMMIT");
    return { flashcardId: input.flashcardId, version, dueAt: result.card.due, policyVersion: result.policyVersion };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
