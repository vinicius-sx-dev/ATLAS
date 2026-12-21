import {projectPublishedManifest} from "./content-manifest.ts";
import {createHash} from "node:crypto";
import {contentGateBlockers} from "../domain/content-gate.ts";
import type {Pool,PoolClient} from "pg";
import {composeTimedExam,type Quota,type ExamCandidate} from "../domain/exam.ts";
import {supportsAssessmentForm} from "../domain/assessment-form.ts";

// This is an engineering audit, never an assertion of scientific accuracy or
// independent human review. No question text or key is returned in the report.
type Item={id:string;skill_id:string;family:string;prompt:string;format:string;purpose:string|null;difficulty:number|null;dimension:string|null;source_ok:boolean;academic_level?:string;level_reason?:string};
export function normalizePrompt(text:string){
 return text.normalize("NFKC").toLocaleLowerCase("pt-BR").replace(/\s+/g," ").trim();
}
export function distinctGroups(items:Item[]){
 const parent=items.map((_,i)=>i);
 const root=(i:number):number=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;};
 const merge=(a:number,b:number)=>{parent[root(a)]=root(b);};
 const seenFamily=new Map<string,number>(),seenPrompt=new Map<string,number>(),variants=new Map<string,string[]>();
 const duplicates:string[][]=[];
 items.forEach((item,i)=>{
  const prompt=normalizePrompt(item.prompt),previous=seenPrompt.get(prompt),family=seenFamily.get(item.family);
  if(previous!==undefined){merge(previous,i);duplicates.push([items[previous].id,item.id]);}else seenPrompt.set(prompt,i);
  if(family!==undefined)merge(family,i);else seenFamily.set(item.family,i);
  const structure=prompt.replace(/\d+(?:[.,]\d+)*/g,"#");
  const bucket=variants.get(structure)??[];bucket.push(item.id);variants.set(structure,bucket);
 });
 const groups=new Map<number,Item[]>();items.forEach((item,i)=>{const key=root(i),g=groups.get(key)??[];g.push(item);groups.set(key,g);});
 return {groups:[...groups.values()],duplicates,possibleNumericVariants:[...variants.values()].filter(ids=>ids.length>1)};
}

