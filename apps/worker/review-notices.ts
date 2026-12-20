import type {Pool} from "pg";
import {randomUUID} from "node:crypto";
import {sealMailToken,openMailToken} from "../../packages/db/mail-payload.ts";
import type {createSmtp} from "./smtp.ts";

export async function scheduleReviewNotices(pool:Pool,key:Buffer,now=new Date()){
 const c=await pool.connect();
 try{
  await c.query("BEGIN");
  const {rows}=await c.query<{id:string;user_id:string;due_at:Date;email_enabled:boolean}>(`
   SELECT m.id,g.user_id,m.due_at,coalesce(p.email_enabled,false) AS email_enabled
   FROM learning_maintenance m JOIN student_goal g ON g.id=m.goal_id JOIN atlas_user u ON u.id=g.user_id
   LEFT JOIN review_notification_preference p ON p.user_id=g.user_id
   LEFT JOIN review_notice n ON n.maintenance_id=m.id AND n.due_at=m.due_at
   WHERE m.status='accepted' AND m.assessment_id IS NULL AND m.due_at<=$1 AND u.verified_at IS NOT NULL
     AND (n.id IS NULL OR (p.email_enabled AND n.mail_id IS NULL))
   ORDER BY m.due_at,m.id LIMIT 50 FOR UPDATE OF m SKIP LOCKED`,[now]);
  let queued=0;
  for(const task of rows){
   const {rows:[notice]}=await c.query<{id:string;mail_id:string|null}>(`INSERT INTO review_notice(maintenance_id,due_at,created_at)
    VALUES($1,$2,$3) ON CONFLICT(maintenance_id,due_at) DO UPDATE SET due_at=excluded.due_at RETURNING id,mail_id`,[task.id,task.due_at,now]);
   if(task.email_enabled&&!notice.mail_id){
    const id=randomUUID(),payload=sealMailToken(key,id,notice.id);
    await c.query(`INSERT INTO mail_outbox(id,user_id,dedupe_key,kind,encrypted_payload,created_at,run_at,expires_at)
     VALUES($1,$2,$3,'study_review',$4,$5,$5,$5::timestamptz+interval '24 hours')`,[id,task.user_id,"review:"+notice.id,payload,now]);
    await c.query("UPDATE review_notice SET mail_id=$2 WHERE id=$1",[notice.id,id]);queued++;
   }
  }
  await c.query("COMMIT");return {notices:rows.length,queued};
 }catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}
}

export async function sendReviewMail(pool:Pool,smtp:ReturnType<typeof createSmtp>,key:Buffer,publicUrl:URL,now=new Date()):Promise<"idle"|"accepted"|"retry"|"expired">{
 if(!["http:","https:"].includes(publicUrl.protocol)||(process.env.NODE_ENV==="production"&&publicUrl.protocol!=="https:"))throw new Error("Invalid APP_PUBLIC_URL");
 // Cancel revoked or obsolete work before claiming. An in-flight SMTP delivery
 // cannot be recalled; only an expired lease is eligible for another worker.
 await pool.query(`UPDATE mail_outbox j SET status='expired',encrypted_payload=NULL,lease_expires_at=NULL
  WHERE j.kind='study_review' AND (j.status IN ('queued','retry') OR j.status='sending' AND j.lease_expires_at<=$1)
  AND (j.expires_at<=$1 OR NOT EXISTS(
    SELECT 1 FROM review_notice n JOIN learning_maintenance m ON m.id=n.maintenance_id
    JOIN student_goal g ON g.id=m.goal_id JOIN review_notification_preference p ON p.user_id=g.user_id
    JOIN atlas_user u ON u.id=g.user_id
    WHERE n.mail_id=j.id AND g.user_id=j.user_id AND m.status='accepted' AND m.assessment_id IS NULL
      AND m.due_at=n.due_at AND p.email_enabled AND u.verified_at IS NOT NULL
  ))`,[now]);
 const {rows:[job]}=await pool.query<{id:string;encrypted_payload:Buffer;attempts:number;email:string;goal_id:string;notice_id:string}>(`
  WITH picked AS (
   SELECT j.id,g.id AS goal_id,n.id AS notice_id,u.email FROM mail_outbox j
   JOIN review_notice n ON n.mail_id=j.id JOIN learning_maintenance m ON m.id=n.maintenance_id
   JOIN student_goal g ON g.id=m.goal_id AND g.user_id=j.user_id JOIN atlas_user u ON u.id=g.user_id
   JOIN review_notification_preference p ON p.user_id=g.user_id
   WHERE j.kind='study_review' AND j.expires_at>$1 AND m.status='accepted' AND m.assessment_id IS NULL
      AND m.due_at=n.due_at AND p.email_enabled AND u.verified_at IS NOT NULL AND
      (j.status IN ('queued','retry') AND j.run_at<=$1 OR j.status='sending' AND j.lease_expires_at<=$1)
   ORDER BY j.run_at,j.id LIMIT 1 FOR UPDATE OF j SKIP LOCKED
  ) UPDATE mail_outbox j SET status='sending',lease_expires_at=$1::timestamptz+interval '2 minutes',attempts=j.attempts+1
    FROM picked WHERE j.id=picked.id RETURNING j.id,j.encrypted_payload,j.attempts,picked.email,picked.goal_id,picked.notice_id`,[now]);
 if(!job)return "idle";
 try{
  if(openMailToken(key,job.id,job.encrypted_payload)!==job.notice_id)throw new Error("Invalid notice");
  // Re-check consent after claiming, before handing mail to SMTP.
  const valid=await pool.query(`SELECT 1 FROM review_notice n JOIN learning_maintenance m ON m.id=n.maintenance_id JOIN student_goal g ON g.id=m.goal_id
    JOIN review_notification_preference p ON p.user_id=g.user_id WHERE n.id=$1 AND p.email_enabled AND m.status='accepted'
      AND m.assessment_id IS NULL AND m.due_at=n.due_at`,[job.notice_id]);
  if(!valid.rowCount){
   await pool.query("UPDATE mail_outbox SET status='expired',encrypted_payload=NULL,lease_expires_at=NULL WHERE id=$1 AND status='sending' AND attempts=$2",[job.id,job.attempts]);return "expired";
  }
  const link=new URL("/trilha",publicUrl);link.searchParams.set("goal",job.goal_id);
  const safeLink=link.href.replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;");
  await smtp.deliver({id:job.id,to:job.email,subject:"Revisão opcional disponível no Atlas",text:"Sua revisão agendada está disponível. Acesse "+link.href+" para iniciar, adiar ou recusar.",html:`<p>Sua revisão opcional está disponível.</p><p><a href="${safeLink}">Abrir trilha no Atlas</a></p>`});
 }catch{
  const delay=[60,300,900][job.attempts-1]??900;
  await pool.query(`UPDATE mail_outbox SET status=CASE WHEN attempts>=4 THEN 'failed' ELSE 'retry' END,lease_expires_at=NULL,
     run_at=$3::timestamptz+make_interval(secs=>$4),encrypted_payload=CASE WHEN attempts>=4 THEN NULL ELSE encrypted_payload END
    WHERE id=$1 AND attempts=$2 AND status='sending'`,[job.id,job.attempts,now,delay]);return "retry";
 }
 await pool.query("UPDATE mail_outbox SET status='accepted',encrypted_payload=NULL,lease_expires_at=NULL WHERE id=$1 AND status='sending' AND attempts=$2",[job.id,job.attempts]);
 return "accepted";
}
