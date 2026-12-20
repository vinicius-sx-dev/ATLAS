import type {Pool,PoolClient} from "pg";
import {EditorialDenied} from "./editorial.ts";
import {AttemptConflict,validateMarks} from "./open-attempts.ts";
type Actor={id:string;role:string};
export const reasoningMinutes=30;
type Assignment={id:string;check_id:string;skill_id:string;attempt_id:string|null;deadline_at:Date;submitted_at:Date|null;state:string|null;score:number|null;human_reviewed:boolean;graded_at:Date|null;criteria_pass:boolean|null};
export async function reasoningStates(c:PoolClient,goal:string){
 return (await c.query<Assignment>(`SELECT DISTINCT ON(ra.check_id,ra.skill_id) ra.id,ra.check_id,ra.skill_id,ra.attempt_id,ra.deadline_at,ra.submitted_at,a.state,a.score,
  v.assessor_id IS NOT NULL human_reviewed,v.created_at graded_at,
  (SELECT bool_and(m.score*2>=b.points) FROM open_attempt_mark m JOIN editorial_block b ON b.entry_id=a.entry_id AND b.revision=a.question_revision AND b.position=m.criterion WHERE m.attempt_id=a.id AND m.version=a.assessment_version) criteria_pass
 FROM reasoning_assignment ra LEFT JOIN open_attempt a ON a.id=ra.attempt_id LEFT JOIN open_attempt_assessment v ON v.attempt_id=a.id AND v.version=a.assessment_version
 WHERE ra.goal_id=$1 ORDER BY ra.check_id,ra.skill_id,ra.sequence DESC`,[goal])).rows;
}
export function reasoningPassed(a:Assignment|undefined){return !!a&&a.state==="graded"&&a.human_reviewed&&(a.score??0)>=80&&a.criteria_pass===true;}

export async function finalReasoningSkills(c:PoolClient,goal:string){
 return (await c.query<{id:string;title:string}>(`SELECT gs.skill_id id,s.title FROM student_goal_skill gs JOIN curriculum_matrix_skill ms ON ms.matrix_id=gs.matrix_id AND ms.skill_id=gs.skill_id JOIN curriculum_skill s ON s.id=gs.skill_id WHERE gs.goal_id=$1 AND ms.reasoning_required ORDER BY s.title,s.id`,[goal])).rows;
}
export async function activateMaintenance(c:PoolClient,goal:string,check:string,now:Date){
 const {rows:[a]}=await c.query("SELECT id FROM learning_assessment WHERE id=$1 AND goal_id=$2 AND kind='proficiency' AND status='passed'",[check,goal]);
 if(!a)return;
 const required=await finalReasoningSkills(c,goal),states=await reasoningStates(c,goal);
 if(!required.every(skill=>reasoningPassed(states.find(w=>w.check_id===check&&w.skill_id===skill.id))))return;
 await c.query(`INSERT INTO learning_maintenance(goal_id,proficiency_id,cadence_days,due_at)
 SELECT $1,$2,step,$3::timestamptz+step*interval '1 day' FROM unnest(ARRAY[7,30,60,90]) step ON CONFLICT DO NOTHING`,[goal,check,now]);
}

