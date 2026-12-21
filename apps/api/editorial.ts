import {draftCoverage} from "../../packages/db/draft-coverage.ts";
import {contentAudit} from "../../packages/db/content-audit.ts";
import {validateQuestionLevel} from "./question-level.ts";
import type { Pool } from "pg";

export class EditorialConflict extends Error {}
export class EditorialDenied extends Error {}
type Actor = { id: string; role: string };
export type Kind = "lesson" | "open_question" | "resource" | "diagram" | "video" | "reading";
type Block = { kind: string; body: string; url?: string; rights?: string; points?: number };

const resourceFields=["description","external_link","resource_author","resource_edition","resource_language","resource_level","resource_access","resource_checked"];
const mediaFields=[...resourceFields,"media_license","media_locator","reference"];
export const mediaLicenses=["ORIGINAL","PUBLIC_DOMAIN","CC0-1.0","CC-BY-3.0","CC-BY-4.0","CC-BY-SA-3.0","CC-BY-SA-4.0","CC-BY-NC-SA-4.0","CC-BY-NC-SA-3.0","AUTHORIZED"];
const layouts: Record<Kind, string[]> = {
  lesson: ["theory", "formula", "example", "figure", "reference"],
  open_question: ["prompt", "rubric", "reference"],
  resource: resourceFields, diagram:mediaFields,video:mediaFields,reading:mediaFields,
};
export function isEditorialKind(kind:unknown):kind is Kind {return typeof kind==="string"&&Object.hasOwn(layouts,kind);}
const sourceKinds = ["figure", "reference", "external_link"];

export function isEditor(actor: Actor) {
  return actor.role === "editor" || actor.role === "reviewer" || actor.role === "admin";
}

function validateBlocks(kind: Kind, blocks: Block[]) {
  const layout = layouts[kind];
  const required = kind === "lesson" ? ["theory", "example", "reference"] : layout;
  if (!required || blocks.length > 30 || !required.every((type) => blocks.some((block) => block.kind === type))) {
    throw new RangeError("EDITORIAL_BLOCKS_REQUIRED");
  }
  for (const block of blocks) {
    if (!layout.includes(block.kind) || !block.body.trim() || block.body.length > 8000) throw new RangeError("INVALID_BLOCK");
    if (sourceKinds.includes(block.kind)) {
      const url = URL.parse(block.url ?? "");
      if (!url || url.protocol !== "https:" || url.username || url.password || url.href.length > 2048 ||
          !block.rights?.trim() || block.rights.length > 1000) throw new RangeError("INVALID_SOURCE");
    } else if (block.url || block.rights) throw new RangeError("INVALID_BLOCK_SOURCE");
    if (block.kind === "rubric") {
      if (!Number.isInteger(block.points) || block.points! < 1 || block.points! > 100) throw new RangeError("INVALID_RUBRIC_POINTS");
    } else if (block.points !== undefined) throw new RangeError("INVALID_BLOCK_POINTS");
  }
  if(["resource","diagram","video","reading"].includes(kind)){
    if(blocks.length!==layout.length||layout.some(k=>blocks.filter(b=>b.kind===k).length!==1))throw new RangeError("RESOURCE_METADATA_REQUIRED");
    if(kind!=="resource"&&!mediaLicenses.includes(blocks.find(b=>b.kind==="media_license")!.body))throw new RangeError("MEDIA_LICENSE_REQUIRED");
    const checked=blocks.find(b=>b.kind==="resource_checked")!.body;
    const at=new Date(checked+"T00:00:00Z");
    if(!/^\d{4}-\d{2}-\d{2}$/.test(checked)||!Number.isFinite(+at)||at.toISOString().slice(0,10)!==checked||checked>new Date().toISOString().slice(0,10))throw new RangeError("RESOURCE_CHECK_DATE_INVALID");
  }
  if (kind === "open_question" && blocks.filter((block) => block.kind === "rubric").reduce((sum, block) => sum + block.points!, 0) !== 100) {
    throw new RangeError("RUBRIC_MUST_TOTAL_100");
  }
}

type Entry = { id: string; kind: Kind; owner_id: string; skill_id: string; family: string | null; retired_at: Date | null; assessment_purpose:string };

