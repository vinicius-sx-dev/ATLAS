import type {Pool} from "pg";
import {observeBkt} from "../../packages/domain/bkt.ts";
import {diagnosticPrior} from "../../packages/domain/diagnostic.ts";
import {EditorialDenied} from "./editorial.ts";
export async function evidenceProfile(pool:Pool,user:string,goal:string){
 const c=await pool.connect();
 try{
  await c.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  if(!(await c.query("SELECT 1 FROM student_goal WHERE id=$1 AND user_id=$2",[goal,user])).rowCount)throw new EditorialDenied();
  const {rows:skills}=await c.query<{id:string;title:string;subject:string}>(`SELECT s.id,s.title,s.subject FROM student_goal_skill gs JOIN curriculum_skill s ON s.id=gs.skill_id WHERE gs.goal_id=$1 ORDER BY s.subject,s.title,s.id`,[goal]);
  const {rows}=await c.query<{skill_id:string;source_kind:string;family:string|null;score:string|null;independent:boolean;human_reviewed:boolean|null;occurred_at:Date;id:string}>(`
   SELECT skill_id,source_kind,family,score,independent,human_reviewed,occurred_at,id FROM current_learning_evidence
   WHERE user_id=$1 AND skill_id=ANY($2::uuid[]) ORDER BY occurred_at,id`,[user,skills.map(s=>s.id)]);
  const report=skills.map(skill=>{
   const evidence=rows.filter(r=>r.skill_id===skill.id),families=new Set<string>();
   let estimate:number|null=null,correct=0,objective=0,formative=0,memory=0;
   for(const row of evidence){
    if(row.source_kind==="fsrs"){memory++;continue;}
    if(!row.independent||row.score===null||row.family===null){formative++;continue;}
    if(families.has(row.family))continue;families.add(row.family);
    const score=Number(row.score);if(score!==0&&score!==1)continue;
    estimate=observeBkt(estimate,score===1,diagnosticPrior);objective++;correct+=score;
   }
   return {...skill,estimatedMastery:estimate,objective,correct,formative,memory,independentFamilies:families.size};
  });
  await c.query("COMMIT");return {policy:"bkt-observational-v1",skills:report};
 }catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}
}