// Shared snapshot calculation: the student sees the same minimum-pool
// policy as the editorial audit, without hashing or returning the corpus.
async function readPublishedCoverage(c:PoolClient){
  const {rows:items}=await c.query<Item>(`
    SELECT d.id,d.skill_id,d.family,d.prompt,'objective' AS format,d.purpose,d.difficulty,d.dimension,d.academic_level,d.level_reason,
      d.reviewer_id IS NOT NULL AND d.reviewer_id<>d.author_id AND d.solution IS NOT NULL AND
      d.source_url !~* '^https://([^/]*\\.)?(example\\.(com|org|net|test)|localhost)([:/]|$)' AND
      d.rights !~* '(unknown|desconhecid|fixture|lorem ipsum)' AS source_ok
    FROM diagnostic_item d WHERE d.published_at IS NOT NULL AND NOT EXISTS(SELECT 1 FROM objective_item_retirement q WHERE q.item_id=d.id)
    UNION ALL
    SELECT e.id,e.skill_id,e.family,
      (SELECT string_agg(b.body,' ' ORDER BY b.position) FROM editorial_block b WHERE b.entry_id=e.id AND b.revision=r.revision AND b.kind='prompt'),
      'open',e.assessment_purpose,NULL,NULL,r.academic_level,r.level_reason,
      r.reviewer_id IS NOT NULL AND r.author_id IS NOT NULL AND r.reviewer_id<>r.author_id
      AND EXISTS(SELECT 1 FROM editorial_block b WHERE b.entry_id=e.id AND b.revision=r.revision AND b.kind='reference'
        AND b.url !~* '^https://([^/]*\\.)?(example\\.(com|org|net|test)|localhost)([:/]|$)' AND b.rights !~* '(unknown|desconhecid|fixture|lorem ipsum)')
    FROM editorial_entry e JOIN editorial_revision r ON r.entry_id=e.id AND r.state='published'
    WHERE e.kind='open_question' AND e.retired_at IS NULL
    AND NOT EXISTS(SELECT 1 FROM essay_theme t WHERE t.entry_id=e.id AND t.revision=r.revision)
    ORDER BY id`);
  const eligible=items.filter(i=>i.source_ok&&i.prompt?.trim()&&!/lorem ipsum/i.test(i.prompt));
  const normalized=distinctGroups(eligible);
  const {rows:lessons}=await c.query<{id:string;skill_id:string;characters:number;source_ok:boolean}>(`
    SELECT e.id,e.skill_id,coalesce(sum(length(b.body)) FILTER(WHERE b.kind IN('theory','example')),0)::int characters,
      r.reviewer_id IS NOT NULL AND r.author_id IS NOT NULL AND r.reviewer_id<>r.author_id
      AND bool_and(b.url IS NULL OR (b.url !~* '^https://([^/]*\\.)?(example\\.(com|org|net|test)|localhost)([:/]|$)' AND b.rights !~* '(unknown|desconhecid|fixture|lorem ipsum)'))
      AND NOT bool_or(b.body ~* 'lorem ipsum') AS source_ok
    FROM editorial_entry e JOIN editorial_revision r ON r.entry_id=e.id AND r.state='published'
    JOIN editorial_block b ON b.entry_id=e.id AND b.revision=r.revision
    WHERE e.kind='lesson' AND e.retired_at IS NULL GROUP BY e.id,r.revision,r.reviewer_id,r.author_id`);
  const {rows:skills}=await c.query<{id:string;code:string;title:string;subject:string}>(`SELECT DISTINCT s.id,s.code,s.title,s.subject FROM curriculum_skill s JOIN curriculum_matrix_skill ms ON ms.skill_id=s.id JOIN curriculum_matrix m ON m.id=ms.matrix_id JOIN curriculum_matrix_editorial me ON me.matrix_id=m.id JOIN curriculum_source src ON src.id=m.source_id WHERE m.published_at IS NOT NULL AND m.retired_at IS NULL AND me.state='published' AND me.author_id IS NOT NULL AND me.reviewer_id IS NOT NULL AND me.author_id<>me.reviewer_id AND src.url !~* '^https://([^/]*\\.)?(example\\.(com|org|net|test)|localhost)([:/]|$)' ORDER BY s.subject,s.code`);
  const {rows:matrixMembership}=await c.query<{id:string;objective:string;edition:string;phase:string;skill_id:string;reasoning_required:boolean}>(`
    SELECT m.id,m.objective,m.edition,m.phase,ms.skill_id,ms.reasoning_required FROM curriculum_matrix m JOIN curriculum_matrix_skill ms ON ms.matrix_id=m.id JOIN curriculum_matrix_editorial me ON me.matrix_id=m.id JOIN curriculum_source src ON src.id=m.source_id
    WHERE m.published_at IS NOT NULL AND m.retired_at IS NULL AND me.state='published' AND me.author_id IS NOT NULL AND me.reviewer_id IS NOT NULL AND me.author_id<>me.reviewer_id AND src.url !~* '^https://([^/]*\\.)?(example\\.(com|org|net|test)|localhost)([:/]|$)' ORDER BY m.objective,m.edition,m.phase,ms.skill_id`);
  const usableLessons=lessons.filter(l=>l.source_ok);
  const validGroups=normalized.groups.filter(group=>new Set(group.map(i=>i.purpose??i.format)).size===1);
  const perSkill=skills.map(s=>{
   const purposes=["diagnostic","practice","module_check","proficiency","retention"] as const;
   const counts=Object.fromEntries(purposes.map(p=>[p,validGroups.filter(group=>group.some(i=>i.skill_id===s.id&&i.purpose===p)).length])) as Record<typeof purposes[number],number>;
   // Counts alone cannot support a form: require the actual selector's
   // two application items per difficulty and two transfer items (one advanced).
   // Ambiguous metadata within a family cannot count as two independent slots.
   const operationalGroups=validGroups.filter(g=>g.every(i=>i.format==="objective"&&i.skill_id===s.id&&i.dimension===g[0].dimension&&i.difficulty===g[0].difficulty));
   const deficits=purposes.filter(p=>p==="diagnostic"?counts[p]<1:!supportsAssessmentForm(operationalGroups.filter(g=>g[0].purpose===p).map(g=>g[0]))) as string[];
   const written=validGroups.filter(group=>group.every(i=>i.format==="open"&&i.purpose==="independent_reasoning")&&group.some(i=>i.skill_id===s.id)).length;
   // At least one unseen written family for the module and another for
   // final proficiency. More are necessary to support failed retakes.
   const reasoningRequired=matrixMembership.some(m=>m.skill_id===s.id&&m.reasoning_required);
   if(reasoningRequired&&written<2)deficits.push("independent_reasoning");
   return {...s,lessons:usableLessons.filter(l=>l.skill_id===s.id).length,questionPools:{...counts,independent_reasoning:written},reasoningRequired,deficits};
  });
  const matrices=Array.from(new Set(matrixMembership.map(m=>m.id))).map(id=>{
   const rows=matrixMembership.filter(m=>m.id===id),members=new Set(rows.map(m=>m.skill_id));
   const eligibleSkills=perSkill.filter(s=>members.has(s.id));
   return {id,objective:rows[0].objective,edition:rows[0].edition,phase:rows[0].phase,skills:members.size,
    skillsWithLesson:eligibleSkills.filter(s=>s.lessons>0).length,skillsWithOperationalPools:eligibleSkills.filter(s=>s.deficits.every(deficit=>deficit==="independent_reasoning"&&!rows.some(r=>r.skill_id===s.id&&r.reasoning_required))).length,
    reasoningRequiredSkills:rows.filter(r=>r.reasoning_required).length,
    skillsWithIndependentWrittenPool:eligibleSkills.filter(s=>rows.some(r=>r.skill_id===s.id&&r.reasoning_required)&&s.questionPools.independent_reasoning>=2).length,
    independentQuestionGroups:normalized.groups.filter(g=>g.some(i=>members.has(i.skill_id))).length};
  });
  return {items,eligible,normalized,usableLessons,skills,matrixMembership,perSkill,matrices};
}