export async function saveEditorial(pool: Pool, actor: Actor, input: {
  id?: string; kind: Kind; skill: string; family?: string; purpose?: string; title: string; blocks: Block[];level?:string;levelReason?:string;
}) {
  if (actor.role !== "editor" && actor.role !== "admin") throw new EditorialDenied();
  const title = input.title.trim();
  const family = input.family?.trim() || null;
  if (!title || title.length > 200 || (input.kind === "open_question") !== Boolean(family) ||
      (family && (family.length > 120 || !/^[a-z0-9-]+$/.test(family)))) throw new RangeError("INVALID_EDITORIAL_FIELDS");
  const purpose=input.purpose??"formative";
  if(!["formative","independent_reasoning","institutional_written"].includes(purpose)||(purpose!=="formative"&&input.kind!=="open_question"))throw new RangeError("INVALID_PURPOSE");
  validateBlocks(input.kind, input.blocks);
  const classification=validateQuestionLevel(input.level,input.levelReason);
  if(input.kind!=="open_question"&&classification.level!=="unclassified")throw new RangeError("INVALID_QUESTION_LEVEL");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    let entry: Entry | undefined;
    if (input.id) {
      ({ rows: [entry] } = await client.query<Entry>("SELECT * FROM editorial_entry WHERE id = $1 FOR UPDATE", [input.id]));
      if (!entry || entry.retired_at || (actor.role !== "admin" && entry.owner_id !== actor.id)) throw new EditorialDenied();
      if (entry.kind !== input.kind || entry.skill_id !== input.skill || entry.family !== family || entry.assessment_purpose!==purpose) throw new EditorialConflict("ENTRY_SCOPE_IMMUTABLE");
    } else {
      ({ rows: [entry] } = await client.query<Entry>(`
        INSERT INTO editorial_entry(owner_id,skill_id,kind,family,assessment_purpose) VALUES ($1,$2,$3,$4,$5) RETURNING *
      `, [actor.id, input.skill, input.kind, family,purpose]));
    }
    const { rows: [latest] } = await client.query<{ revision: number; state: string }>(`
      SELECT revision,state FROM editorial_revision WHERE entry_id = $1 ORDER BY revision DESC LIMIT 1
    `, [entry!.id]);
    if (latest?.state === "submitted") throw new EditorialConflict("REVISION_IN_REVIEW");
    const revision = latest?.state === "draft" ? latest.revision : (latest?.revision ?? 0) + 1;
    if (latest?.state === "draft") {
      await client.query("UPDATE editorial_revision SET title = $3,academic_level=$4,level_reason=$5 WHERE entry_id = $1 AND revision = $2", [entry!.id, revision, title,classification.level,classification.reason]);
      await client.query("DELETE FROM editorial_block WHERE entry_id = $1 AND revision = $2", [entry!.id, revision]);
    } else {
      await client.query("INSERT INTO editorial_revision(entry_id,revision,title,author_id,academic_level,level_reason) VALUES ($1,$2,$3,$4,$5,$6)", [entry!.id, revision, title, actor.id,classification.level,classification.reason]);
    }
    await client.query(`
      INSERT INTO editorial_block(entry_id,revision,position,kind,body,url,rights,points)
      SELECT $1,$2,(input.ordinality - 1)::int,input.kind,input.body,input.url,input.rights,input.points
      FROM ROWS FROM(jsonb_to_recordset($3::jsonb) AS (kind text,body text,url text,rights text,points integer))
      WITH ORDINALITY AS input(kind,body,url,rights,points,ordinality)
    `, [entry!.id, revision, JSON.stringify(input.blocks)]);
    await client.query("COMMIT");
    return { id: entry!.id, revision };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally { client.release(); }
}

