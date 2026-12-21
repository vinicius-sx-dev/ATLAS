// Planning-only inventory, never fed into release approval or student eligibility.
import type {Pool} from "pg";
import type {AuditQuestion as Candidate} from "./content-audit.ts";
import {distinctGroups} from "../domain/question-family.ts";
import {candidatePrerequisites} from "../domain/candidate-prerequisites.ts";
import {supportsAssessmentForm} from "../domain/assessment-form.ts";

const purposes=["diagnostic","practice","module_check","proficiency","retention","simulation"] as const;
const validSource=(url:string|null,rights:string|null)=>{
 const parsed=URL.parse(url??"");
 return !!parsed&&parsed.protocol==="https:"&&!parsed.username&&!parsed.password&&
 !/(^|\.)(localhost|example\.(com|org|net|test))$/i.test(parsed.hostname)&&
 !!rights?.trim()&&!/unknown|desconhecid|fixture|lorem ipsum/i.test(rights);
};

export async function draftCoverage(pool:Pool){
 const c=await pool.connect();
 try{
  await c.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  const {rows:objectives}=await c.query<Candidate&{source_url:string;rights:string;solution:string;published_at:Date|null;return_reason:string|null}>(`
   SELECT d.id,d.skill_id,d.family,d.prompt,'objective' format,d.purpose,d.difficulty,d.dimension,
   d.academic_level,d.level_reason,d.source_url,d.rights,d.solution,d.published_at,d.return_reason
   FROM diagnostic_item d WHERE NOT EXISTS(SELECT 1 FROM objective_item_retirement q WHERE q.item_id=d.id) ORDER BY d.id`);
  // Only the latest revision of each active entry counts. A draft correction
  // replaces the candidate representation, without changing published history.
  const {rows:entries}=await c.query<{
   id:string;skill_id:string;kind:string;family:string|null;purpose:string;state:string;return_reason:string|null;
   academic_level:string;level_reason:string;blocks:{kind:string;body:string;url:string|null;rights:string|null;points:number|null}[]
  }>(`
    SELECT e.id,e.skill_id,e.kind,e.family,e.assessment_purpose purpose,r.state,returned.note AS return_reason,r.academic_level,r.level_reason,
    (SELECT coalesce(jsonb_agg(jsonb_build_object('kind',b.kind,'body',b.body,'url',b.url,'rights',b.rights,'points',b.points) ORDER BY b.position),'[]'::jsonb)
     FROM editorial_block b WHERE b.entry_id=e.id AND b.revision=r.revision) blocks
    FROM editorial_entry e JOIN LATERAL
     (SELECT * FROM editorial_revision r WHERE r.entry_id=e.id ORDER BY revision DESC LIMIT 1) r ON true
    LEFT JOIN editorial_material_return returned ON returned.entry_id=e.id AND returned.revision=r.revision
    WHERE e.retired_at IS NULL AND e.kind IN('lesson','open_question')
    AND NOT EXISTS(SELECT 1 FROM essay_theme t WHERE t.entry_id=e.id AND t.revision=r.revision)
    ORDER BY e.id`);
  const candidates:Candidate[]=objectives.map(r=>({
   id:r.id,skill_id:r.skill_id,family:r.family,prompt:r.prompt,format:r.format,purpose:r.purpose,
   difficulty:r.difficulty,dimension:r.dimension,academic_level:r.academic_level,level_reason:r.level_reason,
   source_ok:!r.return_reason&&validSource(r.source_url,r.rights)&&!!r.solution?.trim()
  }));
  const activeLessons=entries.filter(e=>e.kind==="lesson");
  const hasReference=(e:typeof entries[number])=>e.blocks.some(b=>b.kind==="reference"&&validSource(b.url,b.rights));
  const usableLessons=activeLessons.filter(e=>!e.return_reason&&hasReference(e)&&e.blocks.some(b=>b.kind==="theory"&&b.body.trim())&&e.blocks.some(b=>b.kind==="example"&&b.body.trim())&&!e.blocks.some(b=>/lorem ipsum/i.test(b.body)));
  for(const e of entries.filter(e=>e.kind==="open_question")){
   const prompt=e.blocks.filter(b=>b.kind==="prompt").map(b=>b.body).join(" ");
   const rubrics=e.blocks.filter(b=>b.kind==="rubric");
   candidates.push({id:e.id,skill_id:e.skill_id,family:e.family??e.id,prompt,format:"open",purpose:e.purpose,
    difficulty:null,dimension:null,academic_level:e.academic_level,level_reason:e.level_reason,
    source_ok:!e.return_reason&&hasReference(e)&&rubrics.length>0&&rubrics.every(b=>b.body.trim()&&Number.isInteger(b.points)&&b.points!>0)&&rubrics.reduce((n,b)=>n+b.points!,0)===100});
  }
  // Dedupe across all candidates including unqualified items, so an invalid
  // copy cannot turn a cross-pool family into two good slots.
  const normalized=distinctGroups(candidates);
  const qualified=normalized.groups.filter(g=>g.every(i=>i.source_ok&&i.prompt.trim()&&!/lorem ipsum/i.test(i.prompt)));
  const independent=qualified.filter(g=>g.every(i=>i.skill_id===g[0].skill_id&&i.purpose===g[0].purpose&&i.format===g[0].format&&i.dimension===g[0].dimension&&i.difficulty===g[0].difficulty));
  const crossPoolGroups=normalized.groups.filter(g=>new Set(g.map(i=>i.purpose??i.format)).size>1).length;
  const levels=Object.fromEntries(["higher_education","military_advanced","civil_service"].map(level=>[level,
   qualified.filter(g=>g.every(i=>i.academic_level===level&&i.level_reason?.trim()&&i.level_reason.length>=20)).length]));
  const {rows:members}=await c.query<{matrix_id:string;objective:string;edition:string;phase:string;version:number;state:string|null;published:boolean;id:string;code:string;title:string;reasoning_required:boolean;prerequisite_codes:string[]}>(`
   SELECT m.id matrix_id,m.objective,m.edition,m.phase,m.version,w.state,(m.published_at IS NOT NULL) published,s.id,s.code,s.title,ms.reasoning_required,
   ARRAY(SELECT p.code FROM curriculum_prerequisite e JOIN curriculum_skill p ON p.id=e.prerequisite_id WHERE e.matrix_id=m.id AND e.skill_id=s.id ORDER BY p.code) prerequisite_codes
   FROM curriculum_matrix m JOIN curriculum_matrix_skill ms ON ms.matrix_id=m.id JOIN curriculum_skill s ON s.id=ms.skill_id
   LEFT JOIN curriculum_matrix_editorial w ON w.matrix_id=m.id
   WHERE m.retired_at IS NULL ORDER BY m.objective,m.edition,m.phase,m.version DESC,s.code`);
  const bySkill=new Map<string,typeof independent>();
  for(const g of independent){const bucket=bySkill.get(g[0].skill_id)??[];bucket.push(g);bySkill.set(g[0].skill_id,bucket);}
  const lessonsBySkill=new Map<string,number>();
  for(const l of usableLessons)lessonsBySkill.set(l.skill_id,(lessonsBySkill.get(l.skill_id)??0)+1);
  type EditorialWork={objectivePending:number;objectiveReturned:number;lessonDraft:number;lessonSubmitted:number;lessonReturned:number;openDraft:number;openSubmitted:number;openReturned:number};
  const editorialBySkill=new Map<string,EditorialWork>();
  const workFor=(id:string)=>{
   let work=editorialBySkill.get(id);
   if(!work){
    work={objectivePending:0,objectiveReturned:0,lessonDraft:0,lessonSubmitted:0,lessonReturned:0,openDraft:0,openSubmitted:0,openReturned:0};
    editorialBySkill.set(id,work);
   }
   return work;
  };
  for(const item of objectives.filter(i=>!i.published_at)){
   const work=workFor(item.skill_id);
   if(item.return_reason)work.objectiveReturned++;
   else work.objectivePending++;
  }
  for(const entry of entries){
   if(entry.state!=="draft"&&entry.state!=="submitted")continue;
   const work=workFor(entry.skill_id);
   if(entry.kind==="lesson"){
    if(entry.state==="draft")work.lessonDraft++;
    else work.lessonSubmitted++;
    if(entry.return_reason)work.lessonReturned++;
   }else{
    if(entry.state==="draft")work.openDraft++;
    else work.openSubmitted++;
    if(entry.return_reason)work.openReturned++;
   }
  }
  const matrices=Array.from(new Set(members.map(m=>m.matrix_id))).map(id=>{
   const rows=members.filter(m=>m.matrix_id===id),m=rows[0];
   const skills=rows.map(s=>{
    const groups=bySkill.get(s.id)??[],pools=Object.fromEntries(purposes.map(p=>[p,groups.filter(g=>g[0].format==="objective"&&g[0].purpose===p).length]));
    const deficits:string[]=[];
    const lessons=lessonsBySkill.get(s.id)??0;
    if(!lessons)deficits.push("lesson");
    for(const p of purposes.filter(p=>p!=="simulation")){
     const pool=groups.filter(g=>g[0].format==="objective"&&g[0].purpose===p).map(g=>g[0]);
     if(p==="diagnostic"?pool.length<1:!supportsAssessmentForm(pool))deficits.push(p);
    }
    const independentReasoning=groups.filter(g=>g[0].format==="open"&&g[0].purpose==="independent_reasoning").length;
    if(s.reasoning_required&&independentReasoning<2)deficits.push("independent_reasoning");
    return {code:s.code,title:s.title,lessons,pools,independentReasoning,deficits,prerequisiteCodes:s.prerequisite_codes,editorialWork:editorialBySkill.get(s.id)??null};
   });
   const closure=candidatePrerequisites(skills.map(s=>({id:s.code,prerequisiteIds:s.prerequisiteCodes,deficits:s.deficits})));
   const byCode=new Map(closure.skills.map(s=>[s.id,s.blockedBy]));
   return {id,objective:m.objective,edition:m.edition,phase:m.phase,version:m.version,state:m.state,published:m.published,total:skills.length,
    withMinimum:skills.filter(s=>!s.deficits.length).length,withPrerequisiteClosure:closure.withPrerequisiteClosure,prerequisiteGraphVerified:closure.verified,prerequisiteGraphError:closure.error,priority:closure.priority,skills:skills.map(s=>({...s,blockedBy:byCode.get(s.code)??null}))};
  });
  await c.query("COMMIT");
  return {policy:"candidate-coverage-v3",planningOnly:true,rawQuestions:candidates.length,distinctGroups:normalized.groups.length,
   qualifiedCandidateGroups:qualified.length,excludedGroups:normalized.groups.length-qualified.length,levels,
   activeLessons:activeLessons.length,lessonsWithTheoryExampleAndSource:usableLessons.length,
   exactDuplicates:normalized.duplicates.length,possibleNumericVariants:normalized.possibleNumericVariants.length,crossPoolGroups,matrices};
 }catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}
}
