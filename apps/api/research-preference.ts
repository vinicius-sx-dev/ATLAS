import type {Pool} from "pg";
export async function researchPreference(pool:Pool,user:string,optedIn?:boolean){
 if(optedIn!==undefined){
  const c=await pool.connect();
  try{
   await c.query("BEGIN");
   await c.query("SELECT id FROM atlas_user WHERE id=$1 FOR UPDATE",[user]);
   await c.query(`INSERT INTO research_preference(user_id,opted_in,policy_version) VALUES($1,$2,'knowledge-research-v1')
    ON CONFLICT(user_id) DO UPDATE SET opted_in=excluded.opted_in,changed_at=now()
    WHERE research_preference.opted_in IS DISTINCT FROM excluded.opted_in`,[user,optedIn]);
   // Withdrawal requires renewed external authorization before future exports.
   if(!optedIn)await c.query("DELETE FROM research_authorization WHERE user_id=$1",[user]);
   await c.query("COMMIT");
  }catch(error){await c.query("ROLLBACK");throw error;}finally{c.release();}
 }
 const {rows:[row]}=await pool.query("SELECT opted_in,changed_at FROM research_preference WHERE user_id=$1",[user]);
 return {optedIn:row?.opted_in===true,changedAt:row?.changed_at??null,policy:"knowledge-research-v1"};
}