export async function editorialAction(pool: Pool, actor: Actor, id: string, revision: number,
  action: "submit" | "publish" | "return" | "retire", note?: string) {
  if (!isEditor(actor)) throw new EditorialDenied();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows: [entry] } = await client.query<Entry>("SELECT * FROM editorial_entry WHERE id = $1 FOR UPDATE", [id]);
    if (!entry || entry.retired_at) throw new EditorialConflict("ENTRY_UNAVAILABLE");
    const { rows: [version] } = await client.query<{state:string;author_id:string}>(`
      SELECT state,author_id FROM editorial_revision WHERE entry_id = $1 AND revision = $2
    `, [id, revision]);
    if (!version) throw new EditorialConflict("REVISION_UNAVAILABLE");
    if (action === "submit" || action === "retire") {
      if ((actor.role !== "editor" && actor.role !== "admin") || (entry.owner_id !== actor.id && actor.role !== "admin")) {
        throw new EditorialDenied();
      }
    } else if ((actor.role !== "reviewer" && actor.role !== "admin") ||
        actor.id === version.author_id || actor.id === entry.owner_id) {
      throw new EditorialDenied();
    }
    if (action === "submit" && version.state === "draft") {
      await client.query("UPDATE editorial_revision SET state = 'submitted', submitted_at = now() WHERE entry_id = $1 AND revision = $2", [id, revision]);
    } else if (action === "publish" && version.state === "submitted") {
      await client.query("UPDATE editorial_revision SET state = 'superseded' WHERE entry_id = $1 AND state = 'published'", [id]);
      await client.query(`
        UPDATE editorial_revision SET state = 'published', published_at = now(), reviewer_id = $3 WHERE entry_id = $1 AND revision = $2
      `, [id, revision, actor.id]);
    } else if (action === "return" && version.state === "submitted" && note?.trim() && note.length <= 2000) {
      await client.query("UPDATE editorial_revision SET state = 'draft', submitted_at = NULL WHERE entry_id = $1 AND revision = $2", [id, revision]);
    } else if (action === "retire" && version.state === "published") {
      await client.query("UPDATE editorial_entry SET retired_at = now() WHERE id = $1", [id]);
    } else throw new EditorialConflict("INVALID_EDITORIAL_TRANSITION");
    await client.query("INSERT INTO editorial_action(entry_id,revision,actor_id,action,note,occurred_at) VALUES ($1,$2,$3,$4,$5,clock_timestamp())", [id, revision, actor.id, action, note ?? null]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally { client.release(); }
}

export const editorialStates = ["all", "draft", "returned", "submitted", "published", "retired"] as const;
type EditorialPage = {offset:number; limit:number; query:string; skillCode?:string; state?:string};

export async function listEditorial(pool: Pool, kind: Kind, actor?: Actor, page:EditorialPage={offset:0,limit:100,query:""}) {
  if (actor && !isEditor(actor)) throw new EditorialDenied();
  if (!Object.hasOwn(layouts, kind)) throw new RangeError("INVALID_EDITORIAL_KIND");
  const skillCode = page.skillCode?.trim() ?? "";
  const state = page.state ?? "all";
  if (skillCode.length > 160 || !editorialStates.some(value => value === state) || (!actor && state !== "all")) {
    throw new RangeError("INVALID_EDITORIAL_FILTER");
  }
  const { rows } = await pool.query(`
    SELECT e.id,e.kind,e.skill_id,e.family,e.assessment_purpose,e.retired_at,s.title AS skill,r.revision,r.title,r.state,r.academic_level,returned.note AS return_reason
    FROM editorial_entry e JOIN curriculum_skill s ON s.id = e.skill_id
    JOIN LATERAL (SELECT revision,title,state,academic_level,level_reason FROM editorial_revision WHERE entry_id = e.id
      AND ($2::text IS NOT NULL OR state = 'published') ORDER BY revision DESC LIMIT 1) r ON true
    LEFT JOIN editorial_material_return returned ON $2::text IS NOT NULL AND returned.entry_id=e.id AND returned.revision=r.revision
    WHERE e.kind = $1 AND ($2::text IS NOT NULL OR (
      e.retired_at IS NULL AND e.assessment_purpose='formative' AND NOT EXISTS(SELECT 1 FROM essay_theme WHERE entry_id=e.id AND revision=r.revision)
    ))
      AND ($2::text IS DISTINCT FROM 'editor' OR e.owner_id = $3)
    AND ($4='' OR strpos(lower(concat_ws(' ',r.title,s.title,s.code,e.family)),lower($4))>0)
    AND ($7='' OR lower(s.code)=lower($7))
    AND ($8='all' OR ($8='retired' AND e.retired_at IS NOT NULL) OR
      (e.retired_at IS NULL AND (r.state=$8 OR ($8='returned' AND returned.entry_id IS NOT NULL))))
    ORDER BY e.created_at DESC,e.id LIMIT $5 OFFSET $6
  `, [kind, actor?.role ?? null, actor?.id ?? null,page.query,page.limit+1,page.offset,skillCode,state]);
  const entries=rows.slice(0,page.limit);
  if(!actor)for(const entry of entries)delete entry.return_reason;
  return {entries,hasMore:rows.length>page.limit,offset:page.offset};
}