export async function matrixStudentCoverage(pool:Pool,matrixId:string){
 const c=await pool.connect();
 try{
  await c.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  const {rows:members}=await c.query<{id:string;subject:string;title:string;reasoning_required:boolean}>(`SELECT s.id,s.subject,s.title,ms.reasoning_required
    FROM curriculum_matrix_skill ms JOIN curriculum_skill s ON s.id=ms.skill_id
    JOIN curriculum_matrix m ON m.id=ms.matrix_id WHERE m.id=$1 AND m.published_at IS NOT NULL AND m.retired_at IS NULL
    ORDER BY s.subject,s.title`,[matrixId]);
  if(!members.length){await c.query("COMMIT");return {skills:[],coverage:{total:0,withMinimum:0,verifiedMatrix:false}};}
  const {matrices,perSkill}=await readPublishedCoverage(c);
  const verifiedMatrix=matrices.some(m=>m.id===matrixId);
  const byId=new Map(perSkill.map(s=>[s.id,s]));
  const skills=members.map(({id,subject,title,reasoning_required})=>{
   const evidence=verifiedMatrix?byId.get(id):undefined;
   const deficits=evidence?[...evidence.deficits.filter(d=>d!=="independent_reasoning"||reasoning_required),...(evidence.lessons>0?[]:["lesson"])]:["unverified_matrix"];
   return {id,subject,title,coverage:{minimumAvailable:deficits.length===0,deficits,lessons:evidence?.lessons??0,questionPools:evidence?.questionPools??null}};
  });
  await c.query("COMMIT");
  return {skills,coverage:{total:skills.length,withMinimum:skills.filter(s=>s.coverage.minimumAvailable).length,verifiedMatrix}};
 }catch(error){await c.query("ROLLBACK");throw error;}finally{c.release();}
}

