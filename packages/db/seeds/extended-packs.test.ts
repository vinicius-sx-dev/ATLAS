import {objectiveCounting} from "./objetivas-contagem-ita.ts";
import {countingContent} from "./contagem-ita.ts";
import {objectiveOptimization} from "./objetivas-calculo-otimizacao.ts";
import {optimizationContent} from "./calculo-otimizacao.ts";
import {objectiveDependence} from "./objetivas-enem-dependencia.ts";
import {dependenceContent} from "./enem-dependencia.ts";
import {objectiveGraphs} from "./objetivas-enem-graficos.ts";
import {graphContent} from "./enem-graficos.ts";
import {objectiveModeling} from "./objetivas-enem-modelagem.ts";
import {modelingContent} from "./enem-modelagem.ts";
import {objectivePolynomials} from "./objetivas-polinomios-ita.ts";
import {itaPolynomialContent} from "./polinomios-ita.ts";
import {objectiveTrigonometry} from "./objetivas-trigonometria-ita.ts";
import {itaTrigonometryContent} from "./trigonometria-ita.ts";
import {objectiveItaFunctions} from "./objetivas-funcoes-ita.ts";
import {itaFunctionsContent} from "./funcoes-ita.ts";
import {test} from "node:test";
import assert from "node:assert/strict";
import {objectiveImplicit} from "./objetivas-calculo-implicita.ts";
import {objectiveCpnuMeasures} from "./objetivas-cpnu-medidas.ts";
import {implicitContent} from "./calculo-implicita.ts";
import {cpnuMeasuresContent} from "./cpnu-medidas.ts";
import {objectiveApproximation} from "./objetivas-calculo-aproximacao.ts";
import {objectiveCpnuProportions} from "./objetivas-cpnu-proporcoes.ts";
import {approximationContent} from "./calculo-aproximacao.ts";
import {cpnuProportionsContent} from "./cpnu-proporcoes.ts";
import {supportsAssessmentForm} from "../../domain/assessment-form.ts";
import {distinctGroups} from "../content-audit.ts";
import {seedMatrices} from "./curriculum.ts";

test("extended calculus, CPNU and ITA packs have complete independent assessment pools and referenced lessons",()=>{
 const packs=[
  {skill:"ITA-MAT-07",level:undefined,rows:objectiveCounting,materials:countingContent},
  {skill:"MIT1801-CALC-04",level:"higher_education",rows:objectiveOptimization,materials:optimizationContent},
  {skill:"ENEM-MT-15",level:undefined,rows:objectiveDependence,materials:dependenceContent},
  {skill:"ENEM-MT-20",level:undefined,rows:objectiveGraphs,materials:graphContent},
  {skill:"ENEM-MT-21",level:undefined,rows:objectiveModeling,materials:modelingContent},
  {skill:"ITA-MAT-06",level:undefined,rows:objectivePolynomials,materials:itaPolynomialContent},
  {skill:"ITA-MAT-04",level:undefined,rows:objectiveTrigonometry,materials:itaTrigonometryContent},
  {skill:"ITA-MAT-03",level:undefined,rows:objectiveItaFunctions,materials:itaFunctionsContent},
  {skill:"MIT1801-CALC-03",level:"higher_education",rows:objectiveApproximation,materials:approximationContent},
  {skill:"CPNU8-MT-03",level:"civil_service",rows:objectiveCpnuProportions,materials:cpnuProportionsContent},
  {skill:"MIT1801-CALC-02",level:"higher_education",rows:objectiveImplicit,materials:implicitContent},
  {skill:"CPNU8-MT-02",level:"civil_service",rows:objectiveCpnuMeasures,materials:cpnuMeasuresContent}
 ];
 for(const {skill,level,rows,materials} of packs){
  assert.ok(seedMatrices.some(m=>m.skills.some(s=>s.code===skill)));
  assert.equal(rows.length,38);
  for(const purpose of ["diagnostic","practice","module_check","proficiency","retention","simulation"]){
   const pool=rows.filter(r=>r.purpose===purpose);
   assert.equal(pool.length,["diagnostic","simulation"].includes(purpose)?3:8);
   if(pool.length===8)assert.ok(supportsAssessmentForm(pool));
  }
  for(const r of rows){
   assert.equal(new Set([r.answer,...r.distractors]).size,4);
   assert.ok(r.solution.length>=20&&r.source?.startsWith("https://"));
   assert.equal(r.level,level);
  }
  assert.equal(materials.length,6);
  for(const m of materials){
   assert.equal(m.skill,skill);
   assert.ok(m.blocks.some(b=>b.kind==="reference"&&b.url&&b.rights?.startsWith("LINK_ONLY")));
   if(m.kind==="lesson"){
    assert.ok(m.blocks.filter(b=>b.kind==="theory"||b.kind==="example").map(b=>b.body).join(" ").length>2400);
    assert.ok(m.blocks.some(b=>b.kind==="example"));
   }else{
    assert.equal(m.purpose,"independent_reasoning");
    assert.equal(m.level,level);
    assert.equal(m.blocks.filter(b=>b.kind==="rubric").reduce((sum,b)=>sum+(b.points??0),0),100);
   }
  }
  const groups=distinctGroups([
   ...rows.map(r=>({id:r.slug,family:r.slug,skill_id:skill,prompt:r.prompt,format:"objective",purpose:r.purpose,difficulty:r.difficulty,dimension:r.dimension,source_ok:true})),
   ...materials.filter(m=>m.kind==="open_question").map(m=>({id:m.slug,family:m.family!,skill_id:skill,prompt:m.blocks.find(b=>b.kind==="prompt")!.body,format:"open",purpose:m.purpose!,difficulty:null,dimension:null,source_ok:true}))
  ]);
  assert.equal(groups.groups.length,42);
  assert.equal(groups.duplicates.length,0);
  assert.equal(groups.possibleNumericVariants.length,0);
 }
});

test("ENEM graph lesson figures are original, accessible and versioned with the lessons",async()=>{
 const {readFile}=await import("node:fs/promises");
 const figures=graphContent.flatMap(m=>m.blocks.filter(b=>b.kind==="figure"));
 assert.equal(figures.length,2);
 for(const figure of figures){
  assert.ok(figure.rights?.startsWith("ORIGINAL")&&figure.body.length>100);
  const path=figure.url?.split("/").at(-1);
  assert.match(path??"",/^enem-mt20-[a-z]+\.svg$/);
  const svg=await readFile(new URL("../../../docs/figuras-licoes/"+path,import.meta.url),"utf8");
  assert.match(svg,/role="img"/);assert.match(svg,/<title id="titulo">[^<]+<\/title>/);
  assert.match(svg,/<desc id="descricao">[^<]+<\/desc>/);
  assert.doesNotMatch(svg,/<script|onload=|<image\b/i);
 }
});
