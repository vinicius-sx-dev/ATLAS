// Editorial planning only: local content availability is not mastery or eligibility.
import {orderCurriculum,CurriculumError} from "./curriculum.ts";
type Skill={id:string;prerequisiteIds:readonly string[];deficits:readonly string[]};
export function candidatePrerequisites(skills:readonly Skill[]){
 const byId=new Map(skills.map(s=>[s.id,s]));
 const blockers=new Map<string,string[]>();
 try{
  const order=orderCurriculum(skills,skills.map(s=>s.id));
  for(const id of order){
   const skill=byId.get(id)!,missing=new Set<string>();
   for(const prerequisite of skill.prerequisiteIds){
    if(byId.get(prerequisite)!.deficits.length)missing.add(prerequisite);
    for(const blocker of blockers.get(prerequisite)!)missing.add(blocker);
   }
   blockers.set(id,[...missing].sort());
  }
 }catch(e){
  if(!(e instanceof CurriculumError))throw e;
  // A malformed draft must not look reachable or prevent reviewing other matrices.
  return {verified:false,error:e.code,withPrerequisiteClosure:0,skills:skills.map(s=>({id:s.id,blockedBy:null}))};
 }
 return {verified:true,error:null,withPrerequisiteClosure:skills.filter(s=>!s.deficits.length&&!blockers.get(s.id)!.length).length,
  skills:skills.map(s=>({id:s.id,blockedBy:blockers.get(s.id)!}))};
}
