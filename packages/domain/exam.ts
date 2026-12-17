export type Quota={skill_id:string;difficulty:number;quantity:number};
export type ExamCandidate={id:string;skill_id:string;family:string;difficulty:number;expected_seconds:number};
// A family can legitimately be tagged to multiple skills. Assign families
// through augmenting paths, rather than falsely declaring a greedy shortfall.
export function composeExam<T extends ExamCandidate>(quotas:Quota[],items:T[]):T[]|null{
 const slots=quotas.flatMap(q=>Array.from({length:q.quantity},()=>q));
 const eligible=slots.map(q=>items.filter(i=>i.skill_id===q.skill_id&&i.difficulty===q.difficulty).sort((a,b)=>a.expected_seconds-b.expected_seconds));
 const order=slots.map((_,i)=>i).sort((a,b)=>eligible[a].length-eligible[b].length||a-b);
 const owner=new Map<string,number>(),assigned=new Map<number,T>();
 function place(slot:number,seen:Set<string>):boolean{
  for(const i of eligible[slot]){
   if(seen.has(i.family))continue;seen.add(i.family);
   const previous=owner.get(i.family);
   if(previous===undefined||place(previous,seen)){
    owner.set(i.family,slot);assigned.set(slot,i);return true;
   }
  }
  return false;
 }
 for(const slot of order)if(!place(slot,new Set()))return null;
 return slots.map((_,i)=>assigned.get(i)!);
}
