import type { Pool } from "pg";
import type { ServerResponse } from "node:http";
import { once } from "node:events";
import { verifyPassword } from "./identity-secrets.ts";

// Explicit allowlist: credentials, token digests, internal leases and third-party
// assessor identities are never exported. All joins are anchored to the owner.
const sections: Record<string,string> = {
  account: "SELECT id,email,role,created_at,verified_at FROM atlas_user WHERE id=$1",
  student_identity: "SELECT nickname,avatar,leaderboard_opt_in,show_photo,encode(photo_png,'base64') AS photo_base64 FROM student_identity WHERE user_id=$1",
  material_study: "SELECT entry_id,active_seconds,completed_at FROM material_study WHERE user_id=$1",
  material_study_time: "SELECT started_at,ended_at FROM material_study_interval WHERE user_id=$1",
  material_comments: "SELECT id,entry_id,body,created_at FROM material_comment WHERE user_id=$1",
  sessions: "SELECT issued_at,expires_at,revoked_at FROM user_session WHERE user_id=$1",
  mail: "SELECT kind,status,attempts,created_at,run_at,expires_at FROM mail_outbox WHERE user_id=$1",
  goals: "SELECT * FROM student_goal WHERE user_id=$1",
  goal_skills: "SELECT s.* FROM student_goal_skill s JOIN student_goal g ON g.id=s.goal_id WHERE g.user_id=$1",
  flashcard_memory: "SELECT * FROM learner_flashcard_memory WHERE user_id=$1",
  flashcard_reviews: "SELECT * FROM flashcard_review_event WHERE user_id=$1",
  notes: "SELECT * FROM calendar_postit WHERE user_id=$1",
  calendar: "SELECT * FROM study_calendar_session WHERE user_id=$1",
  study_plan_proposals: "SELECT * FROM study_plan_proposal WHERE user_id=$1",
  study_lessons: "SELECT * FROM study_lesson_activity WHERE user_id=$1",
  calendar_activities: "SELECT * FROM study_calendar_activity WHERE user_id=$1",
  calendar_changes: "SELECT c.* FROM study_calendar_change c JOIN study_calendar_session s ON s.id=c.session_id WHERE s.user_id=$1",
  study_intervals: "SELECT * FROM study_verified_interval WHERE user_id=$1",
  study_timers: "SELECT * FROM study_session_timer WHERE user_id=$1",
  artifacts: "SELECT id,sha256,mime,encode(payload,'base64') AS base64,created_at FROM private_answer_artifact WHERE owner_id=$1",
  reasoning_assignments: "SELECT id,goal_id,skill_id,check_id,entry_id,question_revision,started_at,deadline_at,submitted_at,attempt_id FROM reasoning_assignment WHERE user_id=$1",
  open_attempts: "SELECT id,entry_id,question_revision,artifact_id,transcript,candidate,state,assessment_version,score,created_at FROM open_attempt WHERE owner_id=$1",
  assessments: "SELECT a.attempt_id,a.version,a.score,a.created_at,(a.assessor_id IS NOT NULL) AS human_review FROM open_attempt_assessment a JOIN open_attempt o ON o.id=a.attempt_id WHERE o.owner_id=$1",
  marks: "SELECT a.* FROM open_attempt_mark a JOIN open_attempt o ON o.id=a.attempt_id WHERE o.owner_id=$1",
  appeals: "SELECT a.* FROM open_attempt_appeal a JOIN open_attempt o ON o.id=a.attempt_id WHERE o.owner_id=$1",
  evidence: "SELECT a.* FROM open_attempt_evidence a JOIN open_attempt o ON o.id=a.attempt_id WHERE o.owner_id=$1",
  essays: "SELECT a.* FROM essay_attempt a JOIN open_attempt o ON o.id=a.attempt_id WHERE o.owner_id=$1",
  essay_practice: "SELECT a.* FROM essay_practice_response a JOIN open_attempt o ON o.id=a.attempt_id WHERE o.owner_id=$1",
  conversations: "SELECT * FROM assistant_conversation WHERE owner_id=$1",
  messages: "SELECT m.* FROM assistant_message m JOIN assistant_conversation c ON c.id=m.conversation_id WHERE c.owner_id=$1",
  tool_audit: "SELECT a.* FROM assistant_tool_audit a JOIN assistant_conversation c ON c.id=a.conversation_id WHERE c.owner_id=$1",
  plan_proposals: "SELECT * FROM assistant_plan_proposal WHERE owner_id=$1",
  research_preference: "SELECT policy_version,opted_in,changed_at FROM research_preference WHERE user_id=$1",
  research_authorization: "SELECT granted_at,valid_until FROM research_authorization WHERE user_id=$1",
  planned_assessments: "SELECT * FROM study_assessment_activity WHERE user_id=$1",
  learning_evidence: "SELECT * FROM learning_evidence_event WHERE user_id=$1",
  objective_corrections: "SELECT a.request_id,a.prior_event_id,a.replacement_event_id,a.reason,a.created_at FROM objective_evidence_correction a JOIN learning_evidence_event e ON e.id=a.prior_event_id WHERE e.user_id=$1",
  written_exams: "SELECT * FROM written_exam_attempt WHERE user_id=$1",
  written_exam_responses: "SELECT attempt_id,position,skill_id,answer,saved_at FROM written_exam_response WHERE user_id=$1",
  written_exam_objectives: "SELECT attempt_id,position,skill_id,choice,answered_at FROM written_exam_objective_response WHERE user_id=$1",
  written_exam_panel: "SELECT p.attempt_id,p.position,p.version,p.score,p.marks,p.rationale,p.zero_reason FROM written_essay_panel p JOIN written_exam_resolved r USING(attempt_id,position) WHERE r.user_id=$1 AND r.correction_state='resolved' AND (SELECT count(*) FROM written_essay_panel_vote v WHERE v.attempt_id=p.attempt_id AND v.position=p.position AND v.version=p.version AND v.approved)=3",
  written_exam_feedback: "SELECT g.attempt_id,g.position,g.sequence,g.score,g.marks,g.graded_at FROM written_exam_grade g JOIN written_exam_resolved r ON r.attempt_id=g.attempt_id AND r.position=g.position WHERE r.user_id=$1 AND r.correction_state='resolved'",
  written_exam_results: "SELECT attempt_id,position,score,correction_state FROM written_exam_resolved WHERE user_id=$1",
  exams: "SELECT id,goal_id,blueprint_id,start_request,status,revision,started_at,deadline_at,finished_at,CASE WHEN status<>'active' THEN form_sha256 ELSE NULL END AS form_sha256 FROM exam_attempt WHERE user_id=$1",
  exam_responses: "SELECT i.attempt_id,i.position,i.skill_id,i.choice,i.flagged,i.answered_at,CASE WHEN a.status<>'active' THEN i.correct_index ELSE NULL END AS correct_index FROM exam_attempt_item i JOIN exam_attempt a ON a.id=i.attempt_id WHERE a.user_id=$1",
  learning_assessments: "SELECT a.* FROM learning_assessment a JOIN student_goal g ON g.id=a.goal_id WHERE g.user_id=$1",
  learning_responses: "SELECT r.* FROM learning_assessment_item r JOIN learning_assessment a ON a.id=r.assessment_id JOIN student_goal g ON g.id=a.goal_id WHERE g.user_id=$1",
  review_push_devices: "SELECT id,created_at FROM review_push_subscription WHERE user_id=$1",
  review_push_deliveries: "SELECT d.notice_id,d.status,d.attempts,d.run_at FROM review_push_delivery d JOIN review_push_subscription s ON s.id=d.subscription_id WHERE s.user_id=$1",
  review_preferences: "SELECT * FROM review_notification_preference WHERE user_id=$1",
  review_notices: "SELECT n.* FROM review_notice n JOIN learning_maintenance m ON m.id=n.maintenance_id JOIN student_goal g ON g.id=m.goal_id WHERE g.user_id=$1",
  learning_maintenance: "SELECT m.* FROM learning_maintenance m JOIN student_goal g ON g.id=m.goal_id WHERE g.user_id=$1",
  diagnostic_sessions: "SELECT d.* FROM diagnostic_session d JOIN student_goal g ON g.id=d.goal_id WHERE g.user_id=$1",
  diagnostic_responses: "SELECT r.* FROM diagnostic_response r JOIN diagnostic_session d ON d.id=r.session_id JOIN student_goal g ON g.id=d.goal_id WHERE g.user_id=$1",
};