export async function contentAudit(pool:Pool,{includeManifest=false}:{includeManifest?:boolean}={}){
 const c=await pool.connect();
 try{
  await c.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  const {items,eligible,normalized,usableLessons,skills,matrixMembership,perSkill,matrices}=await readPublishedCoverage(c);
  // One independent problem family cannot inflate a category by changing
  // labels across copies. A disagreement requires editorial resolution.
  const levelCounts=Object.fromEntries(["higher_education","military_advanced","civil_service"].map(level=>[level,
    normalized.groups.filter(group=>group.every(i=>i.academic_level===level&&i.level_reason&&i.level_reason.trim().length>=20&&!/unknown|desconhecid|fixture|lorem ipsum/i.test(i.level_reason))).length]));

  const {rows:[counts]}=await c.query(`SELECT
    (SELECT count(*)::int FROM flashcard WHERE published_at IS NOT NULL AND retired_at IS NULL) AS published_flashcards,
    (SELECT count(*)::int FROM editorial_entry e JOIN editorial_revision r ON r.entry_id=e.id AND r.state='published' WHERE e.kind='resource' AND e.retired_at IS NULL) AS published_resources,
    (SELECT count(DISTINCT b.url)::int FROM editorial_block b JOIN editorial_revision r ON r.entry_id=b.entry_id AND r.revision=b.revision AND r.state='published' JOIN editorial_entry e ON e.id=b.entry_id AND e.retired_at IS NULL WHERE b.kind='figure') AS distinct_figure_links,
    (SELECT count(*)::int FROM exam_blueprint WHERE published_at IS NOT NULL AND retired_at IS NULL) AS published_partial_objective_blueprints`);
  const {rows:cardCandidates}=await c.query<{prompt:string;answer:string}>(`SELECT f.prompt,f.answer FROM flashcard f JOIN curriculum_source s ON s.id=f.source_id
    WHERE f.published_at IS NOT NULL AND f.retired_at IS NULL AND f.author_id IS NOT NULL AND f.reviewer_id IS NOT NULL
    AND f.author_id<>f.reviewer_id AND s.url !~* '^https://([^/]*\\.)?(example\\.(com|org|net|test)|localhost)([:/]|$)' AND s.rights_note !~* '(unknown|desconhecid|fixture|lorem ipsum)'
    AND f.prompt !~* 'lorem ipsum' AND f.answer !~* 'lorem ipsum'`);
  const distinctCards=new Set(cardCandidates.map(c=>normalizePrompt(c.prompt))).size;
  const {rows:resources}=await c.query<{url:string}>(`SELECT b.url FROM editorial_entry e JOIN editorial_revision r ON r.entry_id=e.id AND r.state='published'
   JOIN editorial_block b ON b.entry_id=e.id AND b.revision=r.revision AND b.kind='external_link'
   WHERE e.kind='resource' AND e.retired_at IS NULL AND r.reviewer_id IS NOT NULL AND r.author_id<>r.reviewer_id
   AND b.url !~* '^https://([^/]*\\.)?(example\\.(com|org|net|test)|localhost)([:/]|$)' AND b.rights !~* '(unknown|desconhecid|fixture|lorem ipsum)'
   AND NOT EXISTS(SELECT 1 FROM unnest(ARRAY['description','external_link','resource_author','resource_edition','resource_language','resource_level','resource_access','resource_checked']) field
     WHERE (SELECT count(*) FROM editorial_block q WHERE q.entry_id=e.id AND q.revision=r.revision AND q.kind=field)<>1)
   AND NOT EXISTS(SELECT 1 FROM editorial_block q WHERE q.entry_id=e.id AND q.revision=r.revision AND q.body ~* '(unknown|desconhecid|fixture|lorem ipsum)')`);
  const reviewedResources=new Set(resources.map(r=>{const u=new URL(r.url);u.hash="";return u.href.replace(/\/$/,"");})).size;

  const {rows:media}=await c.query<{id:string;kind:string;url:string;locator:string;license:string}>(`SELECT e.id,e.kind,asset.url,loc.body AS locator,license.body AS license
    FROM editorial_entry e JOIN editorial_revision r ON r.entry_id=e.id AND r.state='published'
    JOIN editorial_block asset ON asset.entry_id=e.id AND asset.revision=r.revision AND asset.kind='external_link'
    JOIN editorial_block loc ON loc.entry_id=e.id AND loc.revision=r.revision AND loc.kind='media_locator'
    JOIN editorial_block license ON license.entry_id=e.id AND license.revision=r.revision AND license.kind='media_license'
    JOIN editorial_block proof ON proof.entry_id=e.id AND proof.revision=r.revision AND proof.kind='reference'
    WHERE e.kind IN('diagram','video','reading') AND e.retired_at IS NULL
    AND r.reviewer_id IS NOT NULL AND r.author_id IS NOT NULL AND r.reviewer_id<>r.author_id
    AND license.body IN ('ORIGINAL','PUBLIC_DOMAIN','CC0-1.0','CC-BY-3.0','CC-BY-4.0','CC-BY-SA-3.0','CC-BY-SA-4.0','CC-BY-NC-SA-4.0','CC-BY-NC-SA-3.0','AUTHORIZED')
    AND NOT EXISTS(SELECT 1 FROM unnest(ARRAY['description','external_link','resource_author','resource_edition','resource_language','resource_level','resource_access','resource_checked','media_license','media_locator','reference']) field
      WHERE (SELECT count(*) FROM editorial_block b WHERE b.entry_id=e.id AND b.revision=r.revision AND b.kind=field)<>1)
    AND NOT EXISTS(SELECT 1 FROM editorial_block b WHERE b.entry_id=e.id AND b.revision=r.revision AND (
      b.body ~* '(unknown|desconhecid|fixture|lorem ipsum)' OR b.rights ~* '(unknown|desconhecid|fixture|lorem ipsum)'
      OR b.url ~* '^https://([^/]*\\.)?(example\\.(com|org|net|test)|localhost)([:/]|$)'))`);
  const mediaCounts=Object.fromEntries(["diagram","video","reading"].map(kind=>[kind,new Set(media.filter(m=>m.kind===kind).map(m=>{
    const url=new URL(m.url);url.hash="";return url.href.replace(/\/$/,"")+"|"+normalizePrompt(m.locator);
  })).size]));

  const {rows:reviewedForms}=await c.query<{id:string;policy:string;duration_seconds:number;quotas:Quota[]}>(`
   SELECT b.id,b.format_policy policy,b.duration_seconds,
    jsonb_agg(jsonb_build_object('skill_id',q.skill_id,'difficulty',q.difficulty,'quantity',q.quantity) ORDER BY q.skill_id,q.difficulty) quotas
   FROM exam_blueprint b JOIN curriculum_matrix m ON m.id=b.matrix_id
   JOIN curriculum_matrix_editorial w ON w.matrix_id=m.id JOIN curriculum_source src ON src.id=m.source_id
   JOIN exam_blueprint_quota q ON q.blueprint_id=b.id
   WHERE b.kind='institutional_full_objective' AND b.published_at IS NOT NULL AND b.retired_at IS NULL
   AND b.reviewer_id IS NOT NULL AND b.author_id<>b.reviewer_id
   AND m.published_at IS NOT NULL AND m.retired_at IS NULL AND w.state='published' AND w.author_id<>w.reviewer_id
   AND b.source_url !~* '^https://([^/]*\\.)?(example\\.(com|org|net|test)|localhost)([:/]|$)'
   AND src.url !~* '^https://([^/]*\\.)?(example\\.(com|org|net|test)|localhost)([:/]|$)'
   AND b.rights_note !~* '(unknown|desconhecid|fixture|lorem ipsum)' AND src.rights_note !~* '(unknown|desconhecid|fixture|lorem ipsum)'
   GROUP BY b.id ORDER BY b.id`);
  // Use the same quota/time solver as the attempt. In the audit, two exact
  // copies with different family labels still represent only one family.
  const simulationFamily=new Map<string,string>();
  for(const group of normalized.groups){
   if(group.every(i=>i.format==="objective"&&i.purpose==="simulation")){
    for(const item of group)simulationFamily.set(item.id,group[0].id);
   }
  }
  const {rows:formItems}=await c.query<(ExamCandidate&{blueprint_id:string})>(`
   SELECT q.blueprint_id,i.id,i.skill_id,i.family,i.difficulty,i.expected_seconds
   FROM exam_blueprint_quota q JOIN exam_blueprint b ON b.id=q.blueprint_id
   JOIN diagnostic_item i ON i.skill_id=q.skill_id AND i.difficulty=q.difficulty
   WHERE q.blueprint_id=ANY($1::uuid[]) AND i.id=ANY($2::uuid[]) AND cardinality(i.options)=b.option_count
   AND NOT EXISTS(SELECT 1 FROM editorial_entry e WHERE e.kind='open_question' AND e.family=i.family)
   ORDER BY q.blueprint_id,i.id`,[reviewedForms.map(f=>f.id),[...simulationFamily.keys()]]);
  const byForm=new Map<string,ExamCandidate[]>();
  for(const i of formItems){
   const bucket=byForm.get(i.blueprint_id)??[];
   bucket.push({...i,family:simulationFamily.get(i.id)!});
   byForm.set(i.blueprint_id,bucket);
  }
  const verifiedPolicies=new Set(reviewedForms.filter(f=>composeTimedExam(f.quotas,byForm.get(f.id)??[],f.duration_seconds).form).map(f=>f.policy));
  // Three subject sessions are required in addition to full objective templates;
  // they never inflate the count of complete institutional examinations.
  const {rows:writtenForms}=await c.query<{subject:string;items:string[]}>(`
    SELECT b.subject,array_agg(i.entry_id ORDER BY i.position) items
    FROM written_exam_blueprint b JOIN curriculum_matrix m ON m.id=b.matrix_id
    JOIN curriculum_matrix_editorial w ON w.matrix_id=m.id JOIN curriculum_source src ON src.id=m.source_id
    JOIN written_exam_blueprint_item i ON i.blueprint_id=b.id
    JOIN editorial_entry e ON e.id=i.entry_id JOIN editorial_revision r ON r.entry_id=i.entry_id AND r.revision=i.question_revision
    WHERE b.published_at IS NOT NULL AND b.retired_at IS NULL AND b.reviewer_id<>b.author_id
    AND m.objective='ITA' AND m.edition='2027' AND m.phase='Segunda fase' AND m.published_at IS NOT NULL AND m.retired_at IS NULL
    AND w.state='published' AND w.author_id<>w.reviewer_id
    AND src.rights_note !~* '(unknown|desconhecid|fixture|lorem ipsum)'
    AND src.url='https://www.vestibular.ita.br/instrucoes/edital_2027.pdf'
    AND e.retired_at IS NULL AND e.assessment_purpose='institutional_written' AND r.state='published'
    GROUP BY b.id,b.subject HAVING count(*)=10 AND count(DISTINCT e.family)=10`);
  const isolatedWritten=new Set(normalized.groups.filter(g=>g.length===1&&g[0].purpose==="institutional_written").map(g=>g[0].id));
  const verifiedWrittenSubjects=new Set(writtenForms.filter(f=>f.items.every(id=>isolatedWritten.has(id))).map(f=>f.subject));
  const {rows:mixedForms}=await c.query<{essay:string;objectives:string[]}>(`
    SELECT e.id essay,ARRAY(SELECT i.item_id FROM written_exam_objective_blueprint i WHERE i.blueprint_id=b.id ORDER BY i.position) objectives
    FROM written_exam_blueprint b JOIN curriculum_matrix m ON m.id=b.matrix_id
    JOIN curriculum_matrix_editorial w ON w.matrix_id=m.id JOIN curriculum_source src ON src.id=m.source_id
    JOIN written_exam_blueprint_item i ON i.blueprint_id=b.id AND i.position=1
    JOIN editorial_entry e ON e.id=i.entry_id JOIN editorial_revision r ON r.entry_id=i.entry_id AND r.revision=i.question_revision
    WHERE b.subject='Português' AND b.published_at IS NOT NULL AND b.retired_at IS NULL AND b.reviewer_id<>b.author_id
    AND m.objective='ITA' AND m.edition='2027' AND m.phase='Segunda fase' AND m.published_at IS NOT NULL AND m.retired_at IS NULL
    AND w.state='published' AND w.author_id<>w.reviewer_id AND src.url='https://www.vestibular.ita.br/instrucoes/edital_2027.pdf'
    AND src.rights_note !~* '(unknown|desconhecid|fixture|lorem ipsum)'
    AND e.retired_at IS NULL AND e.assessment_purpose='institutional_written' AND r.state='published'
    AND (SELECT count(*) FROM written_exam_blueprint_item x WHERE x.blueprint_id=b.id)=1
    AND EXISTS(SELECT 1 FROM editorial_block x WHERE x.entry_id=i.entry_id AND x.revision=i.question_revision AND x.kind='rubric'
      GROUP BY x.entry_id HAVING count(*)=5 AND bool_and(x.points=20))
    AND (SELECT count(*) FROM written_exam_objective_blueprint x JOIN diagnostic_item d ON d.id=x.item_id
      WHERE x.blueprint_id=b.id AND d.purpose='institutional_mixed' AND cardinality(d.options)=5
      AND d.published_at IS NOT NULL AND d.reviewer_id<>d.author_id
      AND NOT EXISTS(SELECT 1 FROM objective_item_retirement z WHERE z.item_id=d.id))=15`);
  const isolatedMixed=new Set(normalized.groups.filter(g=>g.length===1&&g[0].purpose==="institutional_mixed").map(g=>g[0].id));
  const verifiedMixed=mixedForms.some(f=>isolatedWritten.has(f.essay)&&f.objectives.length===15&&f.objectives.every(id=>isolatedMixed.has(id)))?1:0;
  const {rows:[historical]}=await c.query(`SELECT count(*) FILTER(WHERE rights_mode='link_only')::int linked,
     count(DISTINCT paper_url) FILTER(WHERE rights_mode IN('public_domain','licensed','explicit_permission'))::int authorized
     FROM historical_exam WHERE published_at IS NOT NULL AND retired_at IS NULL AND reviewer_id<>author_id
     AND NOT EXISTS(SELECT 1 FROM unnest(ARRAY[paper_url,answer_key_url,catalog_url,rights_evidence_url]) url
       WHERE url ~* '^https://([^/]*\\.)?(example\\.(com|org|net|test)|localhost)([:/]|$)')
     AND rights_note !~* '(unknown|desconhecid|fixture|lorem ipsum)' AND (rights_mode='link_only' OR rights_note !~* '(nenhuma licença|sem autorização)') `);
  const metrics=[
   {metric:"published_canonical_skills",actual:skills.length,target:150},
   {metric:"reviewed_lesson_candidates",actual:usableLessons.length,target:100},
   {metric:"question_groups_after_exact_dedupe",actual:normalized.groups.length,target:800},
   {metric:"higher_education_questions_verified",actual:levelCounts.higher_education,target:100},
   {metric:"advanced_military_questions_verified",actual:levelCounts.military_advanced,target:100},
   {metric:"civil_service_questions_verified",actual:levelCounts.civil_service,target:100},
   {metric:"reviewed_flashcards_verified",actual:distinctCards,target:100},
   {metric:"licensed_diagrams_verified",actual:mediaCounts.diagram,target:20},
   {metric:"licensed_videos_verified",actual:mediaCounts.video,target:10},
   {metric:"licensed_readings_verified",actual:mediaCounts.reading,target:10},
   {metric:"verified_process_families",actual:new Set(matrixMembership.map(m=>m.objective)).size,target:20},
   {metric:"verified_exam_blueprints",actual:verifiedPolicies.size,target:12},
   {metric:"verified_ita_written_sessions",actual:verifiedWrittenSubjects.size,target:3},
   {metric:"verified_ita_mixed_sessions",actual:verifiedMixed,target:1},
   {metric:"authorized_historical_exams",actual:historical.authorized,target:3},
   {metric:"reviewed_external_resources_verified",actual:reviewedResources,target:30}
  ].map(m=>({...m,minimumReached:m.actual!==null&&m.actual>=m.target}));
  // Hash the exact published inventory, including solution/rubric and source
  // records, but return ONLY the hash. Counts alone cannot bind a review.
  const {rows:[snapshot]}=await c.query(`SELECT jsonb_build_object(
    'objectives',(SELECT jsonb_agg(to_jsonb(d) ORDER BY d.id) FROM diagnostic_item d WHERE d.published_at IS NOT NULL AND NOT EXISTS(SELECT 1 FROM objective_item_retirement q WHERE q.item_id=d.id)),
    'editorial',(SELECT jsonb_agg(jsonb_build_object('entry',to_jsonb(e),'revision',to_jsonb(r),'blocks',
      (SELECT jsonb_agg(to_jsonb(b) ORDER BY b.position) FROM editorial_block b WHERE b.entry_id=e.id AND b.revision=r.revision)) ORDER BY e.id)
      FROM editorial_entry e JOIN editorial_revision r ON r.entry_id=e.id AND r.state='published' WHERE e.retired_at IS NULL),
    'cards',(SELECT jsonb_agg(jsonb_build_object('card',to_jsonb(f),'source',to_jsonb(s)) ORDER BY f.id)
      FROM flashcard f JOIN curriculum_source s ON s.id=f.source_id WHERE f.published_at IS NOT NULL AND f.retired_at IS NULL),
    'matrices',(SELECT jsonb_agg(jsonb_build_object('matrix',to_jsonb(m),'review',CASE WHEN w.revision_of IS NULL THEN to_jsonb(w)-'revision_of' ELSE to_jsonb(w) END,'source',to_jsonb(s),
      'skills',(SELECT jsonb_agg(jsonb_build_object('membership',to_jsonb(ms),'skill',to_jsonb(k)) ORDER BY ms.skill_id)
        FROM curriculum_matrix_skill ms JOIN curriculum_skill k ON k.id=ms.skill_id WHERE ms.matrix_id=m.id),
      'prerequisites',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.skill_id,p.prerequisite_id) FROM curriculum_prerequisite p WHERE p.matrix_id=m.id)) ORDER BY m.id)
      FROM curriculum_matrix m JOIN curriculum_source s ON s.id=m.source_id LEFT JOIN curriculum_matrix_editorial w ON w.matrix_id=m.id
      WHERE m.published_at IS NOT NULL AND m.retired_at IS NULL),
    'historical',(SELECT jsonb_agg(to_jsonb(h) ORDER BY h.id) FROM historical_exam h WHERE h.published_at IS NOT NULL AND h.retired_at IS NULL),
    'blueprints',(SELECT jsonb_agg(jsonb_build_object('blueprint',to_jsonb(b),'quotas',
      (SELECT jsonb_agg(to_jsonb(q) ORDER BY q.skill_id,q.difficulty) FROM exam_blueprint_quota q WHERE q.blueprint_id=b.id)) ORDER BY b.id)
      FROM exam_blueprint b WHERE b.published_at IS NOT NULL AND b.retired_at IS NULL),
    'written_blueprints',(SELECT jsonb_agg(jsonb_build_object('blueprint',to_jsonb(b),'items',
      (SELECT jsonb_agg(to_jsonb(i) ORDER BY i.position) FROM written_exam_blueprint_item i WHERE i.blueprint_id=b.id),
      'objectives',(SELECT jsonb_agg(to_jsonb(i) ORDER BY i.position) FROM written_exam_objective_blueprint i WHERE i.blueprint_id=b.id)) ORDER BY b.id)
      FROM written_exam_blueprint b WHERE b.published_at IS NOT NULL AND b.retired_at IS NULL)
   ) AS manifest`);
  const snapshotSha256=createHash("sha256").update(JSON.stringify(["content-audit-v6",snapshot.manifest,metrics,matrices])).digest("hex");
  const excludedQuestions=items.filter(i=>!eligible.includes(i)).map(i=>i.id);
  const crossPoolGroups=normalized.groups.filter(g=>new Set(g.map(i=>i.purpose??i.format)).size>1).map(g=>g.map(i=>i.id));
  const blockers=contentGateBlockers({metrics,matrices,excludedQuestions,exactDuplicates:normalized.duplicates,crossPoolGroups});
  const {rows:[review]}=await c.query(`SELECT decision,occurred_at FROM content_release_review WHERE snapshot_sha256=$1 ORDER BY id DESC LIMIT 1`,[snapshotSha256]);
  const releaseApproved=blockers.length===0&&review?.decision==="approve";
  await c.query("COMMIT");
  return {policy:"content-audit-v6",snapshotSha256,blockers,eligibleForReview:blockers.length===0,
   editorialDecision:review?.decision??null,editorialDecisionAt:review?.occurred_at??null,
   metrics,rawPublishedQuestions:items.length,excludedQuestions,crossPoolGroups,
   exactDuplicates:normalized.duplicates,possibleNumericVariants:normalized.possibleNumericVariants,
   unverifiedInventory:counts,lessonCandidates:usableLessons.map(l=>({id:l.id,characters:l.characters})),
   perSkill,matrices,mediaCandidates:media,historicalLinked:historical.linked,manualReviewRequired:!releaseApproved,releaseApproved,
   ...(includeManifest?{manifest:projectPublishedManifest(snapshot.manifest)}:{}),
  };
 }catch(error){await c.query("ROLLBACK");throw error;}finally{c.release();}
}
