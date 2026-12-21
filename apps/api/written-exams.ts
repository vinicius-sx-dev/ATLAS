import {createHash} from "node:crypto";
import type {Pool,PoolClient} from "pg";
import {EditorialDenied} from "./editorial.ts";
import {ExamConflict} from "./exams.ts";
import {validateMarks} from "./open-attempts.ts";
import {institutionalResult} from "../../packages/domain/institutional-exam.ts";
import {itaSecondPhaseResult} from "../../packages/domain/ita-written-format.ts";
import {cpnuMorningSubject,writtenSessionFormat} from "../../packages/domain/written-exam-format.ts";
type Actor={id:string;role:string};
type Clock=Date|(()=>Date);
const nowOf=(clock:Clock)=>typeof clock==="function"?clock():clock;
const hash=(x:unknown)=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const owner=(a:Actor)=>{if(!["editor","reviewer","admin"].includes(a.role))throw new EditorialDenied();};
const reviewer=(a:Actor)=>{if(!["reviewer","admin"].includes(a.role))throw new EditorialDenied();};
async function tx<T>(pool:Pool,fn:(c:PoolClient)=>Promise<T>){const c=await pool.connect();try{await c.query("BEGIN");const result=await fn(c);await c.query("COMMIT");return result;}catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}}
async function lockStudent(c:PoolClient,user:string){if(!(await c.query("SELECT 1 FROM atlas_user WHERE id=$1 AND role='student' AND verified_at IS NOT NULL FOR UPDATE",[user])).rowCount)throw new EditorialDenied();}
const formSQL=`SELECT i.position,e.id entry_id,r.revision question_revision,e.skill_id,e.family,r.title,e.owner_id,r.author_id,
 (SELECT string_agg(body,E'\\n' ORDER BY position) FROM editorial_block WHERE entry_id=e.id AND revision=r.revision AND kind='prompt') prompt
 FROM written_exam_blueprint_item i JOIN editorial_entry e ON e.id=i.entry_id JOIN editorial_revision r ON r.entry_id=e.id AND r.revision=i.question_revision
 WHERE i.blueprint_id=$1 AND e.retired_at IS NULL AND r.state='published' AND r.reviewer_id IS NOT NULL AND r.reviewer_id<>r.author_id
 AND NOT EXISTS(SELECT 1 FROM editorial_entry x WHERE x.id<>e.id AND x.family=e.family)
 AND NOT EXISTS(SELECT 1 FROM diagnostic_item d WHERE d.family=e.family)
 ORDER BY i.position FOR SHARE OF e,r`;
async function form(c:PoolClient,id:string){return (await c.query(formSQL,[id])).rows;}
async function objectiveForm(c:PoolClient,id:string){
 return (await c.query(`SELECT i.position,d.id item_id,d.skill_id,d.family FROM written_exam_objective_blueprint i JOIN diagnostic_item d ON d.id=i.item_id
 WHERE i.blueprint_id=$1 AND d.purpose='institutional_mixed' AND d.published_at IS NOT NULL AND d.reviewer_id IS NOT NULL AND d.reviewer_id<>d.author_id
 AND NOT EXISTS(SELECT 1 FROM objective_item_retirement x WHERE x.item_id=d.id)
 AND NOT EXISTS(SELECT 1 FROM diagnostic_item x WHERE x.family=d.family AND x.id<>d.id)
 AND NOT EXISTS(SELECT 1 FROM editorial_entry x WHERE x.family=d.family) ORDER BY i.position FOR SHARE OF d`,[id])).rows;
}
const mixed=(subject:string)=>!!writtenSessionFormat(subject)?.essay;
function completeForm(subject:string,written:{family:string;prompt:string}[],objectives:{family:string}[]){
 const format=writtenSessionFormat(subject);
 return !!format&&written.length===format.written+format.essay&&objectives.length===format.objective
  &&written.every(i=>i.prompt)&&new Set([...written,...objectives].map(i=>i.family)).size===written.length+objectives.length;
}

