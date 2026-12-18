import assert from "node:assert/strict";
import {test} from "node:test";
import {contentGateBlockers} from "./content-gate.ts";
test("content review requires full ENEM and both same-edition ITA phases, provenance and family checks",()=>{
 const base={skills:3,skillsWithLesson:3,skillsWithOperationalPools:3};
 const matrices=[{...base,objective:"ENEM",edition:"2026",phase:"Prova objetiva — matriz de referência"},{...base,objective:"ITA",edition:"2027",phase:"Primeira fase"},{...base,objective:"ITA",edition:"2027",phase:"Segunda fase"}];
 const input={metrics:[{metric:"questions",minimumReached:true}],matrices,excludedQuestions:[],exactDuplicates:[],crossPoolGroups:[]};
 assert.deepEqual(contentGateBlockers(input),[]);
 assert.deepEqual(contentGateBlockers({...input,metrics:[{metric:"questions",minimumReached:false}],crossPoolGroups:[["a","b"]],matrices:matrices.slice(1)}),["MINIMUM:questions","CROSS_POOL_FAMILY","CORE_COVERAGE:ENEM"]);
 assert.deepEqual(contentGateBlockers({...input,matrices:matrices.slice(0,2)}),["CORE_COVERAGE:ITA"]);
 assert.deepEqual(contentGateBlockers({...input,matrices:[...matrices.slice(0,2),{...matrices[2],edition:"2026"}]}),["CORE_COVERAGE:ITA"]);
 assert.deepEqual(contentGateBlockers({...input,matrices:[...matrices.slice(0,2),{...matrices[2],skillsWithOperationalPools:2}]}),["CORE_COVERAGE:ITA"]);
});
