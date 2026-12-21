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

// Only used when the ordinary matching fills the quotas but takes too long.
// A unit of flow assigns one candidate. Residual edges allow an earlier
// assignment to move when that makes room for a cheaper full form.
type Edge={to:number;remaining:number;cost:number;reverse:Edge};
function connect(graph:Edge[][],from:number,to:number,capacity:number,cost:number):Edge{
 const forward={to,remaining:capacity,cost} as Edge;
 const reverse={to:from,remaining:0,cost:-cost,reverse:forward};
 forward.reverse=reverse;
 graph[from].push(forward);
 graph[to].push(reverse);
 return forward;
}

export function composeFastestExam<T extends ExamCandidate>(quotas:Quota[],items:T[]):T[]|null{
 const families=[...new Set(items.map(i=>i.family))];
 const firstFamily=quotas.length+1,sink=firstFamily+families.length,source=0;
 const graph:Edge[][]=Array.from({length:sink+1},()=>[]);
 const familyVertices=new Map(families.map((family,i)=>[family,firstFamily+i]));
 for(const vertex of familyVertices.values())connect(graph,vertex,sink,1,0);
 const assignments=quotas.map((quota,i)=>{
  const vertex=i+1;
  connect(graph,source,vertex,quota.quantity,0);
  const eligible=new Map<string,T>();
  for(const item of items){
   if(item.skill_id!==quota.skill_id||item.difficulty!==quota.difficulty)continue;
   const previous=eligible.get(item.family);
   if(!previous||item.expected_seconds<previous.expected_seconds)eligible.set(item.family,item);
  }
  return [...eligible.values()].map(item=>({
   item,edge:connect(graph,vertex,familyVertices.get(item.family)!,1,item.expected_seconds),
  }));
 });
 const total=quotas.reduce((sum,q)=>sum+q.quantity,0);
 for(let filled=0;filled<total;filled++){
  const distance=Array<number>(graph.length).fill(Infinity);
  const predecessor=Array<Edge|undefined>(graph.length);
  const queued=new Set<number>([source]),queue=[source];
  distance[source]=0;
  for(let cursor=0;cursor<queue.length;cursor++){
   const vertex=queue[cursor];
   queued.delete(vertex);
   if(vertex===sink)continue;
   for(const edge of graph[vertex]){
    if(!edge.remaining||distance[vertex]+edge.cost>=distance[edge.to])continue;
    distance[edge.to]=distance[vertex]+edge.cost;
    predecessor[edge.to]=edge;
    if(!queued.has(edge.to)){queue.push(edge.to);queued.add(edge.to);}
   }
  }
  if(!predecessor[sink])return null;
  for(let vertex=sink;vertex!==source;){
   const edge=predecessor[vertex]!;
   edge.remaining--;
   edge.reverse.remaining++;
   vertex=edge.reverse.to;
  }
 }
 return assignments.flatMap(group=>group.filter(({edge})=>edge.remaining===0).map(({item})=>item));
}

export function composeTimedExam<T extends ExamCandidate>(quotas:Quota[],items:T[],durationSeconds:number){
 const initial=composeExam(quotas,items);
 if(!initial?.length)return {form:null,failure:"EXAM_QUOTA_UNAVAILABLE" as const};
 const fits=(form:T[])=>form.reduce((sum,item)=>sum+item.expected_seconds,0)<=durationSeconds;
 if(fits(initial))return {form:initial,failure:null};
 const fastest=composeFastestExam(quotas,items);
 return fastest&&fits(fastest)?{form:fastest,failure:null}:{form:null,failure:"EXAM_DURATION_INSUFFICIENT" as const};
}
