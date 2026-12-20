import {test} from "node:test";
import assert from "node:assert/strict";
import {composeExam} from "./exam.ts";
test("quota composition reassigns shared families and rejects insufficient independent pools",()=>{
 const item=(id:string,skill_id:string,family:string)=>({id,skill_id,family,difficulty:1,expected_seconds:60});
 const quotas=[{skill_id:"a",difficulty:1,quantity:1},{skill_id:"b",difficulty:1,quantity:1}];
 const items=[item("a1","a","shared"),item("a2","a","other"),item("b1","b","shared"),item("b2","b","shared")];
 const selected=composeExam(quotas,items)!;
 assert.deepEqual(selected.map(i=>i.id),["a2","b1"]);
 assert.equal(composeExam(quotas,items.filter(i=>i.id!=="a2")),null);
});
