import type { Pool } from "pg";
import { CurriculumError, orderCurriculum } from "../../packages/domain/curriculum.ts";

export async function createGoal(
  pool: Pool, userId: string, input: { matrixId: string; targetDate: string; skillIds: string[] },
): Promise<{ id: string; orderedSkillIds: string[] }> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ");
    const matrix = await client.query(
      "SELECT id FROM curriculum_matrix WHERE id = $1 AND published_at IS NOT NULL AND retired_at IS NULL FOR SHARE",
      [input.matrixId],
    );
    if (matrix.rowCount !== 1) throw new CurriculumError("OUTSIDE_MATRIX", input.matrixId);
    const { rows } = await client.query<{id: string; prerequisites: string[]}>(`
      SELECT membership.skill_id AS id, COALESCE(
        array_agg(edge.prerequisite_id ORDER BY edge.prerequisite_id)
          FILTER (WHERE edge.prerequisite_id IS NOT NULL), '{}'
      ) AS prerequisites
      FROM curriculum_matrix_skill AS membership
      LEFT JOIN curriculum_prerequisite AS edge USING (matrix_id, skill_id)
      WHERE membership.matrix_id = $1 GROUP BY membership.skill_id
    `, [input.matrixId]);
    const orderedSkillIds = orderCurriculum(rows.map(({ id, prerequisites }) => ({ id, prerequisiteIds: prerequisites })), input.skillIds);
    const { rows: [goal] } = await client.query<{id: string}>(`
      INSERT INTO student_goal (user_id, matrix_id, target_date) VALUES ($1, $2, $3) RETURNING id
    `, [userId, input.matrixId, input.targetDate]);
    await client.query(`
      INSERT INTO student_goal_skill (goal_id, matrix_id, skill_id)
      SELECT $1, $2, skill_id FROM unnest($3::uuid[]) AS skill(skill_id)
    `, [goal.id, input.matrixId, orderedSkillIds]);
    await client.query("COMMIT");
    return { id: goal.id, orderedSkillIds };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
