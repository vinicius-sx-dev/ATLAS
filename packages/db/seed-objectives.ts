import {objectiveProcessEvaluation} from "./seeds/enem-avaliacao-processos.ts";
import {objectiveTechnologyProperties} from "./seeds/enem-propriedades-tecnologia.ts";
import {objectiveThermodynamics} from "./seeds/enem-termodinamica-eletromagnetismo.ts";
import {objectiveRadiation} from "./seeds/enem-radiacao-materia.ts";
import {enemNaturezaSource} from "./seeds/enem-natureza.ts";
import {objectiveScientificRepresentation} from "./seeds/enem-representacao-cientifica.ts";
import {objectiveMotion} from "./seeds/enem-dinamica-movimentos.ts";
import {objectiveMeasurementValidation,measurementValidationSource} from "./seeds/enem-validacao-medidas.ts";
import {objectiveMeasureDecision,measureDecisionSource} from "./seeds/enem-decisoes-medidas.ts";
import {objectiveScaleRepresentation,scaleRepresentationSource} from "./seeds/enem-escalas.ts";
import {objectiveMeasurementProblems,measurementProblemsSource} from "./seeds/enem-aplicacoes-medidas.ts";
import {objectiveUnitRelations,unitRelationsSource} from "./seeds/enem-unidades.ts";
import {objectiveGeometricReasoning,geometricReasoningSource} from "./seeds/enem-justificacao-geometrica.ts";
import {objectiveAppliedGeometry,appliedGeometrySource} from "./seeds/enem-aplicacoes-geometricas.ts";
import type {ObjectiveRow} from "./seeds/objetivas-proporcao.ts";
import {unicampPhase1Drafts} from "./seeds/objetivas-unicamp-fase1.ts";
import {unicamp2027Program} from "./seeds/unicamp-curriculum.ts";
import {objectiveShapeProperties,shapePropertiesSource} from "./seeds/enem-propriedades-geometricas.ts";
import {cpnuMorningDrafts,cpnuMorningPrefix,cpnuMorningSource} from "./seeds/cpnu-matutino.ts";
import {objectiveSpatialOrientation,spatialOrientationSource} from "./seeds/enem-orientacao-espacial.ts";
import {objectiveNumericDecision,numericDecisionSource} from "./seeds/enem-decisoes-numericas.ts";
import {objectiveNumericValidation,numericValidationSource} from "./seeds/enem-validacao-numerica.ts";
import {objectiveCountingPattern,countingPatternSource} from "./seeds/enem-padroes-contagem.ts";
import {objectiveNumericOperations,numericOperationsSource} from "./seeds/enem-operacoes-numericas.ts";
import {objectiveNumericRepresentation,numericRepresentationSource} from "./seeds/enem-representacoes-numericas.ts";
import {imePhase1Drafts} from "./seeds/objetivas-ime-fase1.ts";
import {imeAtiva2027Source} from "./seeds/ime-curriculum.ts";
import {objectiveSpatialGeometry,spatialGeometrySource} from "./seeds/ita-geometria-espacial.ts";
import {objectiveAnalyticGeometry,analyticGeometrySource} from "./seeds/ita-geometria-analitica.ts";
import {objectivePlaneGeometry,planeGeometrySource} from "./seeds/ita-geometria-plana.ts";
import {objectiveStatisticalDecision,statisticalDecisionSource} from "./seeds/enem-decisoes-estatisticas.ts";
import {objectiveStatisticalArgument,statisticalArgumentSource} from "./seeds/enem-argumentacao-estatistica.ts";
import {objectiveDataArgument,dataArgumentSource} from "./seeds/enem-argumentacao-dados.ts";
import {objectiveTableProblem,tableProblemSource} from "./seeds/enem-problemas-tabelas.ts";
import {objectiveDataInference,dataInferenceSource} from "./seeds/enem-inferencia-dados.ts";
import {objectiveGeometryDecision,geometryDecisionSource} from "./seeds/enem-decisoes-geometricas.ts";
import {objectiveAlgebraArgument,algebraArgumentSource} from "./seeds/enem-argumentacao-algebrica.ts";
import {objectiveVariationDecision,variationDecisionSource} from "./seeds/enem-decisoes-variacao.ts";
import {objectiveVariation} from "./seeds/objetivas-enem-variacao.ts";
import {objectiveSystems} from "./seeds/objetivas-sistemas-ita.ts";
import {fuvestPhase1Drafts} from "./seeds/objetivas-fuvest-fase1.ts";
import {fuvestProgramSource} from "./seeds/fuvest-curriculum.ts";
import {cpnuAfternoonDrafts,cpnuAfternoonSource} from "./seeds/objetivas-cpnu-tarde.ts";
import {objectiveGraphs} from "./seeds/objetivas-enem-graficos.ts";
import {objectiveModeling} from "./seeds/objetivas-enem-modelagem.ts";
import {objectivePolynomials} from "./seeds/objetivas-polinomios-ita.ts";
import {objectiveTrigonometry} from "./seeds/objetivas-trigonometria-ita.ts";
import {objectiveItaFunctions} from "./seeds/objetivas-funcoes-ita.ts";
import {createHash} from "node:crypto";
import {Pool} from "pg";
import {objectiveProportion} from "./seeds/objetivas-proporcao.ts";
import {objectiveLinear} from "./seeds/objetivas-afim.ts";
import {objectiveStatistics} from "./seeds/objetivas-estatistica.ts";
import {objectiveDynamics} from "./seeds/objetivas-dinamica.ts";
import {itaPhase1Drafts} from "./seeds/objetivas-ita-fase1.ts";
import {enemDay2Drafts} from "./seeds/objetivas-enem-dia2.ts";
import {objectiveProbability} from "./seeds/objetivas-probabilidade.ts";
import {itaPortugueseDrafts} from "./seeds/ita-portugues.ts";
import {portugueseOperational} from "./seeds/objetivas-portugues.ts";
import {redacaoOperational} from "./seeds/objetivas-redacao.ts";
import {objectiveArithmetic} from "./seeds/objetivas-aritmetica.ts";
import {objectiveSequences} from "./seeds/objetivas-sequencias.ts";
import {objectiveComplex} from "./seeds/objetivas-complexos.ts";
import {objectiveCalcLimits} from "./seeds/objetivas-calculo-limites.ts";
import {objectiveCpnuNumbers} from "./seeds/objetivas-cpnu-numeros.ts";
import {objectiveImplicit} from "./seeds/objetivas-calculo-implicita.ts";
import {objectiveCpnuMeasures} from "./seeds/objetivas-cpnu-medidas.ts";
import {objectiveApproximation} from "./seeds/objetivas-calculo-aproximacao.ts";
import {objectiveCpnuProportions} from "./seeds/objetivas-cpnu-proporcoes.ts";
import {objectiveDependence} from "./seeds/objetivas-enem-dependencia.ts";
import {objectiveOptimization} from "./seeds/objetivas-calculo-otimizacao.ts";
import {objectiveCounting} from "./seeds/objetivas-contagem-ita.ts";
// Balance answer positions across the complete FUVEST form, without a subject-local pattern.
const fuvestPositions=new Map([...fuvestPhase1Drafts].sort((a,b)=>createHash("sha256").update("fuvest-key:"+a.slug).digest("hex").localeCompare(createHash("sha256").update("fuvest-key:"+b.slug).digest("hex"))).map((r,i)=>[r.slug,i%5]));
const imePositions=new Map([...imePhase1Drafts].sort((a,b)=>createHash("sha256").update("ime-key:"+a.slug).digest("hex").localeCompare(createHash("sha256").update("ime-key:"+b.slug).digest("hex"))).map((r,i)=>[r.slug,i%5]));
const cpnuMorningPositions=new Map([...cpnuMorningDrafts].sort((a,b)=>createHash("sha256").update(cpnuMorningPrefix+a.slug).digest("hex").localeCompare(createHash("sha256").update(cpnuMorningPrefix+b.slug).digest("hex"))).map((r,i)=>[r.slug,i%5]));
const unicampPositions=new Map([...unicampPhase1Drafts].sort((a,b)=>createHash("sha256").update("unicamp-key:"+a.slug).digest("hex").localeCompare(createHash("sha256").update("unicamp-key:"+b.slug).digest("hex"))).map((r,i)=>[r.slug,i%4]));
const banks:{code:string;prefix:string;stablePrefix:string;source:string;rows:readonly ObjectiveRow[]}[]=[
 {code:"ENEM-CN-19",prefix:"enem-cn19-obj-",stablePrefix:"enem-cn19:",source:enemNaturezaSource,rows:objectiveProcessEvaluation},
 {code:"ENEM-CN-18",prefix:"enem-cn18-obj-",stablePrefix:"enem-cn18:",source:enemNaturezaSource,rows:objectiveTechnologyProperties},
 {code:"ENEM-CN-17",prefix:"enem-cn17-obj-",stablePrefix:"enem-cn17:",source:enemNaturezaSource,rows:objectiveScientificRepresentation},
 {code:"ENEM-CN-20",prefix:"enem-cn20-obj-",stablePrefix:"enem-cn20:",source:enemNaturezaSource,rows:objectiveMotion},
 {code:"ENEM-CN-21",prefix:"enem-cn21-obj-",stablePrefix:"enem-cn21:",source:enemNaturezaSource,rows:objectiveThermodynamics},
 {code:"ENEM-CN-22",prefix:"enem-cn22-obj-",stablePrefix:"enem-cn22:",source:enemNaturezaSource,rows:objectiveRadiation},
 {code:"ENEM-MT-13",prefix:"enem-meascheck-obj-",stablePrefix:"enem-meascheck:",source:measurementValidationSource,rows:objectiveMeasurementValidation},
 {code:"ENEM-MT-14",prefix:"enem-measuredec-obj-",stablePrefix:"enem-measuredec:",source:measureDecisionSource,rows:objectiveMeasureDecision},
 {code:"ENEM-MT-11",prefix:"enem-scales-obj-",stablePrefix:"enem-scales:",source:scaleRepresentationSource,rows:objectiveScaleRepresentation},
 {code:"ENEM-MT-12",prefix:"enem-measure-obj-",stablePrefix:"enem-measure:",source:measurementProblemsSource,rows:objectiveMeasurementProblems},
 {code:"ENEM-MT-10",prefix:"enem-units-obj-",stablePrefix:"enem-units:",source:unitRelationsSource,rows:objectiveUnitRelations},
 {code:"ENEM-MT-09",prefix:"enem-geoproof-obj-",stablePrefix:"enem-geoproof:",source:geometricReasoningSource,rows:objectiveGeometricReasoning},
 {code:"ENEM-MT-08",prefix:"enem-appliedgeo-obj-",stablePrefix:"enem-appliedgeo:",source:appliedGeometrySource,rows:objectiveAppliedGeometry},
 ...[...new Set(unicampPhase1Drafts.map(r=>r.skill))].map(code=>({code,prefix:"unicamp-phase1-",stablePrefix:"unicamp2027-phase1:",source:unicamp2027Program,rows:unicampPhase1Drafts.filter(r=>r.skill===code)})),
 {code:"ENEM-MT-07",prefix:"enem-shapes-obj-",stablePrefix:"enem-shapes:",source:shapePropertiesSource,rows:objectiveShapeProperties},
 ...[...new Set(cpnuMorningDrafts.map(r=>r.skill))].map(code=>({code,prefix:cpnuMorningPrefix,stablePrefix:"cpnu8-2024-morning:",source:cpnuMorningSource,rows:cpnuMorningDrafts.filter(r=>r.skill===code)})),
 {code:"ENEM-MT-06",prefix:"enem-orientation-obj-",stablePrefix:"enem-orientation:",source:spatialOrientationSource,rows:objectiveSpatialOrientation},
 {code:"ENEM-MT-05",prefix:"enem-numdec-obj-",stablePrefix:"enem-numdec:",source:numericDecisionSource,rows:objectiveNumericDecision},
 {code:"ENEM-MT-04",prefix:"enem-numcheck-obj-",stablePrefix:"enem-numcheck:",source:numericValidationSource,rows:objectiveNumericValidation},
 {code:"ENEM-MT-02",prefix:"enem-countpat-obj-",stablePrefix:"enem-countpat:",source:countingPatternSource,rows:objectiveCountingPattern},
 {code:"ENEM-MT-03",prefix:"enem-numoper-obj-",stablePrefix:"enem-numoper:",source:numericOperationsSource,rows:objectiveNumericOperations},
 {code:"ENEM-MT-01",prefix:"enem-numrep-obj-",stablePrefix:"enem-numrep:",source:numericRepresentationSource,rows:objectiveNumericRepresentation},
 ...[...new Set(imePhase1Drafts.map(r=>r.skill))].map(code=>({code,prefix:"ime-phase1-",stablePrefix:"ime2027-phase1:",source:imeAtiva2027Source,rows:imePhase1Drafts.filter(r=>r.skill===code)})),
 {code:"ITA-MAT-11",prefix:"ita-spatial-obj-",stablePrefix:"ita-spatial:",source:spatialGeometrySource,rows:objectiveSpatialGeometry},
 {code:"ITA-MAT-10",prefix:"ita-analytic-obj-",stablePrefix:"ita-analytic:",source:analyticGeometrySource,rows:objectiveAnalyticGeometry},
 {code:"ITA-MAT-09",prefix:"ita-plane-obj-",stablePrefix:"ita-plane:",source:planeGeometrySource,rows:objectivePlaneGeometry},
 {code:"ENEM-MT-30",prefix:"enem-statdec-obj-",stablePrefix:"enem-statdec:",source:statisticalDecisionSource,rows:objectiveStatisticalDecision},
 {code:"ENEM-MT-29",prefix:"enem-statarg-obj-",stablePrefix:"enem-statarg:",source:statisticalArgumentSource,rows:objectiveStatisticalArgument},
 {code:"ENEM-MT-26",prefix:"enem-dataarg-obj-",stablePrefix:"enem-dataarg:",source:dataArgumentSource,rows:objectiveDataArgument},
 {code:"ENEM-MT-25",prefix:"enem-tabprob-obj-",stablePrefix:"enem-tabprob:",source:tableProblemSource,rows:objectiveTableProblem},
 {code:"ENEM-MT-24",prefix:"enem-datainf-obj-",stablePrefix:"enem-datainf:",source:dataInferenceSource,rows:objectiveDataInference},
 {code:"ENEM-MT-23",prefix:"enem-geodec-obj-",stablePrefix:"enem-geodec:",source:geometryDecisionSource,rows:objectiveGeometryDecision},
 {code:"ENEM-MT-22",prefix:"enem-algarg-obj-",stablePrefix:"enem-algarg:",source:algebraArgumentSource,rows:objectiveAlgebraArgument},
 {code:"ENEM-MT-18",prefix:"enem-vardec-obj-",stablePrefix:"enem-vardec:",source:variationDecisionSource,rows:objectiveVariationDecision},
 {code:"ENEM-MT-17",prefix:"enem-vararg-obj-",stablePrefix:"enem-vararg:",source:"https://download.inep.gov.br/download/enem/matriz_referencia.pdf",rows:objectiveVariation},
 {code:"ITA-MAT-08",prefix:"ita-systems-",stablePrefix:"ita-systems:",source:"https://www.vestibular.ita.br/instrucoes/edital_2027.pdf",rows:objectiveSystems},
 ...[...new Set(fuvestPhase1Drafts.map(r=>r.skill))].map(code=>({code,prefix:"fuvest-phase1-",stablePrefix:"fuvest2027-phase1:",source:fuvestProgramSource,rows:fuvestPhase1Drafts.filter(r=>r.skill===code)})),
 {code:"ITA-MAT-07",prefix:"ita-count-",stablePrefix:"ita-count:",source:"https://www.vestibular.ita.br/instrucoes/edital_2027.pdf",rows:objectiveCounting},
 {code:"MIT1801-CALC-04",prefix:"grad-opt-",stablePrefix:"grad-opt:",source:"https://ocw.mit.edu/courses/18-01sc-single-variable-calculus-fall-2010/pages/unit-2-applications-of-differentiation/part-b-optimization-related-rates-and-newtons-method/",rows:objectiveOptimization},
 {code:"ENEM-MT-15",prefix:"enem-dep-",stablePrefix:"enem-dep:",source:"https://download.inep.gov.br/download/enem/matriz_referencia.pdf",rows:objectiveDependence},
 ...[...new Set(cpnuAfternoonDrafts.map(r=>r.skill))].map(code=>({code,prefix:"cpnu-tarde-",stablePrefix:"cpnu2024-tarde:",source:cpnuAfternoonSource,rows:cpnuAfternoonDrafts.filter(r=>r.skill===code)})),
 {code:"MIT1801-CALC-03",prefix:"grad-approx-obj-",stablePrefix:"grad-approx:",source:"https://ocw.mit.edu/courses/18-01sc-single-variable-calculus-fall-2010/",rows:objectiveApproximation},
 {code:"CPNU8-MT-03",prefix:"cpnu-ratio-obj-",stablePrefix:"cpnu-ratio:",source:"https://www.gov.br/gestao/pt-br/concursonacional/editais/edital_bloco8_versaoretificada01out2024.pdf#page=43",rows:objectiveCpnuProportions},
 {code:"MIT1801-CALC-02",prefix:"grad-implicit-obj-",stablePrefix:"grad-implicit:",source:"https://ocw.mit.edu/courses/18-01sc-single-variable-calculus-fall-2010/",rows:objectiveImplicit},
 {code:"CPNU8-MT-02",prefix:"cpnu-measures-obj-",stablePrefix:"cpnu-measures:",source:"https://www.gov.br/gestao/pt-br/concursonacional/editais/edital_bloco8_versaoretificada01out2024.pdf#page=43",rows:objectiveCpnuMeasures},
 {code:"CPNU8-MT-01",prefix:"cpnu-num-obj-",stablePrefix:"cpnu-num:",source:"https://www.gov.br/gestao/pt-br/concursonacional/editais/edital_bloco8_versaoretificada-21nov2024.pdf",rows:objectiveCpnuNumbers},
 {code:"MIT1801-CALC-01",prefix:"grad-calc-obj-",stablePrefix:"grad-calc:",source:"https://ocw.mit.edu/courses/18-01sc-single-variable-calculus-fall-2010/",rows:objectiveCalcLimits},
 {code:"ENEM-MT-16",prefix:"prop-obj-",stablePrefix:"",source:"https://openstax.org/books/elementary-algebra-2e/pages/8-9-use-direct-and-inverse-variation",rows:objectiveProportion},
 {code:"ENEM-MT-20",prefix:"enem-graph-",stablePrefix:"enem-graph:",source:"https://download.inep.gov.br/download/enem/matriz_referencia.pdf",rows:objectiveGraphs},
 {code:"ENEM-MT-21",prefix:"enem-model-",stablePrefix:"enem-model:",source:"https://download.inep.gov.br/download/enem/matriz_referencia.pdf",rows:objectiveModeling},
 {code:"ENEM-MT-19",prefix:"afim-obj-",stablePrefix:"linear:",source:"https://openstax.org/books/college-algebra-2e/pages/4-2-modeling-with-linear-functions",rows:objectiveLinear},
 {code:"ENEM-MT-27",prefix:"estat-obj-",stablePrefix:"statistics:",source:"https://openstax.org/books/introductory-statistics-2e/pages/2-formula-review",rows:objectiveStatistics},
 {code:"ITA-FIS-04",prefix:"dinamica-obj-",stablePrefix:"dynamics:",source:"https://openstax.org/books/university-physics-volume-1/pages/5-summary",rows:objectiveDynamics},
 {code:"ENEM-MT-28",prefix:"prob-obj-",stablePrefix:"probability:",source:"https://openstax.org/books/introductory-statistics-2e/pages/3-formula-review",rows:objectiveProbability},
 {code:"ITA-MAT-06",prefix:"ita-poly-",stablePrefix:"ita-poly:",source:"https://www.vestibular.ita.br/instrucoes/edital_2027.pdf",rows:objectivePolynomials},
 {code:"ITA-MAT-04",prefix:"ita-trig-",stablePrefix:"ita-trig:",source:"https://www.vestibular.ita.br/instrucoes/edital_2027.pdf",rows:objectiveTrigonometry},
 {code:"ITA-MAT-03",prefix:"ita-func-",stablePrefix:"ita-func:",source:"https://www.vestibular.ita.br/instrucoes/edital_2027.pdf",rows:objectiveItaFunctions},
 {code:"ITA-MAT-01",prefix:"ita-arith-",stablePrefix:"ita-arith:",source:"https://richardhammack.github.io/BookOfProof/",rows:objectiveArithmetic},
 {code:"ITA-MAT-02",prefix:"ita-seq-",stablePrefix:"ita-seq:",source:"https://openstax.org/books/precalculus-2e/pages/11-key-concepts",rows:objectiveSequences},
 {code:"ITA-MAT-05",prefix:"ita-cx-",stablePrefix:"ita-cx:",source:"https://openstax.org/books/precalculus-2e/pages/8-5-polar-form-of-complex-numbers",rows:objectiveComplex},
 ...[...new Set(portugueseOperational.map(r=>r.skill))].map(code=>({code,prefix:"por-operational-",stablePrefix:"portuguese-operational:",source:"https://www.vestibular.ita.br/instrucoes/edital_2027.pdf",rows:portugueseOperational.filter(r=>r.skill===code)})),
 ...[...new Set(redacaoOperational.map(r=>r.skill))].map(code=>({code,prefix:"red-operational-",stablePrefix:"writing-operational:",source:"https://www.vestibular.ita.br/instrucoes/edital_2027.pdf",rows:redacaoOperational.filter(r=>r.skill===code)})),
 ...[...new Set(itaPhase1Drafts.map(r=>r.skill))].map(code=>({code,prefix:"ita-phase1-",stablePrefix:"ita2027-phase1:",source:"https://www.vestibular.ita.br/instrucoes/edital_2027.pdf",rows:itaPhase1Drafts.filter(r=>r.skill===code)})),
 ...[...new Set(itaPortugueseDrafts.map(r=>r.skill))].map(code=>({code,prefix:"ita-mixed-2027-",stablePrefix:"ita2027-mixed:",source:"https://www.vestibular.ita.br/instrucoes/edital_2027.pdf",rows:itaPortugueseDrafts.filter(r=>r.skill===code)})),
 ...[...new Set(enemDay2Drafts.map(r=>r.skill))].map(code=>({code,prefix:"enem-day2-",stablePrefix:"enem2026-day2:",source:"https://download.inep.gov.br/download/enem/matriz_referencia.pdf",rows:enemDay2Drafts.filter(r=>r.skill===code)}))
];
const rights="LINK_ONLY — referência conceitual; enunciado, alternativas e solução originais Atlas.";
function stable(key:string){const h=createHash("sha256").update("atlas-objectives-v1:"+key).digest("hex");return h.slice(0,8)+"-"+h.slice(8,12)+"-8"+h.slice(13,16)+"-a"+h.slice(17,20)+"-"+h.slice(20,32);}
export async function seedObjectives(pool:Pool,email:string){
 const c=await pool.connect();try{
  await c.query("BEGIN");await c.query("SELECT pg_advisory_xact_lock(hashtext('atlas-seed-objectives-v1'))");
  const {rows:[author]}=await c.query("SELECT id FROM atlas_user WHERE email=$1 AND verified_at IS NOT NULL AND role IN('editor','admin')",[email.trim().toLowerCase()]);
  if(!author)throw new Error("Verified editorial author required");
  let created=0;
  for(const bank of banks){
  const {rows:[skill]}=await c.query("SELECT id FROM curriculum_skill WHERE code=$1",[bank.code]);
  if(!skill)throw new Error("Run curriculum seed first");
  for(const [index,row] of bank.rows.entries()){
   const id=stable(bank.stablePrefix+row.slug),family=bank.prefix+row.slug,options=[...row.distractors];const correct=bank.stablePrefix==="unicamp2027-phase1:"?unicampPositions.get(row.slug)!:bank.prefix===cpnuMorningPrefix?cpnuMorningPositions.get(row.slug)!:bank.stablePrefix==="ime2027-phase1:"?imePositions.get(row.slug)!:bank.stablePrefix==="fuvest2027-phase1:"?fuvestPositions.get(row.slug)!:["portuguese-operational:","writing-operational:"].includes(bank.stablePrefix)?createHash("sha256").update(id).digest()[0]%4:row.purpose==="institutional_mixed"?[2,4,1,3,0,1,0,4,2,3,4,0,3,1,2][itaPortugueseDrafts.findIndex(i=>i.slug===row.slug)]:index%(options.length+1);options.splice(correct,0,row.answer);
   if(![4,...(["simulation","institutional_mixed"].includes(row.purpose)?[5]:[])].includes(options.length)||new Set(options).size!==options.length||row.solution.length<20)throw new Error("Invalid authored item "+row.slug);
   const result=await c.query(`INSERT INTO diagnostic_item(id,skill_id,family,prompt,options,correct_index,difficulty,expected_seconds,source_url,rights,author_id,purpose,dimension,solution,academic_level,level_reason)
     VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) ON CONFLICT(id) DO NOTHING`,[id,skill.id,family,row.prompt,options,correct,row.difficulty,row.difficulty===1?60:row.difficulty===2?90:150,row.source??bank.source,rights,author.id,row.purpose,row.dimension,row.solution,row.level??"unclassified",row.levelReason??""]);
   if(result.rowCount)created++;
   // Correct a known overlap with the full ENEM form before editorial publication.
   // Only the exact, untouched previous seed draft may be changed.
   else if(bank.stablePrefix==="probability:"&&row.slug==="pelo-menos-uma"&&(await c.query(
    `UPDATE diagnostic_item SET prompt=$2,options=$3,correct_index=$4,solution=$5,editorial_revision=editorial_revision+1
      WHERE id=$1 AND author_id=$6 AND published_at IS NULL AND reviewer_id IS NULL AND family=$7 AND skill_id=$8
      AND editorial_revision=1 AND return_reason IS NULL AND prompt=$9 AND options=$10 AND correct_index=$11 AND solution=$12 AND purpose='practice' AND difficulty=2 AND dimension='transfer'`,
    [id,row.prompt,options,correct,row.solution,author.id,family,skill.id,
     "Uma moeda justa é lançada três vezes independentemente. Qual a chance de pelo menos uma cara?",
     (()=>{const old=["3/8","1/8","3/4"];old.splice(correct,0,"7/8");return old;})(),correct,
     "O complemento é nenhuma cara, probabilidade (1/2)³=1/8; então 7/8."])).rowCount)continue;
   else if(!(await c.query(`SELECT 1 FROM diagnostic_item WHERE id=$1 AND skill_id=$2 AND family=$3 AND purpose=$7
     AND ((prompt=$4 AND options=$5 AND correct_index=$6 AND solution=$8)
       OR (editorial_revision>1 AND dimension=$9 AND difficulty=$10 AND cardinality(options)=cardinality($5::text[])))`,
     [id,skill.id,family,row.prompt,options,correct,row.purpose,row.solution,row.dimension,row.difficulty])).rowCount)throw new Error("Seed item drift "+row.slug);
  }
  }
  await c.query("COMMIT");return {created,items:banks.reduce((n,b)=>n+b.rows.length,0),publishedBySeed:0};
 }catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}
}
if(import.meta.main){const url=process.env.DATABASE_URL,email=process.env.ATLAS_SEED_AUTHOR_EMAIL;if(!url||!email)throw new Error("DATABASE_URL and ATLAS_SEED_AUTHOR_EMAIL required");const p=new Pool({connectionString:url});try{console.log(JSON.stringify(await seedObjectives(p,email)));}finally{await p.end();}}
