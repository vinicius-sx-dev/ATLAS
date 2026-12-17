import type { Pool } from "pg";
import { orderCurriculum,curriculumModules } from "../../packages/domain/curriculum.ts";
import { EditorialConflict, EditorialDenied, isEditor } from "./editorial.ts";

type Staff = { id: string; role: string };
type Definition = {
  objective: string; edition: string; phase: string;
  source: { url: string; title: string; publisher: string; edition: string; rights: string };
  skills: { id: string; locator: string; prerequisites: string[]; moduleLabel?:string;reasoningRequired?:boolean }[];
};

export async function draftMatrix(pool: Pool, actor: Staff, definition: Definition) {
  if (actor.role !== "editor" && actor.role !== "admin") throw new EditorialDenied();
  const { objective, edition, phase, source, skills } = definition;
  if (![objective, edition, phase, source.title, source.publisher, source.edition, source.rights].every(
    (field) => field.trim() && field.length <= 300,
  ) || !skills.length || skills.length > 150 || skills.some((value) => !value.locator.trim() || value.locator.length > 300 || (value.moduleLabel?.length??0)>120)) {
    throw new RangeError("INVALID_MATRIX");
  }
  const url = URL.parse(source.url);
  if (!url || url.protocol !== "https:" || url.username || url.password || url.href.length > 2048) {
    throw new RangeError("INVALID_MATRIX_SOURCE");
  }
  orderCurriculum(skills.map(({ id, prerequisites }) => ({ id, prerequisiteIds: prerequisites })), skills.map(({ id }) => id));
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [JSON.stringify([objective, edition, phase])]);
    const supplied = await client.query<{id:string;subject:string;title:string}>("SELECT id,subject,title FROM curriculum_skill WHERE id = ANY($1::uuid[])", [skills.map(({ id }) => id)]);
    if (supplied.rowCount !== skills.length) throw new EditorialConflict("SKILL_UNAVAILABLE");
    curriculumModules(skills.map(s=>({...supplied.rows.find(r=>r.id===s.id)!,moduleLabel:s.moduleLabel?.trim()||null,prerequisiteIds:s.prerequisites})));
    await client.query(`
      INSERT INTO curriculum_source(url,title,publisher,consulted_on,edition_label,rights_note)
      VALUES ($1,$2,$3,current_date,$4,$5) ON CONFLICT (url,edition_label) DO NOTHING
    `, [url.href, source.title, source.publisher, source.edition, source.rights]);
    const { rows: [savedSource] } = await client.query<{ id: string }>(`
      SELECT id FROM curriculum_source WHERE url = $1 AND edition_label = $2 AND title = $3 AND publisher = $4 AND rights_note = $5
    `, [url.href, source.edition, source.title, source.publisher, source.rights]);
    if (!savedSource) throw new EditorialConflict("SOURCE_METADATA_CONFLICT");
    const { rows: [matrix] } = await client.query<{ id: string; version: number }>(`
      INSERT INTO curriculum_matrix(objective,edition,phase,version,source_id)
      SELECT $1,$2,$3,coalesce(max(version),0)+1,$4 FROM curriculum_matrix
      WHERE objective=$1 AND edition=$2 AND phase=$3 RETURNING id,version
    `, [objective, edition, phase, savedSource.id]);
    await client.query("INSERT INTO curriculum_matrix_editorial(matrix_id,author_id) VALUES ($1,$2)", [matrix.id, actor.id]);
    for (const skill of skills) {
      await client.query("INSERT INTO curriculum_matrix_skill(matrix_id,skill_id,source_locator,module_label,reasoning_required) VALUES ($1,$2,$3,$4,$5)", [matrix.id, skill.id, skill.locator,skill.moduleLabel?.trim()||null,skill.reasoningRequired??false]);
    }
    for (const skill of skills) {
      await client.query(`
        INSERT INTO curriculum_prerequisite(matrix_id,skill_id,prerequisite_id)
        SELECT $1,$2,id FROM unnest($3::uuid[]) AS dependency(id)
      `, [matrix.id, skill.id, [...new Set(skill.prerequisites)]]);
    }
    await client.query("COMMIT");
    return matrix;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally { client.release(); }
}

