// Deterministic scheduling over explicit civil-day windows already resolved by
// the client into UTC instants. No AI writes to the calendar.
export type Window={start:string;end:string};
export type Candidate={kind:"review"|"lesson"|"assessment";assessmentKind?:"practice"|"module_check"|"proficiency"|"retention"|"reasoning";task?:string;id:string;skill:string;title:string;revision:number;minutes:number;priority:number;due:string|null;reason:string};
export type Slot={start:string;end:string;candidate:Candidate};
export type Occupied={start:string;end:string};
export type WeeklyCapacity={weekByWindow:Record<string,string>;remainingMinutes:Record<string,number>};
export function planWindows(windows:Window[],occupied:Occupied[],candidates:Candidate[],capacity?:WeeklyCapacity){
 const budgets={...capacity?.remainingMinutes};
 const slots:Slot[]=[],used=new Set<string>();
 const queue=[...candidates].sort((a,b)=>b.priority-a.priority||(a.due??"9999").localeCompare(b.due??"9999")||a.id.localeCompare(b.id));
 for(const w of windows){
  const week=capacity?.weekByWindow[w.start];
  let at=Date.parse(w.start);const end=Date.parse(w.end);
  const blocks=occupied.filter(o=>Date.parse(o.end)>at&&Date.parse(o.start)<end).sort((a,b)=>a.start.localeCompare(b.start));
  while(at<end){
   const remaining=week===undefined?Infinity:budgets[week]??0;
   if(remaining<=0)break;
   const blocking=blocks.find(o=>Date.parse(o.start)<=at&&Date.parse(o.end)>at);
   if(blocking){at=Date.parse(blocking.end);continue;}
   const limit=Math.min(end,...blocks.filter(o=>Date.parse(o.start)>at).map(o=>Date.parse(o.start)));
   const candidate=queue.find(c=>!used.has(c.id)&&c.minutes<=remaining&&(!c.due||Date.parse(c.due)<=at)&&at+c.minutes*60_000<=limit);
   if(!candidate){
    const nextDue=Math.min(...queue.filter(c=>!used.has(c.id)&&c.minutes<=remaining&&c.due&&Date.parse(c.due)>at&&Date.parse(c.due)+c.minutes*60_000<=limit).map(c=>Date.parse(c.due!)));
    at=Number.isFinite(nextDue)?nextDue:limit;continue;
   }
   const finish=at+candidate.minutes*60_000;
   slots.push({start:new Date(at).toISOString(),end:new Date(finish).toISOString(),candidate});used.add(candidate.id);at=finish;if(week!==undefined)budgets[week]-=candidate.minutes;
  }
 }
 return {slots,unplaced:queue.filter(c=>!used.has(c.id)).map(c=>({id:c.id,title:c.title,reason:"Sem capacidade elegível no horizonte"}))};
}
