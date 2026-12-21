import {createHash,randomUUID} from "node:crypto";
import type {Pool,PoolClient} from "pg";
import {composeTimedExam,type Quota,type ExamCandidate} from "../../packages/domain/exam.ts";
import {institutionalPolicy,matchInstitutionalFormat,institutionalResult} from "../../packages/domain/institutional-exam.ts";
import {distinctGroups} from "../../packages/domain/question-family.ts";
import {EditorialDenied} from "./editorial.ts";
export class ExamConflict extends Error {}
type Actor={id:string;role:string};
type Kind="personalized_objective"|"institutional_partial_objective"|"institutional_full_objective";
const hash=(input:unknown)=>createHash("sha256").update(JSON.stringify(input)).digest("hex");
const time=(clock:Date|(()=>Date))=>typeof clock==="function"?clock():clock;
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
type Blueprint={id:string;matrix_id:string;title:string;version:number;kind:Kind;format_policy:string|null;duration_seconds:number;option_count:number;author_id:string;published_at:Date|null;retired_at:Date|null};
type Item=ExamCandidate&{prompt:string;options:string[];correct_index:number;source_url:string;rights:string;solution:string|null};
type Attempt={id:string;user_id:string;goal_id:string;blueprint_id:string;status:string;revision:number;started_at:Date;deadline_at:Date;finished_at:Date|null;form_sha256:string};
async function transaction<T>(pool:Pool,run:(c:PoolClient)=>Promise<T>){
 const c=await pool.connect();try{await c.query("BEGIN");const value=await run(c);await c.query("COMMIT");return value;}catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}
}
async function quotas(c:PoolClient,blueprint:string){
 return (await c.query<Quota>(`SELECT skill_id,difficulty,quantity FROM exam_blueprint_quota WHERE blueprint_id=$1 ORDER BY skill_id,difficulty`,[blueprint])).rows;
}
async function candidates(c:PoolClient,b:Blueprint){
 return (await c.query<Item>(`SELECT i.id,i.skill_id,i.family,i.difficulty,i.expected_seconds,i.prompt,i.options,i.correct_index,i.source_url,i.rights,i.solution
 FROM diagnostic_item i WHERE purpose='simulation' AND published_at IS NOT NULL AND NOT EXISTS(SELECT 1 FROM objective_item_retirement r WHERE r.item_id=i.id) AND cardinality(i.options)=$2
 AND EXISTS(SELECT 1 FROM exam_blueprint_quota q WHERE q.blueprint_id=$1 AND q.skill_id=i.skill_id AND q.difficulty=i.difficulty)
 AND NOT EXISTS(SELECT 1 FROM editorial_entry e WHERE e.kind='open_question' AND e.family=i.family)
 ORDER BY i.id FOR SHARE OF i`,[b.id,b.option_count])).rows;
}
async function select(c:PoolClient,b:Blueprint,user:string|null,seed:string){
 const q=await quotas(c,b.id),items=await candidates(c,b);
 const seen=user?(await c.query<{family:string;prompt:string}>(
  "SELECT DISTINCT family,prompt FROM objective_prompt_exposure WHERE user_id=$1",[user])).rows:[];
 const exposure=seen.map((row,index)=>({...row,id:`seen-${index}`,seen:true as const}));
 const known=new Map(items.map(item=>[item.id,item]));
 // The assignment solver consumes one slot per deduplicated identity of the
 // authored bank: family or exact normalized prompt. Persist original rows.
 const grouped=distinctGroups([...items,...exposure]).groups;
 const eligible=grouped.flatMap(group=>group.some(item=>"seen" in item)?[]:group.map(item=>({
  ...known.get(item.id)!,family:group[0].id,
 })));
 // Server entropy changes equivalent candidates; duration is a hard limit.
 eligible.sort((a,b)=>hash(seed+a.id).localeCompare(hash(seed+b.id)));
 const result=composeTimedExam(q,eligible,b.duration_seconds);
 if(!result.form)throw new ExamConflict(result.failure);
 const form=result.form.map(item=>known.get(item.id)!);
 const policy=institutionalPolicy(b.format_policy);
 if(policy){
  const {rows}=await c.query<{id:string;subject:string}>("SELECT id,subject FROM curriculum_skill WHERE id=ANY($1::uuid[])",[form.map(i=>i.skill_id)]);
  const subject=new Map(rows.map(s=>[s.id,s.subject]));
  const order=Object.keys(policy.sections);
  form.sort((a,b)=>order.indexOf(subject.get(a.skill_id)!)-order.indexOf(subject.get(b.skill_id)!));
 }
 return form;
}
export async function draftBlueprint(pool:Pool,actor:Actor,input:{matrix:string;title:string;kind:string;duration:number;optionCount?:number;formatPolicy?:string;source:string;rights:string;scope:string;quotas:Quota[]}){
 if(!["editor","admin"].includes(actor.role))throw new EditorialDenied();
 const url=URL.parse(input.source);
 if(!uuid.test(input.matrix)||!input.title.trim()||input.title.length>160||!["personalized_objective","institutional_partial_objective","institutional_full_objective"].includes(input.kind)||!Number.isInteger(input.duration)||input.duration<300||input.duration>21600||![4,5].includes(input.optionCount??4)||!url||url.protocol!=="https:"||url.username||url.password||input.source.length>2048||input.rights.trim().length<8||input.rights.length>1000||input.scope.trim().length<20||input.scope.length>2000||!input.quotas.length||input.quotas.length>180||input.quotas.some(q=>!uuid.test(q.skill_id)||![1,2,3].includes(q.difficulty)||!Number.isInteger(q.quantity)||q.quantity<1||q.quantity>40)||new Set(input.quotas.map(q=>q.skill_id+":"+q.difficulty)).size!==input.quotas.length||input.quotas.reduce((n,q)=>n+q.quantity,0)>180)throw new RangeError("INVALID_EXAM_BLUEPRINT");
 const policy=institutionalPolicy(input.formatPolicy);
 if((input.kind==="institutional_full_objective")!==!!policy||(input.kind!=="institutional_full_objective"&&input.formatPolicy)||policy&&url.href!==policy.source)throw new RangeError("INVALID_INSTITUTIONAL_FORMAT");
 return transaction(pool,async c=>{
  await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))",[JSON.stringify([input.matrix,input.title.trim()])]); // stable lock per blueprint series
  const {rows:[matrix]}=await c.query("SELECT objective,edition,phase FROM curriculum_matrix WHERE id=$1 AND published_at IS NOT NULL AND retired_at IS NULL",[input.matrix]);
  if(!matrix)throw new ExamConflict("MATRIX_UNAVAILABLE");
  const distinct=[...new Set(input.quotas.map(q=>q.skill_id))];
  const {rows:members}=await c.query<{skill_id:string;subject:string}>("SELECT ms.skill_id,s.subject FROM curriculum_matrix_skill ms JOIN curriculum_skill s ON s.id=ms.skill_id WHERE matrix_id=$1 AND skill_id=ANY($2::uuid[])",[input.matrix,distinct]);
  if(members.length!==distinct.length)throw new ExamConflict("EXAM_QUOTA_OUTSIDE_MATRIX");
  if(policy){
   const subjects=new Map(members.map(s=>[s.skill_id,s.subject])),counts:Record<string,number>=Object.create(null);
   for(const q of input.quotas){const subject=subjects.get(q.skill_id)!;counts[subject]=(counts[subject]??0)+q.quantity;}
   if(!matchInstitutionalFormat(input.formatPolicy,matrix,input.duration,input.optionCount??4,counts))throw new ExamConflict("INSTITUTIONAL_FORMAT_MISMATCH");
   if(!(await c.query("SELECT 1 FROM curriculum_matrix_editorial WHERE matrix_id=$1 AND state='published' AND author_id IS NOT NULL AND reviewer_id<>author_id",[input.matrix])).rowCount)throw new ExamConflict("INSTITUTIONAL_MATRIX_REVIEW_REQUIRED");
  }
  const {rows:[b]}=await c.query(`INSERT INTO exam_blueprint(matrix_id,title,version,kind,duration_seconds,source_url,rights_note,scope_note,author_id,option_count,format_policy)
  SELECT $1,$2,coalesce(max(version),0)+1,$3,$4,$5,$6,$7,$8,$9,$10 FROM exam_blueprint WHERE matrix_id=$1 AND title=$2 RETURNING id,version`,[input.matrix,input.title.trim(),input.kind,input.duration,url.href,input.rights.trim(),input.scope.trim(),actor.id,input.optionCount??4,input.formatPolicy??null]);
  for(const q of input.quotas)await c.query("INSERT INTO exam_blueprint_quota VALUES($1,$2,$3,$4,$5)",[b.id,input.matrix,q.skill_id,q.difficulty,q.quantity]);
  return b;
 });
}
export async function listBlueprints(pool:Pool,actor:Actor){
 if(!["editor","reviewer","admin"].includes(actor.role))throw new EditorialDenied();
 return (await pool.query(`SELECT b.*,m.objective,m.edition,m.phase,
  (SELECT jsonb_agg(jsonb_build_object('skill',s.title,'difficulty',q.difficulty,'quantity',q.quantity) ORDER BY s.title,q.difficulty) FROM exam_blueprint_quota q JOIN curriculum_skill s ON s.id=q.skill_id WHERE q.blueprint_id=b.id) AS quotas
  FROM exam_blueprint b JOIN curriculum_matrix m ON m.id=b.matrix_id
  WHERE $1<>'editor' OR b.author_id=$2 ORDER BY b.created_at DESC,b.id LIMIT 150`,[actor.role,actor.id])).rows;
}
export async function blueprintAction(pool:Pool,actor:Actor,id:string,operation:string){
 if(!["reviewer","admin"].includes(actor.role))throw new EditorialDenied();
 return transaction(pool,async c=>{
  const {rows:[initial]}=await c.query<Blueprint>("SELECT * FROM exam_blueprint WHERE id=$1",[id]);
  if(!initial)throw new ExamConflict("BLUEPRINT_UNAVAILABLE");
  await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))",[JSON.stringify([initial.matrix_id,initial.title])]);
  const {rows:[b]}=await c.query<Blueprint>("SELECT * FROM exam_blueprint WHERE id=$1 FOR UPDATE",[id]);
  if(operation==="publish"){
   if(b.author_id===actor.id)throw new EditorialDenied();
   if(b.published_at||b.retired_at)throw new ExamConflict("BLUEPRINT_UNAVAILABLE");
   if((await c.query("SELECT 1 FROM exam_blueprint WHERE matrix_id=$1 AND title=$2 AND version>$3 AND published_at IS NOT NULL",[b.matrix_id,b.title,b.version])).rowCount)throw new ExamConflict("NEWER_BLUEPRINT_PUBLISHED");
   if(b.format_policy){
    const {rows:[matrix]}=await c.query("SELECT objective,edition,phase FROM curriculum_matrix WHERE id=$1 AND published_at IS NOT NULL AND retired_at IS NULL",[b.matrix_id]);
    const {rows:totals}=await c.query("SELECT s.subject,sum(q.quantity)::int n FROM exam_blueprint_quota q JOIN curriculum_skill s ON s.id=q.skill_id WHERE q.blueprint_id=$1 GROUP BY s.subject",[b.id]);
    if(!matrix||!matchInstitutionalFormat(b.format_policy,matrix,b.duration_seconds,b.option_count,Object.fromEntries(totals.map(r=>[r.subject,r.n]))))throw new ExamConflict("INSTITUTIONAL_FORMAT_MISMATCH");
   }
   await select(c,b,null,"editorial-check");
   await c.query("UPDATE exam_blueprint SET retired_at=now() WHERE matrix_id=$1 AND title=$2 AND published_at IS NOT NULL AND retired_at IS NULL",[b.matrix_id,b.title]);
   await c.query("UPDATE exam_blueprint SET published_at=now(),reviewer_id=$2 WHERE id=$1",[id,actor.id]);
  }else if(operation==="retire"&&b.published_at&&!b.retired_at)await c.query("UPDATE exam_blueprint SET retired_at=now() WHERE id=$1",[id]);
  else throw new ExamConflict("BLUEPRINT_UNAVAILABLE");
  return {ok:true};
 });
}
async function settle(c:PoolClient,a:Attempt,now:Date){
 if(a.status!=="active")return;
 const expired=now>=a.deadline_at;
 await c.query("UPDATE exam_attempt SET status=$2,finished_at=$3,revision=revision+1 WHERE id=$1",[a.id,expired?"expired":"submitted",expired?a.deadline_at:now]);
 await c.query(`INSERT INTO learning_evidence_event(user_id,skill_id,source_kind,source_key,source_version,family,context,score,memory_rating,independent,human_reviewed,difficulty,occurred_at)
 SELECT * FROM exam_source_evidence WHERE source_key LIKE $1 ON CONFLICT DO NOTHING`,["exam:"+a.id+":%"]);
}
async function active(c:PoolClient,user:string,now:Date){
 const {rows:[a]}=await c.query<Attempt>("SELECT * FROM exam_attempt WHERE user_id=$1 AND status='active' FOR UPDATE",[user]);
 if(a&&now>=a.deadline_at){await settle(c,a,now);return null;}return a??null;
}
async function lockUser(c:PoolClient,user:string){
 if(!(await c.query("SELECT id FROM atlas_user WHERE id=$1 AND role='student' AND verified_at IS NOT NULL FOR UPDATE",[user])).rowCount)throw new EditorialDenied();
}
async function view(c:PoolClient,user:string,id:string,now:Date){
 const {rows:[a]}=await c.query("SELECT a.*,b.title,b.version,b.kind,b.format_policy FROM exam_attempt a JOIN exam_blueprint b ON b.id=a.blueprint_id WHERE a.id=$1 AND a.user_id=$2",[id,user]);
 if(!a)throw new EditorialDenied();
 const finished=a.status!=="active";
 const {rows:items}=await c.query(`SELECT position,skill_id,s.title AS skill,s.subject,difficulty,prompt,options,choice,flagged,expected_seconds,
 CASE WHEN $2 THEN correct_index ELSE NULL END AS correct_index,
 CASE WHEN $2 THEN source_url ELSE NULL END AS source_url,
 CASE WHEN $2 THEN rights ELSE NULL END AS rights,CASE WHEN $2 THEN solution ELSE NULL END AS solution
 FROM exam_attempt_item i JOIN curriculum_skill s ON s.id=i.skill_id WHERE attempt_id=$1 ORDER BY position`,[id,finished]);
 const result=finished?{
  correct:items.filter(i=>i.choice!==null&&i.choice===i.correct_index).length,
  wrong:items.filter(i=>i.choice!==null&&i.choice!==i.correct_index).length,
  blank:items.filter(i=>i.choice===null).length,
  total:items.length,
  institutional:institutionalResult(a.format_policy,items),
  skills:[...new Set(items.map(i=>i.skill_id))].map(id=>{const rows=items.filter(i=>i.skill_id===id);return {id,title:rows[0].skill,total:rows.length,correct:rows.filter(i=>i.choice===i.correct_index&&i.choice!==null).length,blank:rows.filter(i=>i.choice===null).length};})
 }:null;
 return {attempt:{id:a.id,title:a.title,version:a.version,kind:a.kind,formatPolicy:a.format_policy,goal:a.goal_id,status:a.status,revision:a.revision,startedAt:a.started_at,deadlineAt:a.deadline_at,finishedAt:a.finished_at,remainingSeconds:Math.max(0,Math.ceil((a.deadline_at.getTime()-now.getTime())/1000)),formHash:finished?a.form_sha256:null},items,result};
}
export async function examCatalog(pool:Pool,user:string,goal:string,clock:Date|(()=>Date)=()=>new Date()){
 return transaction(pool,async c=>{
  await lockUser(c,user);const now=time(clock);await active(c,user,now);
  if(!(await c.query("SELECT 1 FROM student_goal WHERE id=$1 AND user_id=$2",[goal,user])).rowCount)throw new EditorialDenied();
  const {rows:blueprints}=await c.query(`SELECT b.id,b.title,b.version,b.kind,b.format_policy,b.duration_seconds,b.option_count,b.scope_note,b.source_url,
   (SELECT sum(quantity)::int FROM exam_blueprint_quota WHERE blueprint_id=b.id) AS questions,
   NOT EXISTS(SELECT 1 FROM exam_blueprint_quota q WHERE q.blueprint_id=b.id AND NOT EXISTS(SELECT 1 FROM student_goal_skill s WHERE s.goal_id=g.id AND s.skill_id=q.skill_id)) AS in_scope
   FROM exam_blueprint b JOIN student_goal g ON g.matrix_id=b.matrix_id JOIN curriculum_matrix m ON m.id=b.matrix_id
   WHERE g.id=$1 AND b.published_at IS NOT NULL AND b.retired_at IS NULL AND m.retired_at IS NULL ORDER BY b.title,b.version`,[goal]);
  const {rows:history}=await c.query(`SELECT a.id,a.status,a.started_at,a.finished_at,a.goal_id,b.title,b.version,
    CASE WHEN a.status<>'active' THEN (SELECT count(*)::int FROM exam_attempt_item i WHERE i.attempt_id=a.id AND i.choice=i.correct_index) ELSE NULL END AS correct,
    (SELECT count(*)::int FROM exam_attempt_item i WHERE i.attempt_id=a.id) AS total
    FROM exam_attempt a JOIN exam_blueprint b ON b.id=a.blueprint_id WHERE a.user_id=$1 AND (a.goal_id=$2 OR a.status='active') ORDER BY a.started_at DESC LIMIT 50`,[user,goal]);
  return {blueprints,history};
 });
}
export async function readExam(pool:Pool,user:string,id:string,clock:Date|(()=>Date)=()=>new Date()){
 return transaction(pool,async c=>{await lockUser(c,user);const now=time(clock);await active(c,user,now);return view(c,user,id,now);});
}
export async function startExam(pool:Pool,user:string,input:{goal:string;blueprint:string;request:string},clock:Date|(()=>Date)=()=>new Date()){
 return transaction(pool,async c=>{
  await lockUser(c,user);const now=time(clock);const live=await active(c,user,now);
  if((await c.query(`SELECT 1 FROM reasoning_assignment WHERE user_id=$1 AND submitted_at IS NULL AND deadline_at>$2
   UNION ALL SELECT 1 FROM written_exam_attempt WHERE user_id=$1 AND status='active' AND deadline_at>$2
   UNION ALL SELECT 1 FROM learning_assessment a JOIN student_goal g ON g.id=a.goal_id WHERE g.user_id=$1 AND a.status='active' AND a.deadline_at>$2
   UNION ALL SELECT 1 FROM diagnostic_session d JOIN student_goal g ON g.id=d.goal_id WHERE g.user_id=$1 AND d.status='active' AND d.active_since+(d.budget_seconds-d.consumed_seconds)*interval '1 second'>$2`,[user,now])).rowCount)throw new ExamConflict("ASSESSMENT_ALREADY_ACTIVE");
  const {rows:[replay]}=await c.query("SELECT id,goal_id,blueprint_id FROM exam_attempt WHERE user_id=$1 AND start_request=$2",[user,input.request]);
  if(replay){if(replay.goal_id!==input.goal||replay.blueprint_id!==input.blueprint)throw new ExamConflict("REQUEST_REUSED");return view(c,user,replay.id,now);}
  if(live)throw new ExamConflict("EXAM_ALREADY_ACTIVE");
  const {rows:[b]}=await c.query<Blueprint>(`SELECT b.* FROM exam_blueprint b JOIN student_goal g ON g.matrix_id=b.matrix_id JOIN curriculum_matrix m ON m.id=b.matrix_id
   WHERE g.id=$1 AND g.user_id=$2 AND b.id=$3 AND b.published_at IS NOT NULL AND b.retired_at IS NULL AND m.retired_at IS NULL
   AND NOT EXISTS(SELECT 1 FROM exam_blueprint_quota q WHERE q.blueprint_id=b.id AND NOT EXISTS(SELECT 1 FROM student_goal_skill s WHERE s.goal_id=g.id AND s.skill_id=q.skill_id)) FOR SHARE OF b,m`,[input.goal,user,input.blueprint]);
  if(!b)throw new ExamConflict("BLUEPRINT_OUTSIDE_GOAL_OR_UNAVAILABLE");
  const form=await select(c,b,user,randomUUID());
  const {rows:[a]}=await c.query("INSERT INTO exam_attempt(user_id,goal_id,matrix_id,blueprint_id,start_request,started_at,deadline_at,form_sha256) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id",[user,input.goal,b.matrix_id,b.id,input.request,now,new Date(now.getTime()+b.duration_seconds*1000),hash(form)]);
  for(const [index,i] of form.entries())await c.query("INSERT INTO exam_attempt_item(attempt_id,position,item_id,skill_id,family,prompt,options,correct_index,difficulty,expected_seconds,source_url,rights,solution) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)",[a.id,index+1,i.id,i.skill_id,i.family,i.prompt,i.options,i.correct_index,i.difficulty,i.expected_seconds,i.source_url,i.rights,i.solution]);
  return view(c,user,a.id,now);
 });
}
export async function updateExam(pool:Pool,user:string,input:{id:string;operation:"save"|"submit";request:string;revision:number;position?:number;choice?:number|null;flagged?:boolean},clock:Date|(()=>Date)=()=>new Date()){
 return transaction(pool,async c=>{
  await lockUser(c,user);const now=time(clock);await active(c,user,now);
  const {rows:[a]}=await c.query<Attempt>("SELECT * FROM exam_attempt WHERE id=$1 AND user_id=$2 FOR UPDATE",[input.id,user]);
  if(!a)throw new EditorialDenied();
  const fingerprint=hash([input.operation,input.revision,input.position,input.choice,input.flagged]);
  const {rows:[replay]}=await c.query("SELECT payload_sha256 FROM exam_response_request WHERE attempt_id=$1 AND request_id=$2",[a.id,input.request]);
  if(replay){if(replay.payload_sha256!==fingerprint)throw new ExamConflict("REQUEST_REUSED");return view(c,user,a.id,now);}
  // Expiration is committed even if this write came too late.
  if(a.status!=="active")return view(c,user,a.id,now);
  if(a.revision!==input.revision)throw new ExamConflict("STALE_EXAM");
  if(input.operation==="save"){
   if(!Number.isInteger(input.position)||input.position!<1||![null,0,1,2,3,4].includes(input.choice!)||typeof input.flagged!=="boolean")throw new RangeError("INVALID_EXAM_RESPONSE");
   const updated=await c.query("UPDATE exam_attempt_item SET choice=$3,flagged=$4,answered_at=CASE WHEN $3::int IS NULL THEN NULL ELSE $5::timestamptz END WHERE attempt_id=$1 AND position=$2 AND ($3::int IS NULL OR $3<cardinality(options))",[a.id,input.position,input.choice,input.flagged,now]);
   if(!updated.rowCount)throw new ExamConflict("EXAM_ITEM_UNAVAILABLE");
   await c.query("UPDATE exam_attempt SET revision=revision+1 WHERE id=$1",[a.id]);
  }else if(input.operation==="submit")await settle(c,a,now);
  else throw new RangeError("INVALID_EXAM_OPERATION");
  await c.query("INSERT INTO exam_response_request(attempt_id,request_id,operation,payload_sha256) VALUES($1,$2,$3,$4)",[a.id,input.request,input.operation,fingerprint]);
  return view(c,user,a.id,now);
 });
}
export async function expireExams(pool:Pool,now=new Date()){
 const {rows}=await pool.query<{user_id:string}>("SELECT user_id FROM exam_attempt WHERE status='active' AND deadline_at<=$1 ORDER BY deadline_at LIMIT 50",[now]);
 let closed=0;
 for(const {user_id} of rows)await transaction(pool,async c=>{
  // Same lock order as API; no blocking on a learner's ongoing write.
  if(!(await c.query("SELECT id FROM atlas_user WHERE id=$1 FOR UPDATE SKIP LOCKED",[user_id])).rowCount)return;
  const {rows:[a]}=await c.query<Attempt>("SELECT * FROM exam_attempt WHERE user_id=$1 AND status='active' AND deadline_at<=$2 FOR UPDATE",[user_id,now]);
  if(a){await settle(c,a,now);closed++;}
 });
 return closed;
}