export async function listMatrixEditorial(pool: Pool, actor: Staff) {
  if (!isEditor(actor)) throw new EditorialDenied();
  const { rows } = await pool.query(`
    SELECT m.id,m.objective,m.edition,m.phase,m.version,w.state,
      source.url AS source_url,source.title AS source_title,source.edition_label AS source_edition,
      source.rights_note AS rights,
      (SELECT jsonb_agg(jsonb_build_object('code',s.code,'title',s.title,'subject',s.subject,'locator',ms.source_locator,'module',ms.module_label,'reasoningRequired',ms.reasoning_required,
        'prerequisites',(SELECT COALESCE(jsonb_agg(p.code ORDER BY p.code),'[]'::jsonb) FROM curriculum_prerequisite e
          JOIN curriculum_skill p ON p.id=e.prerequisite_id WHERE e.matrix_id=m.id AND e.skill_id=s.id)) ORDER BY s.code)
       FROM curriculum_matrix_skill ms JOIN curriculum_skill s ON s.id=ms.skill_id WHERE ms.matrix_id=m.id) AS skills
    FROM curriculum_matrix m JOIN curriculum_matrix_editorial w ON w.matrix_id=m.id
    JOIN curriculum_source source ON source.id=m.source_id
    WHERE $1 <> 'editor' OR w.author_id=$2 ORDER BY m.objective,m.edition,m.phase,m.version DESC LIMIT 150
  `, [actor.role, actor.id]);
  return rows;
}

export async function matrixAction(pool: Pool, actor: Staff, id: string, action: "submit" | "publish" | "retire") {
  if (!isEditor(actor)) throw new EditorialDenied();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows: [row] } = await client.query<{
      objective: string; edition: string; phase: string; version: number;
    }>("SELECT objective,edition,phase,version FROM curriculum_matrix WHERE id = $1", [id]);
    if (!row) throw new EditorialConflict("MATRIX_UNAVAILABLE");
    await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [JSON.stringify([row.objective,row.edition,row.phase])]);
    const { rows: [workflow] } = await client.query<{author_id:string;state:string}>(
      "SELECT author_id,state FROM curriculum_matrix_editorial WHERE matrix_id = $1 FOR UPDATE", [id],
    );
    if (!workflow) throw new EditorialConflict("MATRIX_UNAVAILABLE");
    if (action === "publish") {
      if (!["reviewer", "admin"].includes(actor.role) || actor.id === workflow.author_id) throw new EditorialDenied();
      if (workflow.state !== "submitted") throw new EditorialConflict("INVALID_MATRIX_TRANSITION");
      const newer = await client.query(`
        SELECT id FROM curriculum_matrix WHERE objective=$1 AND edition=$2 AND phase=$3 AND version>$4 AND published_at IS NOT NULL
      `, [row.objective,row.edition,row.phase,row.version]);
      if (newer.rowCount) throw new EditorialConflict("NEWER_MATRIX_ALREADY_PUBLISHED");
      const { rows: retired } = await client.query<{id:string}>(`
        UPDATE curriculum_matrix SET retired_at=now() WHERE objective=$1 AND edition=$2 AND phase=$3 AND version<$4
          AND published_at IS NOT NULL AND retired_at IS NULL RETURNING id
      `, [row.objective,row.edition,row.phase,row.version]);
      await client.query("UPDATE curriculum_matrix_editorial SET state='retired',updated_at=now() WHERE matrix_id=ANY($1::uuid[])", [retired.map(({id}) => id)]);
      await client.query("UPDATE curriculum_matrix SET published_at=now() WHERE id=$1", [id]);
      await client.query("UPDATE curriculum_matrix_editorial SET state='published',reviewer_id=$2,updated_at=now() WHERE matrix_id=$1", [id,actor.id]);
    } else {
      if ((actor.role !== "editor" && actor.role !== "admin") ||
          (actor.role !== "admin" && actor.id !== workflow.author_id)) throw new EditorialDenied();
      if (action === "submit" && workflow.state === "draft") {
        await client.query("UPDATE curriculum_matrix_editorial SET state='submitted',updated_at=now() WHERE matrix_id=$1", [id]);
      } else if (action === "retire" && workflow.state === "published") {
        await client.query("UPDATE curriculum_matrix_editorial SET state='retired',updated_at=now() WHERE matrix_id=$1", [id]);
        await client.query("UPDATE curriculum_matrix SET retired_at=now() WHERE id=$1", [id]);
      } else throw new EditorialConflict("INVALID_MATRIX_TRANSITION");
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally { client.release(); }
}
