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
  return {verified:false,error:e.code,withPrerequisiteClosure:0,priority:[],skills:skills.map(s=>({id:s.id,blockedBy:null}))};
 }
 // Estimate the exact marginal closure gain as if all local deficits of
 // ONE skill were repaired while holding every other skill unchanged. Never
 // sum these estimates: a downstream node may require multiple repairs.
 const priority=skills.filter(s=>s.deficits.length).map(s=>{
  const downstream=skills.filter(d=>blockers.get(d.id)!.includes(s.id));
  const newlyReady=downstream.filter(d=>!d.deficits.length&&blockers.get(d.id)!.length===1).map(d=>d.id);
  if(!blockers.get(s.id)!.length)newlyReady.push(s.id);
  return {id:s.id,localDeficits:s.deficits.length,affectedDownstream:downstream.map(d=>d.id).sort(),newlyReady:newlyReady.sort()};
 }).sort((a,b)=>b.newlyReady.length-a.newlyReady.length||b.affectedDownstream.length-a.affectedDownstream.length||a.localDeficits-b.localDeficits||(a.id<b.id?-1:a.id>b.id?1:0));
 return {verified:true,error:null,priority,withPrerequisiteClosure:skills.filter(s=>!s.deficits.length&&!blockers.get(s.id)!.length).length,
  skills:skills.map(s=>({id:s.id,blockedBy:blockers.get(s.id)!}))};
}
