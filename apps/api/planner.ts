import {reasoningCandidate,reasoningMinutes} from "./reasoning.ts";
import {learningView,selectAssessmentItems,LearningConflict,type Kind} from "./learning.ts";
import type {Pool,PoolClient} from "pg";
import {randomUUID} from "node:crypto";
import {calendarTransaction,StudyCalendarConflict} from "./study-calendar.ts";
import {planWindows,type Candidate,type Window} from "../../packages/domain/planner.ts";
import {orderCurriculum} from "../../packages/domain/curriculum.ts";
type Inputs={windows:Window[];timezone:string;weeklyMinutes:number};
function validate(input:Inputs,now:Date){
 if(!Array.isArray(input.windows)||!input.windows.length||input.windows.length>28||!Number.isInteger(input.weeklyMinutes)||input.weeklyMinutes<15||input.weeklyMinutes>3360)throw new RangeError("INVALID_CAPACITY");
 const fmt=new Intl.DateTimeFormat("sv-SE",{timeZone:input.timezone,year:"numeric",month:"2-digit",day:"2-digit"});
 let previous=now.getTime(),first=Infinity;const days=new Set<string>(),weeks=new Map<string,number>();
 for(const w of input.windows){
  const s=Date.parse(w.start),e=Date.parse(w.end),minutes=(e-s)/60_000;
  if(!Number.isFinite(s)||!Number.isFinite(e)||new Date(s).toISOString()!==w.start||new Date(e).toISOString()!==w.end||s<previous||minutes<5||minutes>480||!Number.isInteger(minutes)||fmt.format(s)!==fmt.format(e-1))throw new RangeError("INVALID_WINDOW");
  const civil=fmt.format(s);if(days.has(civil))throw new RangeError("DUPLICATE_DAY_WINDOW");days.add(civil);
  const date=new Date(civil+"T00:00:00Z");date.setUTCDate(date.getUTCDate()-(date.getUTCDay()+6)%7);const week=date.toISOString().slice(0,10);
  weeks.set(week,(weeks.get(week)??0)+minutes);if(weeks.get(week)!>input.weeklyMinutes)throw new RangeError("WEEKLY_CAPACITY_EXCEEDED");
  first=Math.min(first,s);previous=e;if(previous-first>28*86_400_000)throw new RangeError("HORIZON_TOO_LONG");
 }
}
async function compute(c:PoolClient,user:string,goal:string,input:Inputs,now:Date){
 validate(input,now);
 if(!(await c.query("SELECT 1 FROM student_goal WHERE id=$1 AND user_id=$2",[goal,user])).rowCount)throw new StudyCalendarConflict("GOAL_UNAVAILABLE");
 const start=input.windows[0].start,end=input.windows.at(-1)!.end;
 const {rows:calendar}=await c.query<{id:string;goal_id:string;start_at:Date;end_at:Date;revision:number;plan_proposal_id:string|null;started:boolean}>(`
 SELECT s.id,s.goal_id,s.start_at,s.end_at,s.revision,s.plan_proposal_id,
 (EXISTS(SELECT 1 FROM study_session_timer t WHERE t.session_id=s.id AND (t.verified_ms>0 OR t.active))
  OR EXISTS(SELECT 1 FROM study_calendar_activity a WHERE a.session_id=s.id AND a.review_request_id IS NOT NULL)
  OR EXISTS(SELECT 1 FROM study_lesson_activity l WHERE l.session_id=s.id AND l.completed_at IS NOT NULL)
  OR EXISTS(SELECT 1 FROM study_assessment_activity a WHERE a.session_id=s.id AND (a.assessment_id IS NOT NULL OR a.reasoning_assignment_id IS NOT NULL))) AS started
 FROM study_calendar_session s WHERE s.user_id=$1 AND s.cancelled_at IS NULL AND s.end_at>$2 AND s.start_at<$3 ORDER BY s.start_at,s.id`,[user,start,end]);
 const replace=calendar.filter(s=>s.goal_id===goal&&s.plan_proposal_id&&!s.started&&s.start_at>=now&&input.windows.some(w=>s.start_at>=new Date(w.start)&&s.end_at<=new Date(w.end)));
 const retained=calendar.filter(s=>!replace.some(r=>r.id===s.id));
 const {rows:skillRows}=await c.query<{id:string;title:string;prereqs:string[];passed:boolean;failed_at:Date|null;attempts:number;errors:number}>(`
 SELECT sk.id,sk.title,ARRAY(SELECT p.prerequisite_id FROM curriculum_prerequisite p WHERE p.matrix_id=gs.matrix_id AND p.skill_id=gs.skill_id ORDER BY p.prerequisite_id) prereqs,
 coalesce(checks.status='passed',false) passed,CASE WHEN checks.status='failed' THEN checks.completed_at ELSE NULL END AS failed_at,
 coalesce(diag.attempts,0)::int attempts,coalesce(diag.errors,0)::int errors
 FROM student_goal_skill gs JOIN curriculum_skill sk ON sk.id=gs.skill_id
 LEFT JOIN LATERAL(SELECT a.status,a.completed_at FROM learning_assessment a WHERE a.goal_id=gs.goal_id AND a.skill_id=sk.id AND a.kind='module_check' AND a.status<>'active' ORDER BY a.created_at DESC,a.id DESC LIMIT 1) checks ON true
 LEFT JOIN LATERAL(SELECT count(*) attempts,count(*) FILTER(WHERE observed.score=0) errors FROM (
  SELECT DISTINCT ON(family) score FROM current_learning_evidence e WHERE e.user_id=$2 AND e.skill_id=sk.id
   AND e.independent AND e.source_kind IN('diagnostic','objective') AND e.score IN(0,1) AND e.family IS NOT NULL
   ORDER BY family,occurred_at,id) observed) diag ON true
 WHERE gs.goal_id=$1 ORDER BY sk.title,sk.id`,[goal,user]);
 const learning=await learningView(c,goal,now);
 for(const skill of skillRows){
  const m=learning.modules.find(m=>m.id===skill.id);
  if(m){skill.passed=m.mastered;if(m.retryAt)skill.failed_at=new Date(Date.parse(m.retryAt)-86_400_000);}
 }
 const ordered=learning.groups.flatMap(g=>g.skillIds);
 const retainedIds=retained.map(s=>s.id), replaceIds=replace.map(s=>s.id);
 const {rows:cards}=await c.query<{id:string;skill_id:string;prompt:string;due_at:Date;version:number}>(`
 SELECT f.id,f.skill_id,f.prompt,m.due_at,m.version FROM learner_flashcard_memory m JOIN flashcard f ON f.id=m.flashcard_id
 JOIN student_goal_skill gs ON gs.skill_id=f.skill_id AND gs.goal_id=$2
 WHERE m.user_id=$1 AND f.published_at IS NOT NULL AND f.retired_at IS NULL AND m.due_at<=$3
 AND NOT EXISTS(SELECT 1 FROM study_calendar_activity a JOIN study_calendar_session s ON s.id=a.session_id
 WHERE a.user_id=$1 AND a.flashcard_id=f.id AND a.review_request_id IS NULL AND s.cancelled_at IS NULL AND s.end_at>=$5 AND s.id<>ALL($4::uuid[])) ORDER BY m.due_at,f.id`,[user,goal,end,replaceIds,now]);
 const candidates:Candidate[]=cards.map(r=>({kind:"review",id:r.id,skill:r.skill_id,title:r.prompt.slice(0,120),revision:r.version,minutes:5,priority:100,due:r.due_at.toISOString(),reason:"Revisão FSRS devida"}));
 // A first retrieval is not a due review. Introduce only after a completed
 // lesson or independent mastery, never as evidence of the latter.
 const eligibleNew=learning.modules.filter(m=>!m.blocked.length&&(m.mastered)).map(m=>m.id);
 const {rows:newCards}=await c.query<{id:string;skill_id:string;prompt:string}>(`
 SELECT f.id,f.skill_id,f.prompt FROM flashcard f JOIN student_goal_skill gs ON gs.skill_id=f.skill_id AND gs.goal_id=$2
 WHERE f.published_at IS NOT NULL AND f.retired_at IS NULL AND f.author_id IS NOT NULL AND f.reviewer_id IS NOT NULL
 AND (f.skill_id=ANY($5::uuid[]) OR (f.skill_id=ANY($6::uuid[]) AND EXISTS(
   SELECT 1 FROM study_lesson_activity l JOIN editorial_entry e ON e.id=l.entry_id
   WHERE l.user_id=$1 AND l.completed_at IS NOT NULL AND e.skill_id=f.skill_id)))
 AND NOT EXISTS(SELECT 1 FROM learner_flashcard_memory m WHERE m.user_id=$1 AND m.flashcard_id=f.id)
 AND NOT EXISTS(SELECT 1 FROM study_calendar_activity a JOIN study_calendar_session s ON s.id=a.session_id
 WHERE a.user_id=$1 AND a.flashcard_id=f.id AND a.review_request_id IS NULL AND s.cancelled_at IS NULL AND s.end_at>=$4 AND s.id<>ALL($3::uuid[]))
 ORDER BY f.id LIMIT 50`,[user,goal,replaceIds,now,eligibleNew,learning.modules.filter(m=>!m.blocked.length).map(m=>m.id)]);
 for(const card of newCards)candidates.push({kind:"review",id:card.id,skill:card.skill_id,title:card.prompt.slice(0,120),revision:0,minutes:5,priority:45,due:null,reason:"Primeira recuperação após estudo; FSRS inicia na primeira avaliação"});
 const gaps:{skill:string;reason:string}[]=[];
 const {rows:scheduled}=await c.query<{kind:Kind|"reasoning";skill_id:string|null;maintenance_id:string|null}>(`SELECT a.kind,a.skill_id,a.maintenance_id FROM study_assessment_activity a JOIN study_calendar_session s ON s.id=a.session_id
  WHERE a.user_id=$1 AND a.goal_id=$2 AND a.assessment_id IS NULL AND a.reasoning_assignment_id IS NULL AND s.cancelled_at IS NULL AND s.end_at>=$3 AND s.id<>ALL($4::uuid[])`,[user,goal,now,replaceIds]);
 const plannedFamilies:string[]=[];
 async function assessment(kind:Kind,skill:string|null,title:string,due:string|null,task?:string){
  if(scheduled.some(a=>a.kind===kind&&a.skill_id===skill&&a.maintenance_id===(task??null)))return true;
  try{
   const items=await selectAssessmentItems(c,user,kind,skill?[skill]:learning.modules.map(m=>m.id),plannedFamilies);
   plannedFamilies.push(...items.map(i=>i.family));
   const minutes=Math.ceil(items.reduce((n,i)=>n+i.expected_seconds,0)/60);
   candidates.push({kind:"assessment",assessmentKind:kind,id:kind+":"+(task??skill??goal),skill:skill??goal,title,revision:1,task,minutes,priority:kind==="retention"?95:kind==="proficiency"?85:kind==="module_check"?80:55,due,reason:"Avaliação independente: "+items.length+" questões inéditas; requisitos atuais validados"});
   return true;
  }catch(e){if(!(e instanceof LearningConflict))throw e;gaps.push({skill:title,reason:"Banco insuficiente de questões inéditas para a avaliação"});return false;}
 }
 if(!learning.assessment){
  if(learning.canProficiency)await assessment("proficiency",null,"Prova de proficiência",null);
  for(const w of learning.finalReasoning.filter(w=>!w.passed)){
   if(w.canReasoning&&!scheduled.some(a=>a.kind==="reasoning"&&a.skill_id===w.id)){
    if(await reasoningCandidate(c,user,w.id))candidates.push({kind:"assessment",assessmentKind:"reasoning",id:"reasoning:"+w.id,skill:w.id,title:"Proficiência discursiva: "+w.title,revision:1,minutes:reasoningMinutes,priority:85,due:null,reason:"Etapa final inédita com avaliação humana obrigatória"});
    else gaps.push({skill:w.title,reason:"Banco insuficiente para proficiência discursiva"});
   }
  }
  for(const task of learning.maintenance)if(task.status==="accepted"&&task.due_at<=new Date(end))await assessment("retention",null,"Prova revisionária",task.due_at.toISOString(),task.id);
 }

 for(const id of ordered){
  const skill=skillRows.find(s=>s.id===id)!;
  if(skill.passed)continue;
  const module=learning.modules.find(m=>m.id===id)!;
  if(module.blocked.length){gaps.push({skill:skill.title,reason:"Pré-requisito não aprovado"});continue;}
  if(module.needsReasoning){
   if(module.canReasoning&&!scheduled.some(a=>a.kind==="reasoning"&&a.skill_id===id)){
    if(await reasoningCandidate(c,user,id))candidates.push({kind:"assessment",assessmentKind:"reasoning",id:"reasoning:"+id,skill:id,title:"Avaliação discursiva: "+skill.title,revision:1,minutes:reasoningMinutes,priority:80,due:null,reason:"Questão inédita reservada somente ao iniciar, revisão humana obrigatória"});
    else gaps.push({skill:skill.title,reason:"Banco insuficiente de questões discursivas inéditas"});
   }else if(!module.canReasoning)gaps.push({skill:skill.title,reason:"Avaliação discursiva em andamento ou revisão humana pendente"});
   continue;
  }
  if(module.canCheck){await assessment("module_check",id,"Avaliação: "+skill.title,null);continue;}
  const {rows:lessons}=await c.query<{id:string;revision:number;title:string;words:number}>(`
   SELECT e.id,r.revision,r.title,coalesce(sum(length(b.body)),0)::int AS words FROM editorial_entry e JOIN editorial_revision r ON r.entry_id=e.id AND r.state='published'
   JOIN editorial_block b ON b.entry_id=e.id AND b.revision=r.revision
   WHERE e.skill_id=$1 AND e.kind='lesson' AND e.retired_at IS NULL
   AND NOT EXISTS(SELECT 1 FROM study_lesson_activity l JOIN study_calendar_session s ON s.id=l.session_id WHERE l.user_id=$2 AND l.entry_id=e.id AND l.revision=r.revision
      AND ((l.completed_at IS NOT NULL AND ($3::timestamptz IS NULL OR l.completed_at>$3)) OR (s.cancelled_at IS NULL AND s.end_at>=$5 AND s.id<>ALL($4::uuid[]) AND l.completed_at IS NULL)))
   GROUP BY e.id,r.revision,r.title ORDER BY e.id LIMIT 1`,[id,user,skill.failed_at,replaceIds,now]);
  if(!lessons.length){if(module.canPractice)await assessment("practice",id,"Prática: "+skill.title,null);else gaps.push({skill:skill.title,reason:"Sem nova lição elegível; consulte prática independente"});continue;}
  const lesson=lessons[0];
  candidates.push({kind:"lesson",id:lesson.id,skill:id,title:lesson.title.slice(0,120),revision:lesson.revision,minutes:Math.max(15,Math.min(45,10+Math.ceil(lesson.words/600)*5)),
    priority:skill.failed_at?90:skill.attempts?60+Math.round(20*skill.errors/skill.attempts):50,due:null,reason:skill.failed_at?"Reforço após avaliação":skill.errors?"Prioridade de lacuna observada":skill.attempts?"Continuidade após evidência objetiva":"Introdução sem evidência anterior"});
 }
 // Reserve the whole civil week, across every goal and all existing
 // noncancelled sessions, not merely the windows selected by this proposal.
 // UTC boundaries are resolved by Postgres in the chosen zone (including DST).
 const {rows:weeks}=await c.query<{window_start:Date;week:string;reserved:number}>(`
  WITH windows AS (
   SELECT start_at, date_trunc('week',start_at AT TIME ZONE $2) AS civil_week
   FROM unnest($1::timestamptz[]) AS w(start_at)
  ), bounds AS (
   SELECT start_at,civil_week,civil_week AT TIME ZONE $2 AS lo,
     (civil_week+interval '7 days') AT TIME ZONE $2 AS hi FROM windows
  )
  SELECT b.start_at window_start,b.civil_week::date::text week,
   coalesce(ceil(sum(extract(epoch FROM least(s.end_at,b.hi)-greatest(s.start_at,b.lo))) FILTER (WHERE s.id IS NOT NULL)/60),0)::int reserved
  FROM bounds b LEFT JOIN study_calendar_session s ON s.user_id=$3 AND s.cancelled_at IS NULL
   AND s.id<>ALL($4::uuid[]) AND s.end_at>b.lo AND s.start_at<b.hi
  GROUP BY b.start_at,b.civil_week ORDER BY b.start_at`,[input.windows.map(w=>w.start),input.timezone,user,replaceIds]);
 const weekByWindow=Object.fromEntries(weeks.map(w=>[w.window_start.toISOString(),w.week]));
 const reservedMinutes=Object.fromEntries(weeks.map(w=>[w.week,w.reserved]));
 const remainingMinutes=Object.fromEntries(Object.entries(reservedMinutes).map(([week,reserved])=>[week,Math.max(0,input.weeklyMinutes-reserved)]));
 const capacity={weekByWindow,remainingMinutes};
 const result=planWindows(input.windows,retained.map(s=>({start:s.start_at.toISOString(),end:s.end_at.toISOString()})),candidates,capacity);
 return {...result,weeklyCapacity:{limit:input.weeklyMinutes,reservedMinutes,remainingMinutes},gaps,replace:replace.map(s=>({id:s.id,revision:s.revision})),retained:retainedIds};
}
export function previewPlan(pool:Pool,user:string,goal:string,input:Inputs,now=new Date()){
 return calendarTransaction(pool,user,async c=>{
  const preview=await compute(c,user,goal,input,now);
  const {rows:[row]}=await c.query("INSERT INTO study_plan_proposal(user_id,goal_id,inputs,preview) VALUES($1,$2,$3,$4) RETURNING id",[user,goal,input,preview]);
  return {id:row.id,...preview};
 });
}
export function applyPlan(pool:Pool,user:string,id:string,now=new Date()){
 return calendarTransaction(pool,user,async c=>{
  const {rows:[p]}=await c.query("SELECT * FROM study_plan_proposal WHERE id=$1 AND user_id=$2 FOR UPDATE",[id,user]);
  if(!p)throw new StudyCalendarConflict("PLAN_UNAVAILABLE");
  if(p.applied_at)return {applied:true};
  if(p.expires_at<=new Date())throw new StudyCalendarConflict("PLAN_EXPIRED");
  const preview=await compute(c,user,p.goal_id,p.inputs,now);
  // PostgreSQL canonical JSONB compares semantically rather than property order.
  const equal=(await c.query("SELECT $1::jsonb=$2::jsonb AS same",[preview,p.preview])).rows[0].same;
  if(!equal)throw new StudyCalendarConflict("PLAN_CHANGED_PREVIEW_AGAIN");
  const batch=randomUUID();
  for(const old of preview.replace){
   await c.query(`INSERT INTO study_calendar_change(session_id,batch_id,old_revision,old_start_at,old_end_at,old_cancelled_at,kind) SELECT id,$2,revision,start_at,end_at,cancelled_at,'cancel' FROM study_calendar_session WHERE id=$1`,[old.id,batch]);
   await c.query("UPDATE study_calendar_session SET cancelled_at=now(),revision=revision+1 WHERE id=$1",[old.id]);
  }
  for(const slot of preview.slots){
   const {rows:[session]}=await c.query("INSERT INTO study_calendar_session(user_id,goal_id,title,start_at,end_at,plan_proposal_id) VALUES($1,$2,$3,$4,$5,$6) RETURNING id",[user,p.goal_id,slot.candidate.title,slot.start,slot.end,id]);
   if(slot.candidate.kind==="review")await c.query("INSERT INTO study_calendar_activity(session_id,user_id,flashcard_id) VALUES($1,$2,$3)",[session.id,user,slot.candidate.id]);
   else if(slot.candidate.kind==="assessment")await c.query("INSERT INTO study_assessment_activity(session_id,user_id,goal_id,kind,skill_id,maintenance_id) VALUES($1,$2,$3,$4,$5,$6)",[session.id,user,p.goal_id,slot.candidate.assessmentKind,["practice","module_check","reasoning"].includes(slot.candidate.assessmentKind??"")?slot.candidate.skill:null,slot.candidate.task??null]);
   else await c.query("INSERT INTO study_lesson_activity(session_id,user_id,entry_id,revision) VALUES($1,$2,$3,$4)",[session.id,user,slot.candidate.id,slot.candidate.revision]);
  }
  await c.query("UPDATE study_plan_proposal SET applied_at=now() WHERE id=$1",[id]);return {applied:true};
 });
}

