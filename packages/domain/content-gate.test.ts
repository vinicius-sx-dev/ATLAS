import assert from "node:assert/strict";
import {test} from "node:test";
import {contentGateBlockers} from "./content-gate.ts";
test("content review only available after objective minimums, core coverage, provenance and family checks",()=>{
 const input={metrics:[{metric:"questions",minimumReached:true}],matrices:["ENEM","ITA"].map(objective=>({objective,skills:3,skillsWithLesson:3,skillsWithOperationalPools:3})),excludedQuestions:[],exactDuplicates:[],crossPoolGroups:[]};
 assert.deepEqual(contentGateBlockers(input),[]);
 assert.deepEqual(contentGateBlockers({...input,metrics:[{metric:"questions",minimumReached:false}],crossPoolGroups:[["a","b"]],matrices:input.matrices.slice(1)}),["MINIMUM:questions","CROSS_POOL_FAMILY","CORE_COVERAGE:ENEM"]);
});
