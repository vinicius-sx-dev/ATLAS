import assert from "node:assert/strict";
import {test} from "node:test";
import {distinctGroups,contentAudit} from "./content-audit.ts";
import {Pool} from "pg";
import {supportsAssessmentForm} from "../domain/assessment-form.ts";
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

test("eight objective families without selector dimensions and difficulty bands cannot satisfy coverage",()=>{
 const correct=[1,1,2,2,3,3].map(difficulty=>({dimension:"application",difficulty})).concat([{dimension:"transfer",difficulty:2},{dimension:"transfer",difficulty:3}]);
 assert.equal(supportsAssessmentForm(correct),true);
 assert.equal(supportsAssessmentForm(correct.map(i=>({...i,dimension:"application"}))),false);
 assert.equal(supportsAssessmentForm(correct.map(i=>({...i,difficulty:1}))),false);
 assert.equal(supportsAssessmentForm(correct.slice(0,7)),false);
 assert.equal(supportsAssessmentForm(correct.map(i=>i.dimension==="transfer"?{...i,difficulty:2}:i)),false);
});

test("portable catalogue omits answer fields and removes URL secrets",async()=>{
 const {projectPublishedManifest}=await import("./content-manifest.ts");
 const report=projectPublishedManifest({
  objectives:[{
   id:"item",editorial_revision:2,skill_id:"skill",family:"test",purpose:"practice",
   correct_index:3,options:["a","b","c","d"],solution:"answer text",author_id:"user",
   source_url:"https://example.org/programa.pdf?token=private#page=2",
  }],
  editorial:null,cards:null,matrices:null,historical:null,blueprints:null,written_blueprints:null,
 });
 assert.equal(report.objectives[0].sourceUrl,"https://example.org/programa.pdf#page=2");
 assert.equal(report.objectives[0].revision,2);
 assert.doesNotMatch(JSON.stringify(report),/private|answer text|correct_index|author_id|options/);
});