export async function exportStudent(pool:Pool,owner:string,response:ServerResponse):Promise<void>{
  const client=await pool.connect();
  try {
    await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    // Export newline-delimited JSON; each line is self-contained. Cursors keep
    // memory bounded even for large artifact collections.
    response.writeHead(200,{"Content-Type":"application/x-ndjson; charset=utf-8","Content-Disposition":'attachment; filename="atlas-dados.ndjson"'});
    const send=async (value:object)=>{
      if(response.destroyed) throw new Error("Export disconnected");
      if(!response.write(JSON.stringify(value)+"\n")) {
        const abort=new AbortController();
        const close=()=>abort.abort();
        response.once("close",close);
        try {await once(response,"drain",{signal:abort.signal});}
        finally {response.off("close",close);}
      }
    };
    await send({format:"atlas-student-export",version:1,exportedAt:new Date().toISOString()});
    for(const [section,sql] of Object.entries(sections)){
      // DECLARE supports parameters via the extended query protocol.
      await client.query("DECLARE export_rows NO SCROLL CURSOR FOR "+sql,[owner]);
      for(;;){
        const {rows}=await client.query(section==="artifacts"?"FETCH 1 FROM export_rows":"FETCH 50 FROM export_rows");
        if(!rows.length) break;
        for(const row of rows) await send({section,row});
      }
      await client.query("CLOSE export_rows");
    }
    await client.query("COMMIT");
    await send({complete:true});
    response.end();
  }catch(error){
    await client.query("ROLLBACK").catch(()=>{});
    if(response.headersSent) response.destroy();
    else throw error;
  }finally{client.release();}
}

export async function deleteStudent(pool:Pool,owner:string,password:string):Promise<boolean>{
  const client=await pool.connect();
  try{
    await client.query("BEGIN");
    const {rows:[account]}=await client.query<{password_hash:string;email:string}>(
      "SELECT password_hash,email FROM atlas_user WHERE id=$1 AND role='student' FOR UPDATE",[owner]);
    if(!account || !await verifyPassword(password,account.password_hash)){
      await client.query("ROLLBACK");return false;
    }
    // Remove account-scoped rate-limit pseudonyms as well; IP abuse counters
    // are shared and retained until expiry under the operational policy.
    const {digestToken}=await import("./identity-secrets.ts");
    await client.query("DELETE FROM auth_rate_limit WHERE right(bucket,64)=ANY($1::text[])",[[digestToken(owner),digestToken(account.email)]]);
    await client.query("DELETE FROM atlas_user WHERE id=$1",[owner]);
    await client.query("COMMIT");return true;
  }catch(error){await client.query("ROLLBACK");throw error;}
  finally{client.release();}
}
