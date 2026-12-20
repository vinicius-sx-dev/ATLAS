import {test} from "node:test";
import assert from "node:assert/strict";
import {cpnuAfternoonDrafts} from "./objetivas-cpnu-tarde.ts";
import {seedMatrices} from "./curriculum.ts";
import {distinctGroups} from "../content-audit.ts";
import {institutionalObjectiveFormats} from "../../domain/institutional-exam.ts";
test("authored CPNU afternoon form has independent families and exact section allocation",()=>{
 const matrix=seedMatrices.find(m=>m.key==="cpnu-2024-bloco8-retificado")!;
 const bySkill=new Map(matrix.skills.map(s=>[s.code,s.subject]));
 const counts:Record<string,number>={};
 assert.equal(cpnuAfternoonDrafts.length,45);
 assert.equal(new Set(cpnuAfternoonDrafts.map(r=>r.slug)).size,45);
 for(const row of cpnuAfternoonDrafts){
  const subject=bySkill.get(row.skill);assert.ok(subject);
  counts[subject]=(counts[subject]??0)+1;
  assert.equal(row.purpose,"simulation");assert.equal(row.level,"civil_service");
  assert.ok(row.source?.startsWith("https://")&&row.solution.length>=20);
  assert.equal(new Set([row.answer,...row.distractors]).size,5);
 }
 assert.deepEqual(counts,institutionalObjectiveFormats["cpnu-2024-bloco8-afternoon"].sections);
 const audit=distinctGroups(cpnuAfternoonDrafts.map(r=>({id:r.slug,skill_id:r.skill,family:r.slug,prompt:r.prompt,format:"objective",purpose:r.purpose,difficulty:r.difficulty,dimension:r.dimension,source_ok:true})));
 assert.equal(audit.groups.length,45);assert.equal(audit.duplicates.length,0);assert.equal(audit.possibleNumericVariants.length,0);
});