export async function readPlan(pool:Pool,user:string,id:string){
 const {rows:[p]}=await pool.query("SELECT id,preview FROM study_plan_proposal WHERE user_id=$1 AND id=$2 AND applied_at IS NULL AND expires_at>now()",[user,id]);
 if(!p)throw new StudyCalendarConflict("PLAN_UNAVAILABLE");
 return {id:p.id,...p.preview};
}
export async function previewCivilPlan(pool:Pool,user:string,goal:string,from:string,to:string,timezone:string,start:string,end:string,weekdays:string,weeklyMinutes:number){
 if(!/^\d{2}:\d{2}$/.test(start)||!/^\d{2}:\d{2}$/.test(end)||!/^([0-6]){1,7}$/.test(weekdays)||new Set(weekdays).size!==weekdays.length||start>=end)throw new RangeError("INVALID_WINDOW");
 const {rows}=await pool.query<{start:Date;end:Date}>(`SELECT (day::date+$3::time) AT TIME ZONE $5 AS start,(day::date+$4::time) AT TIME ZONE $5 AS end
   FROM generate_series($1::date,$2::date,interval '1 day') AS day WHERE extract(dow FROM day)::int=ANY($6::int[]) ORDER BY day`,[from,to,start,end,timezone,[...weekdays].map(Number)]);
 // Same deterministic API and preview/confirmation as the browser form.
 return previewPlan(pool,user,goal,{windows:rows.map(w=>({start:w.start.toISOString(),end:w.end.toISOString()})),timezone,weeklyMinutes});
}
