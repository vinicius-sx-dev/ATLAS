import assert from "node:assert/strict";
import {test} from "node:test";
import {distinctGroups,contentAudit} from "./content-audit.ts";
import {Pool} from "pg";
test("cross-format exact duplicate and shared family are counted once, numerical variants flagged",()=>{
 const fixture=(id:string,family:string,prompt:string,format="objective")=>({id,family,prompt,format,skill_id:"s",purpose:"practice",dimension:"application",difficulty:1,source_ok:true});
 const result=distinctGroups([fixture("a","f1","2 + 3"),fixture("b","f2"," 2   + 3 ","open"),fixture("c","f2","A related task"),fixture("d","f3","5 + 7")]);
 assert.equal(result.groups.length,2);assert.deepEqual(result.duplicates,[["a","b"]]);assert.deepEqual(result.possibleNumericVariants,[["a","b","d"]]);
});
test("coverage audit reads actual PostgreSQL and does not mistake empty/incomplete corpus for release",{skip:!process.env.ATLAS_TEST_DATABASE_URL},async()=>{
 const pool=new Pool({connectionString:process.env.ATLAS_TEST_DATABASE_URL});
 try{const report=await contentAudit(pool);assert.equal(report.releaseApproved,false);assert.equal(report.manualReviewRequired,true);
  assert.ok(report.metrics.some(m=>!m.minimumReached));assert.equal(report.metrics.find(m=>m.metric==="authorized_historical_exams")?.actual,0);assert.ok(report.matrices.every(m=>m.skillsWithLesson<=m.skills));
 }finally{await pool.end();}
});
