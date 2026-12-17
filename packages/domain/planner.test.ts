import assert from "node:assert/strict";
import {test} from "node:test";
import {planWindows,type Candidate} from "./planner.ts";
const c=(id:string,priority:number,minutes:number,due:string|null):Candidate=>({id,kind:due?"review":"lesson",skill:id,title:id,revision:1,priority,minutes,due,reason:"fixture"});
test("planner prioritizes due reviews, never crosses occupied windows, and is deterministic",()=>{
 const windows=[{start:"2030-01-01T09:00:00.000Z",end:"2030-01-01T10:00:00.000Z"}];
 const occupied=[{start:"2030-01-01T09:20:00.000Z",end:"2030-01-01T09:30:00.000Z"}];
 const cards=[c("due",100,5,"2030-01-01T08:00:00.000Z"),c("gap",90,15,null),c("intro",50,15,null),c("future",100,5,"2030-01-01T09:55:00.000Z"),c("too-big",50,45,null)];
 const plan=planWindows(windows,occupied,cards);
 assert.deepEqual(plan.slots.map(s=>s.candidate.id),["due","gap","intro","future"]);
 assert.deepEqual(plan.unplaced.map(c=>c.id),["too-big"]);
 assert.deepEqual(plan,planWindows(windows,occupied,[...cards].reverse()));
 for(const s of plan.slots)assert.ok(s.end<=occupied[0].start||s.start>=occupied[0].end);
});
test("global weekly budget is shared across disjoint days, without leaking to another week",()=>{
 const windows=[
  {start:"2030-01-01T09:00:00.000Z",end:"2030-01-01T10:00:00.000Z"},
  {start:"2030-01-02T09:00:00.000Z",end:"2030-01-02T10:00:00.000Z"},
  {start:"2030-01-08T09:00:00.000Z",end:"2030-01-08T10:00:00.000Z"}];
 const candidates=[c("a",100,20,null),c("b",90,15,null),c("c",80,15,null)];
 const result=planWindows(windows,[],candidates,{weekByWindow:Object.fromEntries(windows.map((w,i)=>[w.start,i<2?"week1":"week2"])),remainingMinutes:{week1:30,week2:15}});
 assert.deepEqual(result.slots.map(s=>s.candidate.id),["a","b"]);
 assert.equal(result.slots[1].start,windows[2].start);
 assert.deepEqual(result.unplaced.map(s=>s.id),["c"]);
});