export async function writtenEditorialCatalog(pool:Pool,actor:Actor){owner(actor);
 const {rows:blueprints}=await pool.query(`SELECT b.*,m.edition,m.phase,(SELECT jsonb_agg(jsonb_build_object('id',i.entry_id,'revision',i.question_revision,'title',r.title) ORDER BY i.position) FROM written_exam_blueprint_item i JOIN editorial_revision r ON r.entry_id=i.entry_id AND r.revision=i.question_revision WHERE i.blueprint_id=b.id) items FROM written_exam_blueprint b JOIN curriculum_matrix m ON m.id=b.matrix_id WHERE $1<>'editor' OR b.author_id=$2 ORDER BY b.title,b.version DESC`,[actor.role,actor.id]);
 const {rows:matrices}=await pool.query("SELECT m.id,m.objective,m.edition,m.phase,array_agg(s.subject ORDER BY s.position) subjects FROM curriculum_matrix m  CROSS JOIN (VALUES ('Matemática',1),('Física',2),('Química',3),('Português',4),('Língua Portuguesa',5)) s(subject,position)  WHERE written_matrix_matches(s.subject,m.id) AND m.published_at IS NOT NULL AND m.retired_at IS NULL  GROUP BY m.id ORDER BY m.objective,m.version DESC");
 const {rows:questions}=await pool.query(`SELECT e.id,r.revision,r.title,s.subject,ms.matrix_id FROM editorial_entry e JOIN editorial_revision r ON r.entry_id=e.id AND r.state='published' JOIN curriculum_skill s ON s.id=e.skill_id JOIN curriculum_matrix_skill ms ON ms.skill_id=s.id WHERE e.assessment_purpose='institutional_written' AND e.retired_at IS NULL AND ms.matrix_id=ANY($1::uuid[]) ORDER BY s.subject,r.title`,[matrices.map(m=>m.id)]);
 const {rows:objectives}=await pool.query(`SELECT d.id,d.prompt,d.options,d.correct_index,d.solution,d.source_url,d.rights,ms.matrix_id FROM diagnostic_item d JOIN curriculum_skill s ON s.id=d.skill_id JOIN curriculum_matrix_skill ms ON ms.skill_id=s.id
 WHERE d.purpose='institutional_mixed' AND d.published_at IS NOT NULL AND written_essay_subject(s.subject) AND ms.matrix_id=ANY($1::uuid[]) AND written_matrix_matches(s.subject,ms.matrix_id)
 AND NOT EXISTS(SELECT 1 FROM objective_item_retirement x WHERE x.item_id=d.id) ORDER BY d.id`,[matrices.map(m=>m.id)]);
 for(const b of blueprints)b.objectives=(await pool.query(`SELECT d.id,d.prompt,d.options,d.correct_index,d.solution,d.source_url,d.rights FROM written_exam_objective_blueprint i JOIN diagnostic_item d ON d.id=i.item_id WHERE i.blueprint_id=$1 ORDER BY i.position`,[b.id])).rows;
 return {blueprints,matrices,questions,objectives};
}
export async function draftWrittenBlueprint(pool:Pool,actor:Actor,input:{matrix:string;subject:string;title:string;items:{id:string;revision:number}[];objectives?:string[]}){
 if(!["editor","admin"].includes(actor.role))throw new EditorialDenied();
 const format=writtenSessionFormat(input.subject);
 const items=input.items,objectives=input.objectives??[];
 if(!uuid.test(input.matrix)||!format||!input.title.trim()||input.title.length>160)throw new RangeError("INVALID_WRITTEN_BLUEPRINT");
 if(items.length!==format.written+format.essay||new Set(items.map(i=>i.id)).size!==items.length||items.some(i=>!uuid.test(i.id)||!Number.isInteger(i.revision)||i.revision<1)
  ||objectives.length!==format.objective||new Set(objectives).size!==objectives.length||objectives.some(i=>!uuid.test(i)))throw new RangeError("INVALID_WRITTEN_BLUEPRINT");
 return tx(pool,async c=>{
  const {rows:[m]}=await c.query("SELECT id FROM curriculum_matrix WHERE id=$1 AND published_at IS NOT NULL AND retired_at IS NULL AND written_matrix_matches($2,id)",[input.matrix,input.subject]);
  if(!m)throw new ExamConflict("MATRIX_UNAVAILABLE");
  await c.query("SELECT pg_advisory_xact_lock(hashtext($1))",[input.matrix+":"+input.subject+":"+input.title.trim()]);
  const {rows:[b]}=await c.query("INSERT INTO written_exam_blueprint(matrix_id,subject,title,version,author_id) SELECT $1,$2,$3,coalesce(max(version),0)+1,$4 FROM written_exam_blueprint WHERE matrix_id=$1 AND subject=$2 AND title=$3 RETURNING id,version",[input.matrix,input.subject,input.title.trim(),actor.id]);
  for(const [position,item] of items.entries()){
   const {rowCount}=await c.query(`INSERT INTO written_exam_blueprint_item(blueprint_id,position,entry_id,question_revision)
    SELECT $1,$2,e.id,r.revision FROM editorial_entry e JOIN editorial_revision r ON r.entry_id=e.id JOIN curriculum_skill s ON s.id=e.skill_id JOIN curriculum_matrix_skill ms ON ms.skill_id=s.id
    WHERE e.id=$3 AND r.revision=$4 AND e.assessment_purpose='institutional_written' AND e.retired_at IS NULL AND r.state='published' AND ms.matrix_id=$5 AND s.subject=$6`,[b.id,position+1,item.id,item.revision,input.matrix,format.writtenSubject]);
   if(!rowCount)throw new ExamConflict("WRITTEN_QUESTION_OUTSIDE_SCOPE");
  }
  for(const [i,id] of objectives.entries()){
   if(!(await c.query(`INSERT INTO written_exam_objective_blueprint(blueprint_id,position,item_id)
    SELECT $1,$2,d.id FROM diagnostic_item d JOIN curriculum_skill s ON s.id=d.skill_id JOIN curriculum_matrix_skill ms ON ms.skill_id=s.id
    WHERE d.id=$3 AND d.purpose='institutional_mixed' AND d.published_at IS NOT NULL AND s.subject=$5 AND ms.matrix_id=$4
    AND NOT EXISTS(SELECT 1 FROM objective_item_retirement x WHERE x.item_id=d.id)`,[b.id,i+2,id,input.matrix,input.subject])).rowCount)throw new ExamConflict("MIXED_QUESTION_OUTSIDE_SCOPE");
  }
  return b;
 });
}
export async function writtenBlueprintAction(pool:Pool,actor:Actor,id:string,action:string){
 reviewer(actor);return tx(pool,async c=>{
  const {rows:[b]}=await c.query("SELECT * FROM written_exam_blueprint WHERE id=$1 FOR UPDATE",[id]);if(!b)throw new ExamConflict("WRITTEN_BLUEPRINT_UNAVAILABLE");
  if(action==="retire"&&b.published_at&&!b.retired_at){await c.query("UPDATE written_exam_blueprint SET retired_at=now() WHERE id=$1",[id]);return {ok:true};}
  if(action!=="publish"||b.published_at||b.retired_at)throw new ExamConflict("WRITTEN_BLUEPRINT_UNAVAILABLE");
  if(b.author_id===actor.id)throw new EditorialDenied();
  const f=await form(c,id);
  const o=await objectiveForm(c,id);
  if(!completeForm(b.subject,f,o))throw new ExamConflict("WRITTEN_POOL_UNAVAILABLE");
  if(mixed(b.subject)&&!(await c.query("SELECT 1 FROM editorial_block WHERE entry_id=$1 AND revision=$2 AND kind='rubric' GROUP BY entry_id HAVING count(*)=5 AND bool_and(points=20)",[f[0].entry_id,f[0].question_revision])).rowCount)throw new ExamConflict("RUBRIC_UNAVAILABLE");
  await c.query("UPDATE written_exam_blueprint SET reviewer_id=$2,published_at=now() WHERE id=$1",[id,actor.id]);return {ok:true};
 });
}
async function expire(c:PoolClient,user:string,now:Date){await c.query("UPDATE written_exam_attempt SET status='expired',finished_at=deadline_at,revision=revision+1 WHERE user_id=$1 AND status='active' AND deadline_at<=$2",[user,now]);}
async function view(c:PoolClient,user:string,id:string,now:Date){
 const {rows:[a]}=await c.query(`SELECT a.id,a.goal_id,a.status,a.revision,a.deadline_at,a.finished_at,b.title,b.subject,b.version
 FROM written_exam_attempt a JOIN written_exam_blueprint b ON b.id=a.blueprint_id WHERE a.id=$1 AND a.user_id=$2`,[id,user]);if(!a)throw new EditorialDenied();
 const done=a.status!=="active";
 const {rows:items}=await c.query(`SELECT r.position,v.title,r.answer,r.saved_at,
 (SELECT string_agg(body,E'\\n' ORDER BY position) FROM editorial_block WHERE entry_id=r.entry_id AND revision=r.question_revision AND kind='prompt') prompt,
 x.score::float8 score,x.correction_state,
 CASE WHEN $2 AND x.correction_state IN('resolved','blank') THEN (SELECT jsonb_agg(jsonb_build_object('kind',b.kind,'body',b.body,'points',b.points,'url',b.url,'rights',b.rights) ORDER BY b.position) FROM editorial_block b WHERE b.entry_id=r.entry_id AND b.revision=r.question_revision AND b.kind IN('rubric','reference')) ELSE NULL END solution,
 CASE WHEN $2 AND x.correction_state='resolved' THEN (SELECT jsonb_agg(jsonb_build_object('marks',g.marks,'score',g.score::numeric/10,'zero_reason',g.zero_reason) ORDER BY g.sequence) FROM written_exam_grade g WHERE g.attempt_id=r.attempt_id AND g.position=r.position) ELSE NULL END feedback
 FROM written_exam_response r JOIN editorial_revision v ON v.entry_id=r.entry_id AND v.revision=r.question_revision
 LEFT JOIN written_exam_resolved x ON x.attempt_id=r.attempt_id AND x.position=r.position WHERE r.attempt_id=$1 ORDER BY r.position`,[id,done]);
 const format=writtenSessionFormat(a.subject)!;
 if(format.essay){
  const {rows:objective}=await c.query(`SELECT r.position,d.prompt,d.options,r.choice,r.answered_at,
   CASE WHEN $2 THEN d.correct_index ELSE NULL END correct_index,CASE WHEN $2 THEN d.solution ELSE NULL END explanation,
   CASE WHEN $2 THEN d.source_url ELSE NULL END source_url,CASE WHEN $2 THEN d.rights ELSE NULL END rights
   FROM written_exam_objective_response r JOIN diagnostic_item d ON d.id=r.item_id WHERE r.attempt_id=$1 ORDER BY r.position`,[id,done]);
  const essay=items[0];
  if(done&&essay?.correction_state==='resolved'){
   const {rows:[panel]}=await c.query(`SELECT p.score::float8/10 score,p.marks,p.zero_reason,p.rationale FROM written_essay_panel p JOIN written_essay_panel_vote v USING(attempt_id,position,version)
   WHERE p.attempt_id=$1 GROUP BY p.attempt_id,p.position,p.version HAVING count(*)=3 AND bool_and(v.approved) ORDER BY p.version DESC LIMIT 1`,[id]);
   if(panel)essay.panel=panel;
  }
  const objectiveCorrect=objective.filter(i=>i.choice!==null&&i.choice===i.correct_index).length;
  const essayScore=essay?.score??null,complete=done&&objective.length===format.objective&&essayScore!==null;
  const blank=objective.filter(i=>i.choice===null).length+items.filter(i=>!i.answer.trim()).length;
  const objectiveItems=objective.map(i=>({...i,kind:"objective",title:a.subject,answer:i.choice===null?"":String(i.choice)}));
  const essayItems=items.map(i=>({...i,kind:"essay"}));
  const objectiveScore=objectiveCorrect*10/format.objective;
  const result=!done?null:a.subject===cpnuMorningSubject?{
   complete,blank,score:null,objectiveCorrect,objectiveTotal:format.objective,
   essayScore:essayScore===null?null:essayScore*10,essayScale:100,note:format.scoring,
  }:{
   complete,blank,score:complete?(objectiveScore+essayScore)/2:null,
   objectiveCorrect,objectiveScore,essayScore,portugueseThreshold:essayScore===null?null:objectiveCorrect>=6&&essayScore>=4,
  };
  return {attempt:{...a,remainingSeconds:Math.max(0,Math.ceil((+a.deadline_at-+now)/1000))},items:[...objectiveItems,...essayItems],result};
 }
 const complete=done&&items.length===10&&items.every(i=>i.score!==null);
 return {attempt:{...a,remainingSeconds:Math.max(0,Math.ceil((+a.deadline_at-+now)/1000))},items,result:done?{complete,blank:items.filter(i=>!i.answer.trim()).length,score:complete?items.reduce((sum,i)=>sum+i.score,0)/10:null}:null};
}
export async function writtenCatalog(pool:Pool,user:string,goal:string,clock:Clock){
 return tx(pool,async c=>{await lockStudent(c,user);await expire(c,user,nowOf(clock));
  if(!(await c.query("SELECT 1 FROM student_goal WHERE user_id=$1 AND id=$2",[user,goal])).rowCount)throw new EditorialDenied();
  const {rows:blueprints}=await c.query(`SELECT b.id,b.title,b.subject,b.version,
   (SELECT count(*)=CASE WHEN written_essay_subject(b.subject) THEN 1 ELSE 10 END AND bool_and(e.retired_at IS NULL AND r.state='published' AND EXISTS(SELECT 1 FROM student_goal_skill gs WHERE gs.goal_id=g.id AND gs.skill_id=e.skill_id)
      AND NOT EXISTS(SELECT 1 FROM written_exam_response x WHERE x.user_id=$1 AND x.family=e.family)) FROM written_exam_blueprint_item i JOIN editorial_entry e ON e.id=i.entry_id JOIN editorial_revision r ON r.entry_id=e.id AND r.revision=i.question_revision WHERE i.blueprint_id=b.id)
   AND (NOT written_essay_subject(b.subject) OR (SELECT count(*)=15 AND bool_and(d.published_at IS NOT NULL AND NOT EXISTS(SELECT 1 FROM objective_item_retirement x WHERE x.item_id=d.id)
      AND EXISTS(SELECT 1 FROM student_goal_skill gs WHERE gs.goal_id=g.id AND gs.skill_id=d.skill_id)
      AND NOT EXISTS(SELECT 1 FROM objective_family_exposure x WHERE x.user_id=$1 AND x.family=d.family))
      FROM written_exam_objective_blueprint i JOIN diagnostic_item d ON d.id=i.item_id WHERE i.blueprint_id=b.id)) available
   FROM written_exam_blueprint b JOIN student_goal g ON g.matrix_id=b.matrix_id JOIN curriculum_matrix m ON m.id=b.matrix_id
   WHERE g.id=$2 AND b.published_at IS NOT NULL AND b.retired_at IS NULL AND m.retired_at IS NULL ORDER BY b.subject,b.title,b.version`,[user,goal]);
  const {rows:history}=await c.query(`SELECT a.id,a.status,a.started_at,b.title,b.subject,b.version FROM written_exam_attempt a JOIN written_exam_blueprint b ON b.id=a.blueprint_id WHERE a.user_id=$1 AND (a.goal_id=$2 OR a.status='active') ORDER BY a.started_at DESC LIMIT 100`,[user,goal]);
  const {rows:[scope]}=await c.query("SELECT m.objective,m.edition,m.phase FROM student_goal g JOIN curriculum_matrix m ON m.id=g.matrix_id WHERE g.id=$1",[goal]);
  let phaseSummary=null;
  if(scope.objective==="ITA"&&scope.edition==="2027"&&scope.phase==="Segunda fase"){
   const {rows:latest}=await c.query(`SELECT DISTINCT ON(b.subject) a.id,b.subject,a.status FROM written_exam_attempt a JOIN written_exam_blueprint b ON b.id=a.blueprint_id
    WHERE a.user_id=$1 AND a.goal_id=$2 ORDER BY b.subject,a.started_at DESC,a.id DESC`,[user,goal]);
   const written:Record<"Matemática"|"Física"|"Química",(number|null)[]>={"Matemática":Array(10).fill(null),"Física":Array(10).fill(null),"Química":Array(10).fill(null)};
   let portugueseCorrect=null,essayScore=null;
   for(const a of latest){
    if(a.status==="active")continue;
    if(a.subject==="Português"){
     const {rows:[o]}=await c.query(`SELECT count(*)::int total,count(*) FILTER(WHERE r.choice=d.correct_index)::int correct
       FROM written_exam_objective_response r JOIN diagnostic_item d ON d.id=r.item_id WHERE r.attempt_id=$1`,[a.id]);
     if(o.total===15)portugueseCorrect=o.correct;
     const {rows:[essay]}=await c.query("SELECT score::float8 score FROM written_exam_resolved WHERE attempt_id=$1 AND position=1",[a.id]);
     essayScore=essay?.score??null;
    }else if(Object.hasOwn(written,a.subject)){
     const {rows:marks}=await c.query("SELECT position,score::float8 score FROM written_exam_resolved WHERE attempt_id=$1 ORDER BY position",[a.id]);
     for(const mark of marks)written[a.subject as keyof typeof written][mark.position-1]=mark.score;
    }
   }
   const {rows:[first]}=await c.query(`SELECT a.id,a.status FROM exam_attempt a JOIN exam_blueprint b ON b.id=a.blueprint_id JOIN student_goal g ON g.id=a.goal_id JOIN curriculum_matrix m ON m.id=g.matrix_id
     WHERE a.user_id=$1 AND b.format_policy='ita-2027-phase1' AND m.objective='ITA' AND m.edition='2027' AND m.phase='Primeira fase' ORDER BY a.started_at DESC,a.id DESC LIMIT 1`,[user]);
   let firstPhaseMean=null;
   if(first&&first.status!=="active"){
    const {rows}=await c.query<{subject:string;choice:number|null;correct_index:number}>("SELECT s.subject,i.choice,i.correct_index FROM exam_attempt_item i JOIN curriculum_skill s ON s.id=i.skill_id WHERE i.attempt_id=$1",[first.id]);
    firstPhaseMean=institutionalResult("ita-2027-phase1",rows)?.itaIndicativeMean??null;
   }
   phaseSummary={...itaSecondPhaseResult({written,portugueseCorrect,essayScore,firstPhaseMean}),firstPhaseMean,firstPhaseAttempt:first??null,attempts:latest};
  }
  return {blueprints:blueprints.map(b=>{
   const format=writtenSessionFormat(b.subject)!;
   return {...b,durationSeconds:format.seconds,writtenQuestions:format.written,objectiveQuestions:format.objective,essayQuestions:format.essay};
  }),history,phaseSummary};
 });
}
export async function readWrittenExam(pool:Pool,user:string,id:string,clock:Clock){return tx(pool,async c=>{await lockStudent(c,user);const now=nowOf(clock);await expire(c,user,now);return view(c,user,id,now);});}
export async function startWrittenExam(pool:Pool,user:string,input:{goal:string;blueprint:string;request:string},clock:Clock){
 return tx(pool,async c=>{await lockStudent(c,user);const now=nowOf(clock);await expire(c,user,now);
  const {rows:[replay]}=await c.query("SELECT id,goal_id,blueprint_id FROM written_exam_attempt WHERE user_id=$1 AND start_request=$2",[user,input.request]);
  if(replay){if(replay.goal_id!==input.goal||replay.blueprint_id!==input.blueprint)throw new ExamConflict("REQUEST_REUSED");return view(c,user,replay.id,now);}
  if((await c.query(`SELECT 1 FROM written_exam_attempt WHERE user_id=$1 AND status='active'
    UNION ALL SELECT 1 FROM exam_attempt WHERE user_id=$1 AND status='active' AND deadline_at>$2
    UNION ALL SELECT 1 FROM reasoning_assignment WHERE user_id=$1 AND submitted_at IS NULL AND deadline_at>$2
    UNION ALL SELECT 1 FROM learning_assessment a JOIN student_goal g ON g.id=a.goal_id WHERE g.user_id=$1 AND a.status='active' AND a.deadline_at>$2
    UNION ALL SELECT 1 FROM diagnostic_session d JOIN student_goal g ON g.id=d.goal_id WHERE g.user_id=$1 AND d.status='active' AND d.active_since+(d.budget_seconds-d.consumed_seconds)*interval '1 second'>$2`,[user,now])).rowCount)throw new ExamConflict("ASSESSMENT_ALREADY_ACTIVE");
  const {rows:[b]}=await c.query("SELECT b.* FROM written_exam_blueprint b JOIN student_goal g ON g.matrix_id=b.matrix_id JOIN curriculum_matrix m ON m.id=b.matrix_id WHERE g.id=$1 AND g.user_id=$2 AND b.id=$3 AND b.published_at IS NOT NULL AND b.retired_at IS NULL AND m.retired_at IS NULL FOR SHARE OF b,m",[input.goal,user,input.blueprint]);
  if(!b)throw new ExamConflict("WRITTEN_BLUEPRINT_UNAVAILABLE");
  const f=await form(c,b.id);
  const o=await objectiveForm(c,b.id);
  if(!completeForm(b.subject,f,o))throw new ExamConflict("WRITTEN_POOL_UNAVAILABLE");
  const format=writtenSessionFormat(b.subject)!;
  const {rows:skills}=await c.query("SELECT skill_id FROM student_goal_skill WHERE goal_id=$1",[input.goal]);
  if([...f,...o].some(i=>!skills.some(s=>s.skill_id===i.skill_id)))throw new ExamConflict("WRITTEN_QUESTION_OUTSIDE_SCOPE");
  if((await c.query(`SELECT 1 FROM written_exam_response WHERE user_id=$1 AND family=ANY($2::text[])
    UNION ALL SELECT 1 FROM objective_family_exposure WHERE user_id=$1 AND family=ANY($2::text[])
    UNION ALL SELECT 1 FROM reasoning_assignment WHERE user_id=$1 AND family=ANY($2::text[])
    UNION ALL SELECT 1 FROM open_attempt a JOIN editorial_entry e ON e.id=a.entry_id WHERE a.owner_id=$1 AND e.family=ANY($2::text[])`,[user,[...f,...o].map(x=>x.family)])).rowCount)throw new ExamConflict("WRITTEN_POOL_UNAVAILABLE");
  const {rows:[a]}=await c.query("INSERT INTO written_exam_attempt(user_id,goal_id,matrix_id,blueprint_id,start_request,started_at,deadline_at) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id",[user,input.goal,b.matrix_id,b.id,input.request,now,new Date(+now+format.seconds*1000)]);
  for(const i of f)await c.query("INSERT INTO written_exam_response(attempt_id,user_id,position,entry_id,question_revision,skill_id,family) VALUES($1,$2,$3,$4,$5,$6,$7)",[a.id,user,i.position,i.entry_id,i.question_revision,i.skill_id,i.family]);
  for(const i of o)await c.query("INSERT INTO written_exam_objective_response(attempt_id,user_id,position,item_id,skill_id,family) VALUES($1,$2,$3,$4,$5,$6)",[a.id,user,i.position,i.item_id,i.skill_id,i.family]);
  return view(c,user,a.id,now);
 });
}
export async function updateWrittenExam(pool:Pool,user:string,input:{id:string;operation:string;request:string;revision:number;position?:number;answer?:string},clock:Clock){
 return tx(pool,async c=>{await lockStudent(c,user);const now=nowOf(clock);await expire(c,user,now);
  const {rows:[a]}=await c.query("SELECT * FROM written_exam_attempt WHERE id=$1 AND user_id=$2 FOR UPDATE",[input.id,user]);if(!a)throw new EditorialDenied();
  const digest=hash(input),{rows:[replay]}=await c.query("SELECT digest FROM written_exam_request WHERE attempt_id=$1 AND request_id=$2",[a.id,input.request]);
  if(replay){if(replay.digest!==digest)throw new ExamConflict("REQUEST_REUSED");return view(c,user,a.id,now);}
  if(a.status!=="active")return view(c,user,a.id,now);
  if(a.revision!==input.revision)throw new ExamConflict("STALE_EXAM");
  if(input.operation==="save"){
   if(!Number.isInteger(input.position)||input.position!<1||input.position!>16||typeof input.answer!=="string"||input.answer.length>12000)throw new RangeError("INVALID_WRITTEN_RESPONSE");
   const isObjective=(await c.query("SELECT 1 FROM written_exam_objective_response WHERE attempt_id=$1 AND position=$2",[a.id,input.position])).rowCount;
   if(isObjective){
    if(input.answer!==""&&!/^[0-4]$/.test(input.answer))throw new RangeError("INVALID_MIXED_CHOICE");
    await c.query("UPDATE written_exam_objective_response SET choice=$3,answered_at=$4 WHERE attempt_id=$1 AND position=$2",[a.id,input.position,input.answer===""?null:Number(input.answer),input.answer===""?null:now]);
   }else if(!(await c.query("UPDATE written_exam_response SET answer=$3,saved_at=$4 WHERE attempt_id=$1 AND position=$2",[a.id,input.position,input.answer.trim()?input.answer:"",now])).rowCount)throw new ExamConflict("WRITTEN_QUESTION_UNAVAILABLE");
   await c.query("UPDATE written_exam_attempt SET revision=revision+1 WHERE id=$1",[a.id]);
  }else if(input.operation==="submit")await c.query("UPDATE written_exam_attempt SET revision=revision+1,status='submitted',finished_at=$2 WHERE id=$1",[a.id,now]);
  else throw new RangeError("INVALID_WRITTEN_OPERATION");
  await c.query("INSERT INTO written_exam_request VALUES($1,$2,$3)",[a.id,input.request,digest]);return view(c,user,a.id,now);
 });
}
export async function writtenReviewQueue(pool:Pool,actor:Actor){reviewer(actor);
 const {rows}=await pool.query(`SELECT x.attempt_id,x.position,b.subject,written_essay_subject(b.subject) essay,v.title,x.answer,
 (SELECT string_agg(body,E'\\n' ORDER BY position) FROM editorial_block WHERE entry_id=x.entry_id AND revision=x.question_revision AND kind='prompt') prompt,
 (SELECT jsonb_agg(jsonb_build_object('position',position,'body',body,'points',points) ORDER BY position) FROM editorial_block WHERE entry_id=x.entry_id AND revision=x.question_revision AND kind='rubric') rubric
 FROM written_exam_resolved s JOIN written_exam_response x ON x.attempt_id=s.attempt_id AND x.position=s.position JOIN written_exam_attempt a ON a.id=x.attempt_id JOIN written_exam_blueprint b ON b.id=a.blueprint_id
 JOIN editorial_revision v ON v.entry_id=x.entry_id AND v.revision=x.question_revision
 WHERE s.correction_state IN('pending','third_required') AND x.user_id<>$1 AND v.author_id<>$1 AND NOT EXISTS(SELECT 1 FROM written_exam_grade g WHERE g.attempt_id=x.attempt_id AND g.position=x.position AND g.reviewer_id=$1)
 ORDER BY a.finished_at,x.position LIMIT 100`,[actor.id]);
 const {rows:panels}=await pool.query(`SELECT x.attempt_id,x.position,b.subject,v.title,x.answer,
  (SELECT string_agg(body,E'\\n' ORDER BY position) FROM editorial_block WHERE entry_id=x.entry_id AND revision=x.question_revision AND kind='prompt') prompt,
  (SELECT jsonb_agg(jsonb_build_object('position',position,'body',body,'points',points) ORDER BY position) FROM editorial_block WHERE entry_id=x.entry_id AND revision=x.question_revision AND kind='rubric') rubric,
  (SELECT jsonb_agg(jsonb_build_object('sequence',g.sequence,'score',g.score,'marks',g.marks,'zero_reason',g.zero_reason) ORDER BY g.sequence) FROM written_exam_grade g WHERE g.attempt_id=x.attempt_id AND g.position=x.position) grades,
  p.version,p.score,p.marks,p.rationale,p.zero_reason,
  coalesce((SELECT bool_or(NOT approved) FROM written_essay_panel_vote WHERE attempt_id=x.attempt_id AND position=x.position AND version=p.version),false) rejected,
  exists(SELECT 1 FROM written_essay_panel_vote WHERE attempt_id=x.attempt_id AND position=x.position AND version=p.version AND reviewer_id=$1) voted,
  exists(SELECT 1 FROM written_exam_grade WHERE attempt_id=x.attempt_id AND position=x.position AND reviewer_id=$1) original_reviewer
  FROM written_exam_resolved s JOIN written_exam_response x ON x.attempt_id=s.attempt_id AND x.position=s.position
  JOIN written_exam_attempt a ON a.id=x.attempt_id JOIN written_exam_blueprint b ON b.id=a.blueprint_id
  JOIN editorial_revision v ON v.entry_id=x.entry_id AND v.revision=x.question_revision
  LEFT JOIN LATERAL (SELECT * FROM written_essay_panel WHERE attempt_id=x.attempt_id AND position=x.position ORDER BY version DESC LIMIT 1) p ON true
  WHERE s.correction_state='panel_required' AND x.user_id<>$1 AND v.author_id<>$1
  AND ($2='admin' OR EXISTS(SELECT 1 FROM written_exam_grade WHERE attempt_id=x.attempt_id AND position=x.position AND reviewer_id=$1)) LIMIT 100`,[actor.id,actor.role]);
 return {questions:rows,panels:panels.map(p=>({...p,canPropose:actor.role==="admin"&&!p.original_reviewer&&(!p.version||p.rejected),canVote:p.original_reviewer&&!!p.version&&!p.rejected&&!p.voted}))};
}
export async function gradeWrittenExam(pool:Pool,actor:Actor,input:{id:string;position:number;marks:unknown;zeroReason?:string}){
 reviewer(actor);return tx(pool,async c=>{
  const {rows:[x]}=await c.query(`SELECT r.*,v.author_id,b.subject FROM written_exam_response r JOIN written_exam_attempt a ON a.id=r.attempt_id JOIN written_exam_blueprint b ON b.id=a.blueprint_id JOIN editorial_revision v ON v.entry_id=r.entry_id AND v.revision=r.question_revision
  WHERE r.attempt_id=$1 AND r.position=$2 AND a.status<>'active' AND trim(r.answer)<>'' AND r.user_id<>$3 AND v.author_id<>$3 FOR UPDATE OF r`,[input.id,input.position,actor.id]);if(!x)throw new EditorialDenied();
  const {rows:prior}=await c.query<{reviewer_id:string;score:number}>("SELECT reviewer_id,score FROM written_exam_grade WHERE attempt_id=$1 AND position=$2 ORDER BY sequence",[input.id,input.position]);
  const {rows:[summary]}=await c.query("SELECT * FROM written_grade_summary WHERE attempt_id=$1 AND position=$2",[input.id,input.position]);
  if(prior.some(g=>g.reviewer_id===actor.id)||prior.length>=3||(prior.length===2&&Math.abs(prior[0].score-prior[1].score)<=20&&!(mixed(x.subject)&&(summary.criteria_disagreement||summary.zero_disagreement))))throw new ExamConflict("WRITTEN_GRADE_UNAVAILABLE");
  const {rows:rubric}=await c.query<{position:number;body:string;points:number}>("SELECT position,body,points FROM editorial_block WHERE entry_id=$1 AND revision=$2 AND kind='rubric' ORDER BY position",[x.entry_id,x.question_revision]);
  if(rubric.reduce((sum,r)=>sum+r.points,0)!==100)throw new ExamConflict("RUBRIC_UNAVAILABLE");
  const marks=validateMarks(input.marks,rubric,x.answer),score=marks.reduce((sum,m)=>sum+m.score,0);
  if(input.zeroReason&&(!mixed(x.subject)||score!==0||!["theme","genre","copying"].includes(input.zeroReason)))throw new RangeError("INVALID_ZERO_REASON");
  await c.query("INSERT INTO written_exam_grade(attempt_id,position,reviewer_id,sequence,marks,score,zero_reason) VALUES($1,$2,$3,$4,$5,$6,$7)",[input.id,input.position,actor.id,prior.length+1,JSON.stringify(marks),score,input.zeroReason??null]);return {ok:true};
 });
}
export async function expireWrittenExams(pool:Pool,now=new Date()){const {rows}=await pool.query("SELECT user_id FROM written_exam_attempt WHERE status='active' AND deadline_at<=$1 LIMIT 50",[now]);for(const row of rows)await tx(pool,async c=>{await lockStudent(c,row.user_id);await expire(c,row.user_id,now);});}

