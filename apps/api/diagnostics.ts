import type {Pool,PoolClient} from 'pg';
import {diagnosticPolicy, diagnosticProfile, selectDiagnostic, type Candidate, type Observation} from '../../packages/domain/diagnostic.ts';
import {validateQuestionLevel} from "./question-level.ts";
import {EditorialDenied} from './editorial.ts';
export class DiagnosticConflict extends Error {}
type Actor = {id:string;role:string};
export const objectiveReviewStates=["all","pending","returned","published","retired"] as const;
export const objectiveReviewPurposes=["all","diagnostic","practice","module_check","proficiency","retention","simulation","institutional_mixed"] as const;
type ObjectivePage={offset:number;limit:number;query:string;skillCode?:string;state?:string;purpose?:string};
export async function diagnosticItems(pool:Pool,actor:Actor,page:ObjectivePage={offset:0,limit:100,query:""}) {
  if (!['editor','reviewer','admin'].includes(actor.role)) throw new EditorialDenied();
  const skillCode=page.skillCode??"",state=page.state??"all",purpose=page.purpose??"all";
  if(skillCode.length>160||!objectiveReviewStates.some(v=>v===state)||!objectiveReviewPurposes.some(v=>v===purpose))throw new RangeError("INVALID_OBJECTIVE_FILTER");
  const {rows}=await pool.query(`SELECT d.*,s.title AS skill,s.code AS skill_code,r.retired_at,r.reason AS retirement_reason FROM diagnostic_item d JOIN curriculum_skill s ON s.id=d.skill_id LEFT JOIN objective_item_retirement r ON r.item_id=d.id
    WHERE ($1::text<>'editor' OR d.author_id=$2)
    AND ($3='' OR strpos(lower(concat_ws(' ',d.prompt,d.family,s.title,s.code,d.purpose)),lower($3))>0)
    AND ($6='' OR lower(s.code)=lower($6))
    AND ($7='all' OR $7='pending' AND d.published_at IS NULL AND d.return_reason IS NULL AND r.retired_at IS NULL OR $7='returned' AND d.return_reason IS NOT NULL OR $7='published' AND d.published_at IS NOT NULL AND r.retired_at IS NULL OR $7='retired' AND r.retired_at IS NOT NULL)
    AND ($8='all' OR d.purpose=$8)
    ORDER BY d.published_at NULLS FIRST,d.id LIMIT $4 OFFSET $5`,[actor.role,actor.id,page.query,page.limit+1,page.offset,skillCode,state,purpose]);
  return {items:rows.slice(0,page.limit),hasMore:rows.length>page.limit,offset:page.offset};
}
type ObjectiveDraft = {skill:string;family:string;prompt:string;options:string[];correct:number;difficulty:number;seconds:number;source:string;rights:string;solution:string;purpose?:string;dimension?:string;level?:string;levelReason?:string};

