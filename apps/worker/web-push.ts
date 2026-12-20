import webPush from "web-push";
import type {Pool} from "pg";
import type {Agent} from "node:https";
import {pushEndpoint,pushKeys,pushPublicKey} from "../../packages/domain/web-push.ts";
import {createECDH} from "node:crypto";
export function createWebPush(env:NodeJS.ProcessEnv=process.env,agent?:Agent){
 const publicKey=pushPublicKey(env);
 if(!publicKey)return null;
 const privateKey=env.WEB_PUSH_PRIVATE_KEY??"",subject=env.WEB_PUSH_SUBJECT??"";
 if(!/^[A-Za-z0-9_-]{43}$/.test(privateKey)||!/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/.test(subject))throw new Error("Invalid VAPID configuration");
 const ecdh=createECDH("prime256v1");ecdh.setPrivateKey(Buffer.from(privateKey,"base64url"));
 if(ecdh.getPublicKey().toString("base64url")!==publicKey)throw new Error("Mismatched VAPID keypair");
 if(agent&&env.NODE_ENV!=="test")throw new Error("Custom TLS agent is test-only");
 return {async deliver(subscription:{endpoint:string;p256dh:string;auth:string},notice:string){
  const endpoint=pushEndpoint(subscription.endpoint,env),keys=pushKeys(subscription.p256dh,subscription.auth);
  // No personal or curricular details in lock-screen notifications.
  return await webPush.sendNotification({endpoint,keys},JSON.stringify({kind:"review",notice}),{
    vapidDetails:{subject,publicKey,privateKey},TTL:3600,timeout:15000,contentEncoding:"aes128gcm",urgency:"normal",agent
  });
 }};
}
export async function queueReviewPush(pool:Pool,now=new Date()){
 // Opt-in does not replay old notifications; each device receives one delivery
 // per notice created after subscription, while the review is still eligible.
 const result=await pool.query(`INSERT INTO review_push_delivery(notice_id,subscription_id,run_at,expires_at)
  SELECT n.id,s.id,$1,n.created_at+interval '24 hours'
  FROM review_notice n JOIN learning_maintenance m ON m.id=n.maintenance_id JOIN student_goal g ON g.id=m.goal_id
  JOIN review_push_subscription s ON s.user_id=g.user_id JOIN atlas_user u ON u.id=g.user_id
  WHERE n.created_at>=s.created_at AND n.created_at+interval '24 hours'>$1 AND m.status='accepted'
    AND m.assessment_id IS NULL AND m.due_at=n.due_at AND u.verified_at IS NOT NULL
  ON CONFLICT(notice_id,subscription_id) DO NOTHING`,[now]);
 return result.rowCount??0;
}
export async function sendReviewPush(pool:Pool,adapter:NonNullable<ReturnType<typeof createWebPush>>,now=new Date()){
 await pool.query(`UPDATE review_push_delivery d SET status='expired',lease_expires_at=NULL WHERE
 (status IN('queued','retry') OR status='sending' AND lease_expires_at<=$1) AND
 (expires_at<=$1 OR attempts>=4 OR NOT EXISTS(SELECT 1 FROM review_notice n JOIN learning_maintenance m ON m.id=n.maintenance_id
 JOIN student_goal g ON g.id=m.goal_id JOIN review_push_subscription s ON s.user_id=g.user_id
 WHERE n.id=d.notice_id AND s.id=d.subscription_id AND m.status='accepted' AND m.assessment_id IS NULL AND m.due_at=n.due_at))`,[now]);
 const {rows:[job]}=await pool.query<{id:string;notice_id:string;subscription_id:string;attempts:number;endpoint:string;p256dh:string;auth:string}>(`
 WITH picked AS(SELECT d.id,s.endpoint,s.p256dh,s.auth FROM review_push_delivery d
 JOIN review_push_subscription s ON s.id=d.subscription_id JOIN review_notice n ON n.id=d.notice_id
 JOIN learning_maintenance m ON m.id=n.maintenance_id JOIN student_goal g ON g.id=m.goal_id AND g.user_id=s.user_id
 WHERE d.expires_at>$1 AND d.attempts<4 AND m.status='accepted' AND m.assessment_id IS NULL AND m.due_at=n.due_at
 AND (d.status IN('queued','retry') AND d.run_at<=$1 OR d.status='sending' AND d.lease_expires_at<=$1)
 ORDER BY d.run_at,d.id LIMIT 1 FOR UPDATE OF d SKIP LOCKED)
 UPDATE review_push_delivery d SET status='sending',attempts=d.attempts+1,lease_expires_at=$1::timestamptz+interval '2 minutes'
 FROM picked WHERE d.id=picked.id RETURNING d.id,d.notice_id,d.subscription_id,d.attempts,picked.endpoint,picked.p256dh,picked.auth`,[now]);
 if(!job)return "idle";
 // Revocation or completion after claim must prevent handoff. Already in-flight
 // delivery cannot be recalled. Stale leases never overwrite later attempts.
 const valid=await pool.query(`SELECT 1 FROM review_push_delivery d JOIN review_push_subscription s ON s.id=d.subscription_id
 JOIN review_notice n ON n.id=d.notice_id JOIN learning_maintenance m ON m.id=n.maintenance_id JOIN student_goal g ON g.id=m.goal_id
 WHERE d.id=$1 AND d.status='sending' AND d.attempts=$2 AND s.user_id=g.user_id AND m.status='accepted' AND m.assessment_id IS NULL AND m.due_at=n.due_at`,[job.id,job.attempts]);
 if(!valid.rowCount){await pool.query("UPDATE review_push_delivery SET status='expired',lease_expires_at=NULL WHERE id=$1 AND attempts=$2 AND status='sending'",[job.id,job.attempts]);return "expired";}
 try{
  await adapter.deliver(job,job.notice_id);
 }catch(error){
  const code=(error as {statusCode?:number}).statusCode;
  if(code===404||code===410){await pool.query("DELETE FROM review_push_subscription WHERE id=$1 AND endpoint=$2 AND p256dh=$3 AND auth=$4",[job.subscription_id,job.endpoint,job.p256dh,job.auth]);return "expired";}
  const permanent=typeof code==="number"&&code>=400&&code<500&&code!==429;
  await pool.query(`UPDATE review_push_delivery SET status=CASE WHEN attempts>=4 OR $3 THEN 'failed' ELSE 'retry' END,
  lease_expires_at=NULL,run_at=$4::timestamptz+make_interval(secs=>$5) WHERE id=$1 AND attempts=$2 AND status='sending'`,[job.id,job.attempts,permanent,now,[60,300,900][job.attempts-1]??900]);return "retry";
 }
 await pool.query("UPDATE review_push_delivery SET status='accepted',lease_expires_at=NULL WHERE id=$1 AND attempts=$2 AND status='sending'",[job.id,job.attempts]);return "accepted";
}
