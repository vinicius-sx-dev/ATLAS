import type {Pool} from "pg";
import {observeBkt} from "../../packages/domain/bkt.ts";
import {diagnosticPrior} from "../../packages/domain/diagnostic.ts";
import {EditorialDenied} from "./editorial.ts";
import {DiagnosticConflict} from "./diagnostics.ts";
export async function evidenceProfile(pool:Pool,user:string,goal:string){
 const c=await pool.connect();
 try{
  await c.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  if(!(await c.query("SELECT 1 FROM student_goal WHERE id=$1 AND user_id=$2",[goal,user])).rowCount)throw new EditorialDenied();
  const {rows:skills}=await c.query<{id:string;title:string;subject:string}>(`SELECT s.id,s.title,s.subject FROM student_goal_skill gs JOIN curriculum_skill s ON s.id=gs.skill_id WHERE gs.goal_id=$1 ORDER BY s.subject,s.title,s.id`,[goal]);
  const {rows}=await c.query<{skill_id:string;source_kind:string;family:string|null;score:string|null;independent:boolean;human_reviewed:boolean|null;occurred_at:Date;id:string;source_version:number;review_token:string}>(`
   SELECT skill_id,source_kind,family,score,independent,human_reviewed,occurred_at,id,source_version,review_token FROM current_learning_evidence
   WHERE user_id=$1 AND skill_id=ANY($2::uuid[]) ORDER BY occurred_at,id`,[user,skills.map(s=>s.id)]);
  const report=skills.map(skill=>{
   const evidence=rows.filter(r=>r.skill_id===skill.id),families=new Set<string>();
   let estimate:number|null=null,correct=0,objective=0,formative=0,memory=0,reasoning=0;
   for(const row of evidence){
    if(row.source_kind==="fsrs"){memory++;continue;}
    if(row.source_kind==="open"&&row.independent){reasoning++;continue;}
    if(row.independent&&row.score===null)continue; // invalidated objective observation
    if(!row.independent||row.score===null||row.family===null){formative++;continue;}
    if(families.has(row.family))continue;families.add(row.family);
    const score=Number(row.score);if(score!==0&&score!==1)continue;
    estimate=observeBkt(estimate,score===1,diagnosticPrior);objective++;correct+=score;
   }
   return {...skill,estimatedMastery:estimate,objective,correct,formative,memory,reasoning,independentFamilies:families.size,objectiveEvents:evidence.filter(r=>r.independent&&["diagnostic","objective"].includes(r.source_kind)).map(r=>({event:r.review_token,version:r.source_version,score:r.score===null?null:Number(r.score),at:r.occurred_at}))};
  });
  await c.query("COMMIT");return {policy:"bkt-observational-v1",skills:report};
 }catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}
}

// Independent reviewer correction, preserving the source response and every
// previous projection. Null invalidates the observation; it does not count as
// an incorrect answer. Lock the learner before reading the current version,
// matching the ordering of diagnostic and learning transactions.
export async function correctObjectiveEvidence(pool:Pool,actor:{id:string;role:string},input:{event:string;request:string;score:0|1|null;reason:string}){
 if(!["reviewer","admin"].includes(actor.role))throw new EditorialDenied();
 if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(input.event)||![0,1,null].includes(input.score)||input.reason.trim().length<20||input.reason.length>2000)throw new RangeError("INVALID_EVIDENCE_CORRECTION");
 const c=await pool.connect();
 try{
  await c.query("BEGIN");
  const {rows:[reviewer]}=await c.query("SELECT role FROM atlas_user WHERE id=$1",[actor.id]);
  if(!reviewer||!["reviewer","admin"].includes(reviewer.role))throw new EditorialDenied();
  const {rows:[original]}=await c.query("SELECT * FROM learning_evidence_event WHERE review_token=$1 AND independent AND source_kind IN('diagnostic','objective')",[input.event]);
  if(!original||original.user_id===actor.id)throw new EditorialDenied();
  await c.query("SELECT id FROM atlas_user WHERE id=$1 FOR UPDATE",[original.user_id]);
  const {rows:[replay]}=await c.query(`SELECT a.*,e.score,e.source_version,e.review_token FROM objective_evidence_correction a JOIN learning_evidence_event e ON e.id=a.replacement_event_id WHERE request_id=$1`,[input.request]);
  if(replay){
   if(replay.reviewer_id!==actor.id||replay.prior_event_id!==original.id||replay.reason!==input.reason.trim()||(replay.score===null?null:Number(replay.score))!==input.score)throw new DiagnosticConflict("CORRECTION_REQUEST_CONFLICT");
   await c.query("COMMIT");return {event:replay.review_token,version:replay.source_version,score:input.score,replayed:true};
  }
  const {rows:[current]}=await c.query("SELECT id FROM current_learning_evidence WHERE user_id=$1 AND source_kind=$2 AND source_key=$3",[original.user_id,original.source_kind,original.source_key]);
  if(current?.id!==original.id)throw new DiagnosticConflict("STALE_EVIDENCE_VERSION");
  const {rows:[replacement]}=await c.query(`INSERT INTO learning_evidence_event(user_id,skill_id,source_kind,source_key,source_version,family,context,score,memory_rating,independent,human_reviewed,difficulty,occurred_at)
   SELECT user_id,skill_id,source_kind,source_key,source_version+1,family,context,$2,memory_rating,independent,true,difficulty,occurred_at
   FROM learning_evidence_event WHERE id=$1 RETURNING id,source_version,review_token`,[original.id,input.score]);
  await c.query("INSERT INTO objective_evidence_correction(request_id,prior_event_id,replacement_event_id,reviewer_id,reason) VALUES($1,$2,$3,$4,$5)",[input.request,original.id,replacement.id,actor.id,input.reason.trim()]);
  await c.query("COMMIT");return {event:replacement.review_token,version:replacement.source_version,score:input.score,replayed:false};
 }catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}
}