export async function readEditorial(pool: Pool, entryId: string, actor?: Actor, pinnedRevision?:number) {
  if (actor && !isEditor(actor) || pinnedRevision!==undefined&&!actor) throw new EditorialDenied();
  const { rows: [entry] } = await pool.query(`
    SELECT e.id,e.kind,e.skill_id,e.family,e.assessment_purpose,e.retired_at,r.revision,r.title,r.state,r.academic_level,CASE WHEN $2::text IS NOT NULL THEN r.level_reason ELSE NULL END AS level_reason,returned.note AS return_reason,
      (SELECT jsonb_agg(jsonb_build_object('kind',b.kind,'body',b.body,'url',b.url,'rights',b.rights,'points',b.points)
        ORDER BY b.position) FROM editorial_block b WHERE b.entry_id = e.id AND b.revision = r.revision
        AND ($2::text IS NOT NULL OR b.kind <> 'rubric')) AS blocks
    FROM editorial_entry e
    JOIN LATERAL (SELECT revision,title,state,academic_level,level_reason FROM editorial_revision WHERE entry_id = e.id
      AND ($2::text IS NOT NULL OR state = 'published') AND ($4::int IS NULL OR revision=$4) ORDER BY revision DESC LIMIT 1) r ON true
    LEFT JOIN editorial_material_return returned ON $2::text IS NOT NULL AND returned.entry_id=e.id AND returned.revision=r.revision
    WHERE e.id = $1 AND ($2::text IS NOT NULL OR (e.retired_at IS NULL AND e.assessment_purpose='formative'))
      AND ($2::text IS DISTINCT FROM 'editor' OR e.owner_id = $3)
  `, [entryId, actor?.role ?? null, actor?.id ?? null,pinnedRevision??null]);
  if(entry&&!actor)delete entry.return_reason;
  return entry ?? null;
}

export async function editorialCoverage(pool: Pool, actor: Actor) {
  if (!isEditor(actor)) throw new EditorialDenied();
  const { rows: [totals] } = await pool.query<{
    lessons: number; questions: number; question_families: number; resources: number; documented: number;
  }>(`
    WITH published AS (
      SELECT e.kind,e.family,r.entry_id,r.revision FROM editorial_entry e
      JOIN editorial_revision r ON r.entry_id = e.id AND r.state = 'published'
      WHERE e.retired_at IS NULL
    )
    SELECT count(*) FILTER (WHERE kind='lesson')::int AS lessons,
      count(*) FILTER (WHERE kind='open_question')::int AS questions,
      count(DISTINCT family) FILTER (WHERE kind='open_question')::int AS question_families,
      count(*) FILTER (WHERE kind='resource')::int AS resources,
      count(*) FILTER (WHERE EXISTS (
        SELECT 1 FROM editorial_block b WHERE b.entry_id = published.entry_id AND b.revision = published.revision
          AND b.url IS NOT NULL AND b.rights IS NOT NULL
      ))::int AS documented FROM published
  `);
  const { rows: subjects } = await pool.query(`
    SELECT s.subject,count(DISTINCT s.id)::int AS skills,
      count(r.entry_id) FILTER (WHERE e.kind='lesson')::int AS lessons,
      count(r.entry_id) FILTER (WHERE e.kind='open_question')::int AS questions
    FROM curriculum_skill s LEFT JOIN editorial_entry e ON e.skill_id = s.id AND e.retired_at IS NULL
    LEFT JOIN editorial_revision r ON r.entry_id = e.id AND r.state = 'published'
    GROUP BY s.subject ORDER BY s.subject
  `);
  const audit=await contentAudit(pool);
  return { totals, subjects,audit,candidates:await draftCoverage(pool) };
}


// An explicit human decision can only attest a complete, current corpus.
// Any publication, retirement or source correction changes the digest.
export async function reviewContentRelease(pool:Pool,actor:Actor,input:{snapshot:string;decision:string;rationale:string;confirmed:boolean}){
 if(!["reviewer","admin"].includes(actor.role))throw new EditorialDenied();
 if(!/^[a-f0-9]{64}$/.test(input.snapshot)||!["approve","revoke"].includes(input.decision)||input.rationale.trim().length<40||input.rationale.length>4000||!input.confirmed)throw new RangeError("INVALID_CORPUS_DECISION");
 const audit=await contentAudit(pool);
 if(audit.snapshotSha256!==input.snapshot)throw new EditorialConflict("CORPUS_SNAPSHOT_CHANGED");
 if(input.decision==="approve"&&!audit.eligibleForReview)throw new EditorialConflict("CORPUS_GATE_INCOMPLETE");
 if(input.decision==="revoke"&&audit.editorialDecision!=="approve")throw new EditorialConflict("CORPUS_NOT_APPROVED");
 // The decision binds the snapshot observed above. Concurrent publication
 // invalidates it on the next audit, even when the insert completes later.
 await pool.query("INSERT INTO content_release_review(snapshot_sha256,reviewer_id,decision,rationale) VALUES($1,$2,$3,$4)",[input.snapshot,actor.id,input.decision,input.rationale.trim()]);
 return contentAudit(pool);
}
