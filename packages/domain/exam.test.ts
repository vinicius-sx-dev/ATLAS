import {test} from "node:test";
import assert from "node:assert/strict";
import {composeExam,composeFastestExam} from "./exam.ts";
test("quota composition reassigns shared families and rejects insufficient independent pools",()=>{
 const item=(id:string,skill_id:string,family:string)=>({id,skill_id,family,difficulty:1,expected_seconds:60});
 const quotas=[{skill_id:"a",difficulty:1,quantity:1},{skill_id:"b",difficulty:1,quantity:1}];
 const items=[item("a1","a","shared"),item("a2","a","other"),item("b1","b","shared"),item("b2","b","shared")];
 const selected=composeExam(quotas,items)!;
 assert.deepEqual(selected.map(i=>i.id),["a2","b1"]);
 assert.equal(composeExam(quotas,items.filter(i=>i.id!=="a2")),null);
});

test("the fastest full matching can keep a shared family in a different quota",()=>{
 const quotas=[{skill_id:"a",difficulty:1,quantity:1},{skill_id:"b",difficulty:1,quantity:1}];
 const items=[
  {id:"a-short",skill_id:"a",family:"shared",difficulty:1,expected_seconds:30},
  {id:"a-long",skill_id:"a",family:"a-only",difficulty:1,expected_seconds:300},
  {id:"b-short",skill_id:"b",family:"shared",difficulty:1,expected_seconds:30},
  {id:"b-alternative",skill_id:"b",family:"b-only",difficulty:1,expected_seconds:40}
 ];
 assert.deepEqual(composeExam(quotas,items)?.map(i=>i.id),["a-long","b-short"]);
 assert.deepEqual(composeFastestExam(quotas,items)?.map(i=>i.id),["a-short","b-alternative"]);
 assert.equal(composeFastestExam(quotas,items.filter(i=>i.family==="shared")),null);
});

test("fastest matching agrees with exhaustive search for overlapping quota and family combinations",()=>{
 const quotas=[{skill_id:"a",difficulty:1,quantity:2},{skill_id:"b",difficulty:2,quantity:1},{skill_id:"c",difficulty:1,quantity:1}];
 let state=35;
 const next=(modulus:number)=>(state=(Math.imul(state,1664525)+1013904223)>>>0)%modulus;
 for(let i=0;i<300;i++){
  const items=quotas.flatMap(q=>Array.from({length:6},(_,j)=>({
   id:q.skill_id+j,skill_id:q.skill_id,difficulty:q.difficulty,family:String(next(7)),expected_seconds:1+next(90)
  })).slice(next(3)));
  const slots=quotas.flatMap(q=>Array(q.quantity).fill(q));
  const cheapest=(position:number,used:Set<string>):number=>{
   if(position===slots.length)return 0;
   const slot=slots[position];
   return Math.min(...items.filter(i=>i.skill_id===slot.skill_id&&i.difficulty===slot.difficulty&&!used.has(i.family))
    .map(i=>i.expected_seconds+cheapest(position+1,new Set([...used,i.family]))));
  };
  const expected=cheapest(0,new Set());
  const actual=composeFastestExam(quotas,items);
  if(!actual){assert.equal(expected,Infinity);continue;}
  assert.equal(actual.length,slots.length);
  assert.deepEqual(actual.map(i=>[i.skill_id,i.difficulty]),slots.map(i=>[i.skill_id,i.difficulty]));
  assert.equal(new Set(actual.map(i=>i.family)).size,actual.length);
  assert.equal(actual.reduce((sum,i)=>sum+i.expected_seconds,0),expected);
 }
});
