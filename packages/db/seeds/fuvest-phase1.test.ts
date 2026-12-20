import {test} from "node:test";
import assert from "node:assert/strict";
import {fuvestPhase1Drafts} from "./objetivas-fuvest-fase1.ts";
import {fuvestProgramSource} from "./fuvest-curriculum.ts";
import {seedMatrices} from "./curriculum.ts";
import {distinctGroups} from "../content-audit.ts";
import {institutionalObjectiveFormats} from "../../domain/institutional-exam.ts";
test("FUVEST candidate has 81 mapped skills and 80 distinct original objective items",()=>{
 const matrix=seedMatrices.find(m=>m.key==="fuvest-2027-primeira-fase")!;
 assert.equal(matrix.skills.length,81);
 const bySkill=new Map(matrix.skills.map(s=>[s.code,s.subject]));
 const counts:Record<string,number>={};
 assert.equal(new Set(bySkill.values()).size,12);
 assert.equal(fuvestPhase1Drafts.length,80);
 assert.equal(new Set(fuvestPhase1Drafts.map(r=>r.slug)).size,80);
 for(const row of fuvestPhase1Drafts){
  const subject=bySkill.get(row.skill);assert.ok(subject);
  counts[subject]=(counts[subject]??0)+1;
  assert.equal(row.purpose,"simulation");assert.equal(row.source,fuvestProgramSource);
  assert.ok(row.solution.length>=20);
  assert.equal(new Set([row.answer,...row.distractors]).size,5);
 }
 assert.deepEqual(counts,institutionalObjectiveFormats["fuvest-2027-phase1-atlas"].sections);
 const audit=distinctGroups(fuvestPhase1Drafts.map(r=>({id:r.slug,skill_id:r.skill,family:r.slug,prompt:r.prompt,format:"objective",purpose:r.purpose,difficulty:r.difficulty,dimension:r.dimension,source_ok:true})));
 assert.equal(audit.groups.length,80);assert.equal(audit.duplicates.length,0);assert.equal(audit.possibleNumericVariants.length,0);
});