function objectiveFields(input:ObjectiveDraft) {
  const purpose=input.purpose??"diagnostic",dimension=input.dimension??"application";
  const classification=validateQuestionLevel(input.level,input.levelReason);
  if(!["diagnostic","practice","module_check","proficiency","retention","simulation","institutional_mixed"].includes(purpose)||!["application","transfer"].includes(dimension))throw new RangeError("INVALID_POOL");
  const url=URL.parse(input.source);
  if (!input.solution?.trim()||input.solution.trim().length<20||input.solution.length>8000||!url || url.protocol!=='https:' || url.username || url.password || input.source.length>2048 || !input.rights.trim() || input.rights.length>1000 || !/^[a-z0-9-]{1,120}$/.test(input.family) || !input.prompt.trim() || input.prompt.length>8000 || !(input.options.length===4&&purpose!=="institutional_mixed"||(["simulation","institutional_mixed"].includes(purpose)&&input.options.length===5)) || new Set(input.options.map(x=>x.trim())).size!==input.options.length || input.options.some(x=>!x.trim()||x.length>1500) || !Number.isInteger(input.correct)||input.correct<0||input.correct>=input.options.length||![1,2,3].includes(input.difficulty)||!Number.isInteger(input.seconds)||input.seconds<30||input.seconds>240) throw new RangeError('INVALID_ITEM');
  return {purpose,dimension,classification,source:url.href,solution:input.solution.trim()};
}
export async function draftDiagnosticItem(pool:Pool,actor:Actor,input:ObjectiveDraft) {
 if (!["editor","admin"].includes(actor.role)) throw new EditorialDenied();
 const {purpose,dimension,classification,source,solution}=objectiveFields(input);
  const {rows:[item]}=await pool.query(`INSERT INTO diagnostic_item(skill_id,family,prompt,options,correct_index,difficulty,expected_seconds,source_url,rights,author_id,purpose,dimension,solution,academic_level,level_reason)
    SELECT id,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15 FROM curriculum_skill WHERE id=$1 RETURNING id`,[input.skill,input.family,input.prompt,input.options,input.correct,input.difficulty,input.seconds,source,input.rights,actor.id,purpose,dimension,solution,classification.level,classification.reason]);
  if (!item) throw new RangeError('UNKNOWN_SKILL');
  return item;
}
export async function editDiagnosticItem(pool:Pool,actor:Actor,id:string,revision:number,input:ObjectiveDraft) {
 if (!["editor","admin"].includes(actor.role)) throw new EditorialDenied();
 if(!Number.isInteger(revision)||revision<1||revision>=2147483647)throw new RangeError("INVALID_OBJECTIVE_REVISION");
 const {purpose,dimension,classification,source,solution}=objectiveFields(input);
 // The item's scope and assessment slots are stable across editorial edits.
 // The same statement serializes author edits and reviewer publication.
 const {rows:[item]}=await pool.query(`UPDATE diagnostic_item SET
  prompt=$4,options=$5,correct_index=$6,expected_seconds=$7,source_url=$8,rights=$9,solution=$10,
  academic_level=$11,level_reason=$12,return_reason=NULL,editorial_revision=editorial_revision+1
  WHERE id=$1 AND author_id=$2 AND editorial_revision=$3 AND published_at IS NULL
   AND skill_id=$13 AND family=$14 AND purpose=$15 AND dimension=$16 AND difficulty=$17
   AND cardinality(options)=cardinality($5::text[])
  RETURNING id,editorial_revision`,
  [id,actor.id,revision,input.prompt,input.options,input.correct,input.seconds,source,input.rights,solution,
   classification.level,classification.reason,input.skill,input.family,purpose,dimension,input.difficulty]);
 if(!item)throw new DiagnosticConflict("OBJECTIVE_DRAFT_CHANGED_OR_UNAVAILABLE");
 return {id:item.id,revision:item.editorial_revision};
}
export async function publishDiagnosticItem(pool:Pool,actor:Actor,id:string,revision=1) {
  if (!['reviewer','admin'].includes(actor.role)) throw new EditorialDenied();
  const result=await pool.query(`UPDATE diagnostic_item SET reviewer_id=$2,published_at=now() WHERE id=$1 AND author_id<>$2 AND published_at IS NULL AND solution IS NOT NULL AND return_reason IS NULL AND editorial_revision=$3`,[id,actor.id,revision]);
  if (!result.rowCount) throw new DiagnosticConflict('ITEM_UNAVAILABLE_OR_SELF_REVIEW');
}
export async function returnDiagnosticItem(pool:Pool,actor:Actor,id:string,revision:number,reason:string) {
 if (!["reviewer","admin"].includes(actor.role)) throw new EditorialDenied();
 if (!Number.isInteger(revision)||revision<1||revision>=2147483647) throw new RangeError("INVALID_OBJECTIVE_REVISION");
 const note=reason.trim();
 if(note.length<20||note.length>2000)throw new RangeError("OBJECTIVE_RETURN_REASON_REQUIRED");
 const result=await pool.query(`WITH returned AS (
  UPDATE diagnostic_item SET return_reason=$4,editorial_revision=editorial_revision+1
  WHERE id=$1 AND author_id<>$2 AND editorial_revision=$3 AND published_at IS NULL AND return_reason IS NULL
  RETURNING id
 )
 INSERT INTO objective_review_return(item_id,revision,reviewer_id,reason)
 SELECT id,$3,$2,$4 FROM returned`,[id,actor.id,revision,note]);
 if(!result.rowCount)throw new DiagnosticConflict("OBJECTIVE_DRAFT_CHANGED_OR_UNAVAILABLE");
 return {returned:true,revision:revision+1};
}
export async function retireDiagnosticItem(pool:Pool,actor:Actor,id:string,reason:string){
 if(!["editor","reviewer","admin"].includes(actor.role))throw new EditorialDenied();
 if(reason.trim().length<20||reason.length>1000)throw new RangeError("RETIREMENT_REASON_REQUIRED");
 const c=await pool.connect();
 try{
  await c.query("BEGIN");
  const {rows:[item]}=await c.query("SELECT author_id,published_at FROM diagnostic_item WHERE id=$1 FOR UPDATE",[id]);
  if(!item||actor.role==="editor"&&item.author_id!==actor.id)throw new EditorialDenied();
  if(!item.published_at)throw new DiagnosticConflict("ITEM_NOT_PUBLISHED");
  const result=await c.query("INSERT INTO objective_item_retirement(item_id,actor_id,reason) VALUES($1,$2,$3) ON CONFLICT(item_id) DO NOTHING",[id,actor.id,reason.trim()]);
  if(!result.rowCount)throw new DiagnosticConflict("ITEM_ALREADY_RETIRED");
  await c.query("COMMIT");return {retired:true};
 }catch(error){await c.query("ROLLBACK");throw error;}finally{c.release();}
}
type Session={id:string;goal_id:string;policy:string;status:string;revision:number;budget_seconds:number;consumed_seconds:number;active_since:Date|null};
async function tick(client:PoolClient,s:Session,now:Date) {
  if(s.status!=='active') return;
  const elapsed=Math.max(0,Math.floor((now.getTime()-s.active_since!.getTime())/1000));
  if(!elapsed) return;
  s.consumed_seconds=Math.min(s.budget_seconds,s.consumed_seconds+elapsed);
  s.active_since=new Date(s.active_since!.getTime()+elapsed*1000);
  if(s.consumed_seconds===s.budget_seconds) {
    s.status='finished'; s.active_since=null; s.revision++;
    await client.query(`UPDATE diagnostic_response SET status='timeout',answered_at=$2 WHERE session_id=$1 AND status='current'`,[s.id,now]);
  }
  await client.query(`UPDATE diagnostic_session SET consumed_seconds=$2,active_since=$3,status=$4,revision=$5 WHERE id=$1`,[s.id,s.consumed_seconds,s.active_since,s.status,s.revision]);
}
async function observations(client:PoolClient,goal:string) {
  // Materialize the commit-time ledger before selecting within this transaction.
  await client.query("SET CONSTRAINTS ledger_diagnostic IMMEDIATE");
  return (await client.query<Observation>(`SELECT observed.skill_id,score=1 AS correct,sk.subject FROM (
    SELECT DISTINCT ON(family) skill_id,score,occurred_at,source_key FROM current_learning_evidence
    WHERE source_kind='diagnostic' AND independent AND score IN(0,1) AND family IS NOT NULL
      AND user_id=(SELECT user_id FROM student_goal WHERE id=$1)
      AND skill_id IN(SELECT skill_id FROM student_goal_skill WHERE goal_id=$1)
    ORDER BY family,occurred_at,source_key
  ) observed JOIN curriculum_skill sk ON sk.id=observed.skill_id ORDER BY occurred_at,source_key`,[goal])).rows;
}
async function pick(client:PoolClient,s:Session) {
  if(s.status!=='active') return;
  if((await client.query(`SELECT 1 FROM diagnostic_response WHERE session_id=$1 AND status='current'`,[s.id])).rowCount) return;
  const {rows}=await client.query<Candidate>(`SELECT i.id,i.skill_id,i.family,i.difficulty,i.expected_seconds,sk.subject,
      (SELECT count(*)::int FROM curriculum_prerequisite p WHERE p.matrix_id=g.matrix_id AND p.prerequisite_id=i.skill_id) AS impact
    FROM diagnostic_item i JOIN curriculum_skill sk ON sk.id=i.skill_id JOIN student_goal_skill gs ON gs.skill_id=i.skill_id JOIN student_goal g ON g.id=gs.goal_id
    WHERE g.id=$1 AND i.purpose='diagnostic' AND i.published_at IS NOT NULL AND NOT EXISTS(SELECT 1 FROM objective_item_retirement r WHERE r.item_id=i.id) AND NOT EXISTS(SELECT 1 FROM objective_family_exposure x WHERE x.user_id=g.user_id AND x.family=i.family) AND NOT EXISTS(SELECT 1 FROM editorial_entry e WHERE e.kind='open_question' AND e.family=i.family) FOR SHARE OF i`,[s.goal_id]);
  const next=selectDiagnostic(rows,await observations(client,s.goal_id),s.budget_seconds-s.consumed_seconds,s.policy);
  if(!next) {
    s.status='finished';s.active_since=null;s.revision++;
    await client.query(`UPDATE diagnostic_session SET status='finished',active_since=NULL,revision=$2 WHERE id=$1`,[s.id,s.revision]);return;
  }
  await client.query(`INSERT INTO diagnostic_response(session_id,item_id,position,selection_reason,status)
    SELECT $1,$2,coalesce(max(position),0)+1,$3,'current' FROM diagnostic_response WHERE session_id=$1`,[s.id,next.candidate.id,next.reason]);
}
export async function diagnosticOperation(pool:Pool,user:string,input:{goal:string;operation:string;revision?:number;response?:string;choice?:number;budget?:number},now=new Date()) {
  const client=await pool.connect();
  try {
    await client.query('BEGIN');
    // Serialize all diagnostics of a learner, including cross-goal exposure.
    await client.query('SELECT id FROM atlas_user WHERE id=$1 FOR UPDATE',[user]);
    const goal=(await client.query('SELECT id FROM student_goal WHERE id=$1 AND user_id=$2',[input.goal,user])).rows[0];
    if(!goal) throw new EditorialDenied();
    if(["start","resume"].includes(input.operation)&&(await client.query(`SELECT 1 FROM written_exam_attempt WHERE user_id=$1 AND status='active' AND deadline_at>$2
      UNION ALL SELECT 1 FROM exam_attempt WHERE user_id=$1 AND status='active' AND deadline_at>$2
      UNION ALL SELECT 1 FROM reasoning_assignment WHERE user_id=$1 AND submitted_at IS NULL AND deadline_at>$2
      UNION ALL SELECT 1 FROM learning_assessment a JOIN student_goal g ON g.id=a.goal_id WHERE g.user_id=$1 AND a.status='active' AND a.deadline_at>$2
      UNION ALL SELECT 1 FROM diagnostic_session d JOIN student_goal g ON g.id=d.goal_id WHERE g.user_id=$1 AND g.id<>$3 AND d.status='active'
        AND d.active_since+(d.budget_seconds-d.consumed_seconds)*interval '1 second'>$2`,[user,now,input.goal])).rowCount)throw new DiagnosticConflict("ASSESSMENT_ALREADY_ACTIVE");
    let s=(await client.query<Session>('SELECT * FROM diagnostic_session WHERE goal_id=$1 ORDER BY created_at DESC,id DESC LIMIT 1 FOR UPDATE',[input.goal])).rows[0];
    if(input.operation==='start' && !s) {
      const budget=input.budget??1200;
      if(![1200,1800,2400].includes(budget)) throw new RangeError('INVALID_BUDGET');
      s=(await client.query<Session>(`INSERT INTO diagnostic_session(goal_id,policy,status,budget_seconds,active_since) VALUES($1,$2,'active',$3,$4) RETURNING *`,[input.goal,diagnosticPolicy,budget,now])).rows[0];
    }
    if(!s) {await client.query('COMMIT');return {session:null};}
    await tick(client,s,now);
    if(!['read','start'].includes(input.operation)&&s.status!=='finished') {
      if(input.revision!==s.revision) throw new DiagnosticConflict('STALE_DIAGNOSTIC');
      if(input.operation==='answer'||input.operation==='skip') {
        if(s.status!=='active') throw new DiagnosticConflict('DIAGNOSTIC_PAUSED');
        const choice=input.operation==='answer'?input.choice:null;
        if(choice!==null && (!Number.isInteger(choice)||choice!<0||choice!>3)) throw new RangeError('INVALID_CHOICE');
        const result=await client.query(`UPDATE diagnostic_response r SET status=$3, choice=$4,correct=CASE WHEN $4::int IS NULL THEN NULL ELSE i.correct_index=$4 END,answered_at=$5
          FROM diagnostic_item i WHERE r.item_id=i.id AND r.session_id=$1 AND r.id=$2 AND r.status='current'`,[s.id,input.response,input.operation==='answer'?'answered':'skipped',choice,now]);
        if(!result.rowCount) throw new DiagnosticConflict('ITEM_NOT_CURRENT');
      } else if(input.operation==='pause' && s.status==='active') {s.status='paused';s.active_since=null;}
      else if(input.operation==='resume' && s.status==='paused') {s.status='active';s.active_since=now;}
      else if(input.operation==='finish') {s.status='finished';s.active_since=null;await client.query(`UPDATE diagnostic_response SET status='skipped',answered_at=$2 WHERE session_id=$1 AND status='current'`,[s.id,now]);}
      else throw new DiagnosticConflict('INVALID_DIAGNOSTIC_TRANSITION');
      s.revision++;
      await client.query(`UPDATE diagnostic_session SET status=$2,active_since=$3,revision=$4 WHERE id=$1`,[s.id,s.status,s.active_since,s.revision]);
    }
    await pick(client,s);
    const current=(await client.query(`SELECT r.id,r.position,r.selection_reason,i.prompt,i.options,i.expected_seconds FROM diagnostic_response r JOIN diagnostic_item i ON i.id=r.item_id WHERE r.session_id=$1 AND r.status='current'`,[s.id])).rows[0]??null;
    const profile=diagnosticProfile(await observations(client,input.goal));
    const skills=(await client.query<{id:string;title:string;subject:string}>(`SELECT s.id,s.title,s.subject FROM student_goal_skill gs JOIN curriculum_skill s ON s.id=gs.skill_id WHERE gs.goal_id=$1 ORDER BY s.subject,s.title`,[input.goal])).rows;
    const report=s.status==='finished'?skills.map(skill=>({...skill,estimatedMastery:profile.get(skill.id)?.estimate??null,observations:profile.get(skill.id)?.count??0})):null;
    await client.query('COMMIT');
    return {session:{id:s.id,status:s.status,revision:s.revision,remainingSeconds:s.budget_seconds-s.consumed_seconds,policy:s.policy},current,report};
  } catch(e) {await client.query('ROLLBACK');throw e;} finally {client.release();}
}
