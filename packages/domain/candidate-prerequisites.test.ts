import {test} from "node:test";
import assert from "node:assert/strict";
import {candidatePrerequisites} from "./candidate-prerequisites.ts";
const s=(id:string,prerequisiteIds:string[]=[],deficits:string[]=[])=>({id,prerequisiteIds,deficits});
test("candidate prerequisite closure distinguishes local minimum from transitive blockers",()=>{
 const current=candidatePrerequisites([s("target",["left","right"]),s("right",["root"]),s("left",["root"],["lesson"]),s("root",[],["practice"]),s("unrelated")]);
 assert.equal(current.verified,true);
 assert.equal(current.withPrerequisiteClosure,1);
 assert.deepEqual(current.skills,[{id:"target",blockedBy:["left","root"]},{id:"right",blockedBy:["root"]},{id:"left",blockedBy:["root"]},{id:"root",blockedBy:[]},{id:"unrelated",blockedBy:[]}]);
 const rootReady=candidatePrerequisites([s("target",["left","right"]),s("right",["root"]),s("left",["root"],["lesson"]),s("root"),s("unrelated")]);
 assert.equal(rootReady.withPrerequisiteClosure,3);
 assert.deepEqual(rootReady.skills[0].blockedBy,["left"]);
 const all=candidatePrerequisites([s("target",["left","right"]),s("right",["root"]),s("left",["root"]),s("root"),s("unrelated")]);
 assert.equal(all.withPrerequisiteClosure,5);
});
test("malformed draft prerequisite graphs fail closed only as planning indicators",()=>{
 for(const [skills,error] of [
  [[s("a",["b"]),s("b",["a"])],"PREREQUISITE_CYCLE"],
  [[s("a",["outside"])],"OUTSIDE_MATRIX"],
  [[s("a"),s("a")],"DUPLICATE_TOPIC"]
 ] as const){
  const result=candidatePrerequisites(skills);
  assert.equal(result.verified,false);assert.equal(result.error,error);assert.equal(result.withPrerequisiteClosure,0);
  assert.ok(result.skills.every(r=>r.blockedBy===null));
 }
});