export async function writtenPanelAction(pool:Pool,actor:Actor,input:{id:string;position:number;operation:string;version:number;rationale:string;marks?:unknown;zeroReason?:string}){
 reviewer(actor);
 if(input.position!==1||input.rationale.trim().length<20||input.rationale.length>2000||!Number.isInteger(input.version)||input.version<1)throw new RangeError("INVALID_PANEL_ACTION");
 return tx(pool,async c=>{
 const {rows:[x]}=await c.query(`SELECT r.*,v.author_id FROM written_exam_response r JOIN written_exam_resolved s ON s.attempt_id=r.attempt_id AND s.position=r.position JOIN editorial_revision v ON v.entry_id=r.entry_id AND v.revision=r.question_revision
 WHERE r.attempt_id=$1 AND r.position=$2 AND s.correction_state='panel_required' AND r.user_id<>$3 AND v.author_id<>$3 FOR UPDATE OF r`,[input.id,input.position,actor.id]);
 if(!x)throw new ExamConflict("PANEL_UNAVAILABLE");
 const {rows:[latest]}=await c.query("SELECT p.version,EXISTS(SELECT 1 FROM written_essay_panel_vote v WHERE v.attempt_id=p.attempt_id AND v.position=p.position AND v.version=p.version AND NOT v.approved) rejected FROM written_essay_panel p WHERE attempt_id=$1 AND position=$2 ORDER BY version DESC LIMIT 1",[input.id,input.position]);
 const original=(await c.query("SELECT 1 FROM written_exam_grade WHERE attempt_id=$1 AND position=$2 AND reviewer_id=$3",[input.id,input.position,actor.id])).rowCount;
 if(input.operation==="propose"){
  if(actor.role!=="admin"||original)throw new EditorialDenied();
  if(input.version!==(latest?.version??0)+1||latest&&!latest.rejected)throw new ExamConflict("PANEL_UNAVAILABLE");
  const {rows:rubric}=await c.query<{position:number;body:string;points:number}>("SELECT position,body,points FROM editorial_block WHERE entry_id=$1 AND revision=$2 AND kind='rubric' ORDER BY position",[x.entry_id,x.question_revision]);
  const marks=validateMarks(input.marks,rubric,x.answer),score=marks.reduce((s,m)=>s+m.score,0);
  if(input.zeroReason&&(score!==0||!["theme","genre","copying"].includes(input.zeroReason)))throw new RangeError("INVALID_ZERO_REASON");
  await c.query("INSERT INTO written_essay_panel(attempt_id,position,version,coordinator_id,marks,score,rationale,zero_reason) VALUES($1,$2,$3,$4,$5,$6,$7,$8)",[input.id,input.position,input.version,actor.id,JSON.stringify(marks),score,input.rationale,input.zeroReason??null]);
 }else if(input.operation==="approve"||input.operation==="reject"){
  if(!original)throw new EditorialDenied();
  if(!latest||latest.version!==input.version||latest.rejected)throw new ExamConflict("PANEL_UNAVAILABLE");
  if(!(await c.query("INSERT INTO written_essay_panel_vote(attempt_id,position,version,reviewer_id,approved,rationale) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING",[input.id,input.position,input.version,actor.id,input.operation==="approve",input.rationale])).rowCount)throw new ExamConflict("PANEL_VOTE_ALREADY_RECORDED");
 }else throw new RangeError("INVALID_PANEL_ACTION");
 return {ok:true};
 });
}
