import type {Pool} from "pg";
import {pushEndpoint,pushKeys,pushPublicKey} from "../../packages/domain/web-push.ts";
import {EditorialConflict} from "./editorial.ts";
export async function pushConfig(pool:Pool,user:string){
 const key=pushPublicKey();
 const {rows:[row]}=await pool.query("SELECT count(*)::int n FROM review_push_subscription WHERE user_id=$1",[user]);
 return {enabled:key!==null,publicKey:key,devices:row.n};
}
export async function savePushSubscription(pool:Pool,user:string,input:{endpoint:string;p256dh:string;auth:string}){
 if(!pushPublicKey())throw new EditorialConflict("PUSH_DISABLED");
 const endpoint=pushEndpoint(input.endpoint),keys=pushKeys(input.p256dh,input.auth);
 const c=await pool.connect();
 try{
  await c.query("BEGIN");await c.query("SELECT id FROM atlas_user WHERE id=$1 FOR UPDATE",[user]);
  const {rows:[count]}=await c.query("SELECT count(*)::int n FROM review_push_subscription WHERE user_id=$1 AND endpoint<>$2",[user,endpoint]);
  if(count.n>=10)throw new EditorialConflict("PUSH_DEVICE_LIMIT");
  const {rowCount}=await c.query(`INSERT INTO review_push_subscription(user_id,endpoint,p256dh,auth)
   VALUES($1,$2,$3,$4) ON CONFLICT(endpoint) DO UPDATE SET p256dh=excluded.p256dh,auth=excluded.auth
   WHERE review_push_subscription.user_id=excluded.user_id`,[user,endpoint,keys.p256dh,keys.auth]);
  if(!rowCount)throw new EditorialConflict("PUSH_ENDPOINT_IN_USE");
  await c.query("COMMIT");
 }catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}
 return pushConfig(pool,user);
}
export async function removePushSubscription(pool:Pool,user:string,endpoint:string){
 // An owner can revoke an old subscription even after provider/config changes.
 await pool.query("DELETE FROM review_push_subscription WHERE user_id=$1 AND endpoint=$2",[user,endpoint]);
 return pushConfig(pool,user);
}
export async function removeAllPushSubscriptions(pool:Pool,user:string){
 await pool.query("DELETE FROM review_push_subscription WHERE user_id=$1",[user]);
 return pushConfig(pool,user);
}