export async function reasoningCandidate(c:PoolClient,user:string,skill:string){
 const {rows:[candidate]}=await c.query(`SELECT e.id,r.revision,e.family FROM editorial_entry e JOIN editorial_revision r ON r.entry_id=e.id AND r.state='published'
 WHERE e.skill_id=$1 AND e.kind='open_question' AND e.assessment_purpose='independent_reasoning' AND e.retired_at IS NULL
 AND r.author_id IS NOT NULL AND r.reviewer_id IS NOT NULL AND r.author_id<>r.reviewer_id
 AND NOT EXISTS(SELECT 1 FROM editorial_entry f WHERE f.family=e.family AND f.assessment_purpose<>'independent_reasoning')
 AND NOT EXISTS(SELECT 1 FROM objective_family_exposure x WHERE x.user_id=$2 AND x.family=e.family)
 AND NOT EXISTS(SELECT 1 FROM written_exam_response x WHERE x.user_id=$2 AND x.family=e.family)
 AND NOT EXISTS(SELECT 1 FROM reasoning_assignment x WHERE x.user_id=$2 AND x.family=e.family)
 AND NOT EXISTS(SELECT 1 FROM open_attempt a JOIN editorial_entry x ON x.id=a.entry_id WHERE a.owner_id=$2 AND x.family=e.family)
 ORDER BY e.id LIMIT 1 FOR SHARE OF e,r`,[skill,user]);
 return candidate;
}
export async function reserveReasoning(c:PoolClient,user:string,goal:string,skill:string,check:string,now:Date){
 const candidate=await reasoningCandidate(c,user,skill);
 if(!candidate)throw new AttemptConflict("INSUFFICIENT_UNSEEN_REASONING");
 const {rows:[assignment]}=await c.query(`INSERT INTO reasoning_assignment(user_id,goal_id,skill_id,check_id,entry_id,question_revision,family,started_at,deadline_at)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,[user,goal,skill,check,candidate.id,candidate.revision,candidate.family,now,new Date(now.getTime()+reasoningMinutes*60000)]);
 return assignment.id as string;
}
export async function readReasoning(pool:Pool,user:string,id:string,now:Date){
 const {rows:[row]}=await pool.query(`SELECT ra.id,ra.attempt_id,ra.deadline_at,ra.submitted_at,r.title,
  CASE WHEN ra.attempt_id IS NOT NULL OR ra.deadline_at>$3 THEN (SELECT jsonb_agg(b.body ORDER BY b.position) FROM editorial_block b WHERE b.entry_id=ra.entry_id AND b.revision=ra.question_revision AND b.kind='prompt') ELSE NULL END prompts
 FROM reasoning_assignment ra JOIN editorial_revision r ON r.entry_id=ra.entry_id AND r.revision=ra.question_revision WHERE ra.id=$1 AND ra.user_id=$2`,[id,user,now]);
 if(!row)throw new EditorialDenied();
 return row;
}
export async function submitReasoning(pool:Pool,user:string,id:string,input:{text?:string;artifact?:string},now:Date){
 const text=input.text?.trim();
 if(Boolean(text)===Boolean(input.artifact)||(text?.length??0)>12000)throw new RangeError("ONE_ANSWER_SOURCE_REQUIRED");
 const c=await pool.connect();try{
  await c.query("BEGIN");await c.query("SELECT id FROM atlas_user WHERE id=$1 FOR UPDATE",[user]);
  const {rows:[assignment]}=await c.query("SELECT * FROM reasoning_assignment WHERE id=$1 AND user_id=$2 FOR UPDATE",[id,user]);
  if(!assignment)throw new EditorialDenied();
  if(assignment.attempt_id)throw new AttemptConflict("REASONING_ALREADY_SUBMITTED");
  if(now>assignment.deadline_at||now<assignment.started_at)throw new AttemptConflict("REASONING_EXPIRED");
  const {rows:[a]}=await c.query(`INSERT INTO open_attempt(owner_id,entry_id,question_revision,artifact_id,transcript,state)
   SELECT $1,$2,$3,$4,$5,CASE WHEN $4::uuid IS NULL THEN 'ready' ELSE 'awaiting_transcription' END
   WHERE $4::uuid IS NULL OR EXISTS(SELECT 1 FROM private_answer_artifact WHERE id=$4 AND owner_id=$1)
   RETURNING id`,[user,assignment.entry_id,assignment.question_revision,input.artifact??null,text??null]);
  if(!a)throw new AttemptConflict("ARTIFACT_UNAVAILABLE");
  await c.query("UPDATE reasoning_assignment SET submitted_at=$2,attempt_id=$3 WHERE id=$1",[id,now,a.id]);
  await c.query("UPDATE study_assessment_activity SET completed_at=$2 WHERE reasoning_assignment_id=$1",[id,now]);
  await c.query("UPDATE study_session_timer SET active=false,revision=revision+1 WHERE active AND session_id IN(SELECT session_id FROM study_assessment_activity WHERE reasoning_assignment_id=$1)",[id]);
  await c.query("COMMIT");return {id:a.id};
 }catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}
}
function reviewer(actor:Actor){if(!["reviewer","admin"].includes(actor.role))throw new EditorialDenied();}
export async function reviewReasoning(pool:Pool,actor:Actor,id?:string){
 reviewer(actor);
 const {rows}=await pool.query(`SELECT ra.id,r.title,a.transcript,a.artifact_id IS NOT NULL AS has_artifact,
  (SELECT jsonb_agg(jsonb_build_object('criterion',b.position,'body',b.body,'points',b.points) ORDER BY b.position) FROM editorial_block b WHERE b.entry_id=a.entry_id AND b.revision=a.question_revision AND b.kind='rubric') marks,
  (SELECT jsonb_agg(b.body ORDER BY b.position) FROM editorial_block b WHERE b.entry_id=a.entry_id AND b.revision=a.question_revision AND b.kind='prompt') prompts
 FROM reasoning_assignment ra JOIN open_attempt a ON a.id=ra.attempt_id JOIN editorial_revision r ON r.entry_id=a.entry_id AND r.revision=a.question_revision
 WHERE a.state='ready' AND a.owner_id<>$1 AND r.author_id IS DISTINCT FROM $1 AND ($2::uuid IS NULL OR ra.id=$2)
 ORDER BY ra.submitted_at,ra.id LIMIT 100`,[actor.id,id??null]);
 if(id&&!rows.length)throw new AttemptConflict("REASONING_REVIEW_UNAVAILABLE");
 return id?rows[0]:rows.map(({id,title})=>({id,title}));
}
export async function gradeReasoning(pool:Pool,actor:Actor,id:string,input:unknown,now=new Date()){
 reviewer(actor);const c=await pool.connect();try{
  await c.query("BEGIN");
  await c.query("SELECT u.id FROM atlas_user u JOIN reasoning_assignment ra ON ra.user_id=u.id WHERE ra.id=$1 FOR UPDATE OF u",[id]);
  const {rows:[a]}=await c.query(`SELECT a.id,a.transcript,a.entry_id,a.question_revision,ra.skill_id,ra.goal_id,ra.check_id FROM reasoning_assignment ra
   JOIN open_attempt a ON a.id=ra.attempt_id JOIN editorial_revision r ON r.entry_id=a.entry_id AND r.revision=a.question_revision
   WHERE ra.id=$1 AND a.state='ready' AND a.owner_id<>$2 AND r.author_id IS DISTINCT FROM $2 FOR UPDATE OF a`,[id,actor.id]);
  if(!a)throw new AttemptConflict("REASONING_REVIEW_UNAVAILABLE");
  const {rows:rubric}=await c.query<{position:number;body:string;points:number}>("SELECT position,body,points FROM editorial_block WHERE entry_id=$1 AND revision=$2 AND kind='rubric' ORDER BY position",[a.entry_id,a.question_revision]);
  const marks=validateMarks(input,rubric,a.transcript),score=marks.reduce((sum,m)=>sum+m.score,0);
  if(!marks.length||rubric.reduce((sum,m)=>sum+m.points,0)!==100)throw new AttemptConflict("RUBRIC_UNAVAILABLE");
  await c.query("INSERT INTO open_attempt_assessment(attempt_id,version,assessor_id,score,created_at) VALUES($1,1,$2,$3,$4)",[a.id,actor.id,score,now]);
  await c.query(`INSERT INTO open_attempt_mark(attempt_id,version,criterion,score,rationale,anchor_start,anchor_end) SELECT $1,1,criterion,score,rationale,start,"end" FROM jsonb_to_recordset($2::jsonb) AS m(criterion int,score int,rationale text,start int,"end" int)`,[a.id,JSON.stringify(marks)]);
  await c.query("INSERT INTO open_attempt_evidence(attempt_id,assessment_version,skill_id) VALUES($1,1,$2)",[a.id,a.skill_id]);
  await c.query("UPDATE open_attempt SET state='graded',score=$2,assessment_version=1 WHERE id=$1",[a.id,score]);
  await activateMaintenance(c,a.goal_id,a.check_id,now);
  await c.query("COMMIT");return {score};
 }catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}
}

export async function reasoningArtifact(pool:Pool,actor:Actor,id:string){
 reviewer(actor);
 const {rows:[file]}=await pool.query<{mime:string;payload:Buffer}>(`SELECT f.mime,f.payload FROM reasoning_assignment ra JOIN open_attempt a ON a.id=ra.attempt_id
 JOIN editorial_revision r ON r.entry_id=a.entry_id AND r.revision=a.question_revision JOIN private_answer_artifact f ON f.id=a.artifact_id AND f.owner_id=a.owner_id
 WHERE ra.id=$1 AND a.state='ready' AND a.owner_id<>$2 AND r.author_id IS DISTINCT FROM $2`,[id,actor.id]);
 if(!file)throw new EditorialDenied();return file;
}
