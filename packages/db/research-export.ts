import {createHmac} from "node:crypto";
import type {Pool} from "pg";
// Each export is an offline snapshot. No names, answers, source URLs or user IDs
// leave the database. HMAC key must remain outside the repository.
export async function researchCorpus(pool:Pool,key:Buffer,authorization:string,synthetic:boolean){
 if(key.length!==32||!/^[A-Za-z0-9._-]{1,160}$/.test(authorization))throw new RangeError("Invalid research export authorization");
 const c=await pool.connect();
 try{
  await c.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  const {rows}=await c.query<{user_id:string;skill_id:string;family:string;at:string;correct:number}>(`
    WITH eligible AS (
      SELECT DISTINCT ON(e.user_id,e.family) e.user_id,e.skill_id,e.family,e.occurred_at,e.id,e.score
      FROM current_learning_evidence e
      JOIN research_preference p ON p.user_id=e.user_id AND p.opted_in
      JOIN research_authorization a ON a.user_id=e.user_id AND a.valid_until>transaction_timestamp()
      WHERE e.independent AND e.source_kind IN('diagnostic','objective') AND e.score IN(0,1)
        AND e.family IS NOT NULL AND e.occurred_at>=greatest(p.changed_at,a.granted_at) AND e.occurred_at<=transaction_timestamp()
      ORDER BY e.user_id,e.family,e.occurred_at,e.id
    )
    SELECT user_id,skill_id,family,floor(extract(epoch FROM occurred_at))::bigint AS at,score::int correct
    FROM eligible ORDER BY user_id,occurred_at,id`);
  const h=(kind:string,id:string)=>createHmac("sha256",key).update(kind+"\0"+id).digest("hex");
  // Preserve temporal meaning: exclude learners with ambiguous second-granularity
  // ordering, rather than inventing timestamps or adjacency.
  const grouped=new Map<string,typeof rows>();
  for(const row of rows){const list=grouped.get(row.user_id)??[];list.push(row);grouped.set(row.user_id,list);}
  let omittedLearners=0;const events:{learner:string;skill:string;item:string;at:number;correct:number}[]=[];
  for(const [user,list] of grouped){
   if(new Set(list.map(r=>r.at)).size!==list.length||list.length<2){omittedLearners++;continue;}
   for(const row of list)events.push({learner:h("learner",user),skill:h("skill",row.skill_id),item:h("family",row.family),at:Number(row.at),correct:row.correct});
  }
  await c.query("COMMIT");
  return {corpus:{source:"Atlas consented learning evidence snapshot",rights:authorization,synthetic,events},omittedLearners};
 }catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}
}
