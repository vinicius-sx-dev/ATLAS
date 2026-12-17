import type {Pool} from "pg";
export async function authorizeResearch(pool:Pool,user:string,reference:string,validUntil:Date){
 if(!/^[a-f0-9-]{36}$/i.test(user)||!/^[A-Za-z0-9._-]{1,160}$/.test(reference)||!Number.isFinite(validUntil.getTime())||validUntil<=new Date())throw new RangeError("Invalid verified authorization");
 const c=await pool.connect();
 try{
  await c.query("BEGIN");
  if(!(await c.query("SELECT id FROM atlas_user WHERE id=$1 AND role='student' FOR UPDATE",[user])).rowCount)throw new Error("Student unavailable");
  if(!(await c.query("SELECT 1 FROM research_preference WHERE user_id=$1 AND opted_in",[user])).rowCount)throw new Error("No student opt-in");
  await c.query(`INSERT INTO research_authorization(user_id,reference,valid_until) VALUES($1,$2,$3)
   ON CONFLICT(user_id) DO UPDATE SET reference=excluded.reference,valid_until=excluded.valid_until,granted_at=now()`,[user,reference,validUntil]);
  await c.query("COMMIT");
 }catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}
}
