import type { Pool } from "pg";
import { AttemptConflict } from "./open-attempts.ts";

import {essayPolicies,type EssayPolicy} from "./essay-policy.ts";
export const enemCompetencies=essayPolicies["enem-2025-v1"].competencies;

export async function registerEssayTheme(pool: Pool, reviewer: string, entry: string, revision: number, policy:EssayPolicy="enem-2025-v1") {
  const result = await pool.query(`
    INSERT INTO essay_theme(entry_id,revision,rubric_version,registered_by)
    SELECT e.id,r.revision,$4,$3 FROM editorial_entry e
    JOIN editorial_revision r ON r.entry_id=e.id AND r.revision=$2
    WHERE e.id=$1 AND e.kind='open_question' AND e.assessment_purpose='formative' AND e.retired_at IS NULL AND r.state='published'
      AND r.author_id IS DISTINCT FROM $3 AND e.owner_id IS DISTINCT FROM $3
      AND (SELECT count(*)=5 AND bool_and(points=20) FROM editorial_block
        WHERE entry_id=e.id AND revision=r.revision AND kind='rubric')
      AND EXISTS(SELECT 1 FROM editorial_block WHERE entry_id=e.id AND revision=r.revision AND kind='reference'
        AND ($4='enem-2025-v1' AND url LIKE $5 || '%' OR $4 IN ('ita-2027-atlas1','ita-2027-atlas2','enem-2026-v1') AND url=$5))
      AND ($4<>'enem-2026-v1' OR (SELECT array_agg(lower(trim(split_part(body,':',1))) ORDER BY position)=ARRAY['registro formal','tema','argumentação','coesão','intervenção'] FROM editorial_block WHERE entry_id=e.id AND revision=r.revision AND kind='rubric'))
      AND ($4<>'ita-2027-atlas2' OR (
        SELECT array_agg(lower(trim(split_part(body,':',1))) ORDER BY position)=ARRAY['tema','tipo textual','coerência','coesão','modalidade']
        FROM editorial_block WHERE entry_id=e.id AND revision=r.revision AND kind='rubric'
      ))
    ON CONFLICT DO NOTHING
  `, [entry,revision,reviewer,policy,essayPolicies[policy].sourcePrefix]);
  if (!result.rowCount) throw new AttemptConflict("ESSAY_THEME_NOT_ELIGIBLE");
}

export async function essayThemes(pool: Pool) {
  const { rows } = await pool.query(`
    SELECT t.entry_id,t.revision,r.title,t.rubric_version,
      (SELECT string_agg(b.body,E'\\n\\n' ORDER BY b.position)
        FROM editorial_block b WHERE b.entry_id=t.entry_id AND b.revision=t.revision AND b.kind='prompt') AS prompt
    FROM essay_theme t JOIN editorial_entry e ON e.id=t.entry_id
    JOIN editorial_revision r ON r.entry_id=e.id AND r.revision=t.revision
    WHERE e.retired_at IS NULL AND r.state='published' ORDER BY t.created_at DESC,t.entry_id LIMIT 100
  `);
  return rows;
}

export async function createEssayAttempt(pool: Pool, user: string, entry: string, revision: number,
  text: string, rewriteOf?: string) {
  if (!text.trim() || text.length > 12000) throw new RangeError("INVALID_ESSAY_TEXT");
  const { rows: [attempt] } = await pool.query<{id:string}>(`
    WITH allowed AS (
      SELECT t.entry_id,t.revision FROM essay_theme t JOIN editorial_entry e ON e.id=t.entry_id
      JOIN editorial_revision r ON r.entry_id=e.id AND r.revision=t.revision
      WHERE t.entry_id=$2 AND t.revision=$3 AND (
        ($5::uuid IS NULL AND e.retired_at IS NULL AND r.state='published') OR EXISTS (
          SELECT 1 FROM essay_attempt earlier JOIN open_attempt a ON a.id=earlier.attempt_id
          WHERE earlier.attempt_id=$5 AND earlier.entry_id=t.entry_id AND earlier.revision=t.revision
            AND a.owner_id=$1 AND a.state='graded'
        )
      )
    ), created AS (
      INSERT INTO open_attempt(owner_id,entry_id,question_revision,transcript,state)
      SELECT $1,entry_id,revision,$4,'ready' FROM allowed RETURNING id,entry_id,question_revision
    ) INSERT INTO essay_attempt(attempt_id,entry_id,revision,rewrite_of)
    SELECT id,entry_id,question_revision,$5 FROM created RETURNING attempt_id AS id
  `,[user,entry,revision,text.trim(),rewriteOf ?? null]);
  if (!attempt) throw new AttemptConflict("ESSAY_THEME_OR_REWRITE_UNAVAILABLE");
  return attempt;
}

export async function essayHistory(pool: Pool, user: string) {
  const { rows } = await pool.query(`
    SELECT a.id,a.entry_id,a.question_revision,a.created_at,a.state,a.score,r.title,t.rewrite_of,theme.rubric_version,
      EXISTS (
        SELECT 1 FROM essay_attempt prior JOIN open_attempt o ON o.id=prior.attempt_id
        WHERE o.owner_id=a.owner_id AND o.entry_id=a.entry_id AND (o.created_at,o.id)<(a.created_at,a.id)
      ) AS repeated_theme,
      (SELECT jsonb_agg(m.score ORDER BY m.criterion) FROM open_attempt_mark m
        WHERE m.attempt_id=a.id AND m.version=a.assessment_version) AS competencies
    FROM essay_attempt t JOIN open_attempt a ON a.id=t.attempt_id
    JOIN essay_theme theme ON theme.entry_id=t.entry_id AND theme.revision=t.revision
    JOIN editorial_revision r ON r.entry_id=a.entry_id AND r.revision=a.question_revision
    WHERE a.owner_id=$1 ORDER BY a.created_at DESC,a.id DESC LIMIT 120
  `,[user]);
  return rows;
}

export async function essayPractices(pool:Pool,user:string){
 return (await pool.query(`SELECT p.id,p.attempt_id,p.assessment_version,p.criterion,p.response,p.created_at
   FROM essay_practice_response p JOIN open_attempt a ON a.id=p.attempt_id WHERE a.owner_id=$1 ORDER BY p.created_at DESC,p.id LIMIT 120`,[user])).rows;
}
export async function saveEssayPractice(pool:Pool,user:string,attempt:string,version:number,criterion:number,response:string){
 if(!response.trim()||response.length>4000||!Number.isInteger(version)||version<1||!Number.isInteger(criterion)||criterion<0)throw new RangeError("INVALID_PRACTICE_RESPONSE");
 const result=await pool.query(`INSERT INTO essay_practice_response(attempt_id,assessment_version,criterion,response)
   SELECT a.id,m.version,m.criterion,$5 FROM open_attempt a JOIN essay_attempt e ON e.attempt_id=a.id
   JOIN open_attempt_mark m ON m.attempt_id=a.id AND m.version=a.assessment_version
   WHERE a.id=$1 AND a.owner_id=$2 AND a.state='graded' AND m.version=$3 AND m.criterion=$4 AND m.score<20 RETURNING id`,[attempt,user,version,criterion,response.trim()]);
 if(!result.rowCount)throw new AttemptConflict("PRACTICE_UNAVAILABLE");
 return result.rows[0];
}
