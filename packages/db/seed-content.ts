import {processEvaluationContent} from "./seeds/enem-avaliacao-processos.ts";
import {technologyPropertiesContent} from "./seeds/enem-propriedades-tecnologia.ts";
import {thermodynamicsContent} from "./seeds/enem-termodinamica-eletromagnetismo.ts";
import {radiationContent} from "./seeds/enem-radiacao-materia.ts";
import {scientificRepresentationContent} from "./seeds/enem-representacao-cientifica.ts";
import {motionContent} from "./seeds/enem-dinamica-movimentos.ts";
import {measurementValidationContent} from "./seeds/enem-validacao-medidas.ts";
import {measureDecisionContent} from "./seeds/enem-decisoes-medidas.ts";
import {scaleRepresentationContent} from "./seeds/enem-escalas.ts";
import {measurementProblemsContent} from "./seeds/enem-aplicacoes-medidas.ts";
import {unitRelationsContent} from "./seeds/enem-unidades.ts";
import {geometricReasoningContent} from "./seeds/enem-justificacao-geometrica.ts";
import {appliedGeometryContent} from "./seeds/enem-aplicacoes-geometricas.ts";
import {shapePropertiesContent} from "./seeds/enem-propriedades-geometricas.ts";
import {cpnuMorningEssay} from "./seeds/cpnu-matutino.ts";
import {spatialOrientationContent} from "./seeds/enem-orientacao-espacial.ts";
import {createHash} from "node:crypto";
import {Pool} from "pg";
import {reasoningMath} from "./seeds/raciocinio-inicial.ts";
import {initialMath} from "./seeds/matematica-inicial.ts";
import {resourcesMath} from "./seeds/recursos-iniciais.ts";
import {initialMedia} from "./seeds/midias-iniciais.ts";
import {originalDiagrams} from "./seeds/diagramas-autorais.ts";
import {dynamicsContent} from "./seeds/fisica-dinamica.ts";
import {probabilityContent} from "./seeds/matematica-probabilidade.ts";
import {itaWrittenDrafts} from "./seeds/ita-discursivas.ts";
import {itaEssayDraft} from "./seeds/ita-portugues.ts";
import {portugueseLessons} from "./seeds/portugues-licoes.ts";
import {arithmeticContent} from "./seeds/aritmetica-ita.ts";
import {sequenceComplexContent} from "./seeds/sequencias-complexos.ts";
import {calculusLimitsContent} from "./seeds/calculo-limites.ts";
import {cpnuNumbersContent} from "./seeds/cpnu-numeros.ts";
import {implicitContent} from "./seeds/calculo-implicita.ts";
import {cpnuMeasuresContent} from "./seeds/cpnu-medidas.ts";
import {approximationContent} from "./seeds/calculo-aproximacao.ts";
import {cpnuProportionsContent} from "./seeds/cpnu-proporcoes.ts";
import {itaPolynomialContent} from "./seeds/polinomios-ita.ts";
import {itaTrigonometryContent} from "./seeds/trigonometria-ita.ts";
import {itaFunctionsContent} from "./seeds/funcoes-ita.ts";
import {modelingContent} from "./seeds/enem-modelagem.ts";
import {graphContent} from "./seeds/enem-graficos.ts";
import {dependenceContent} from "./seeds/enem-dependencia.ts";
import {optimizationContent} from "./seeds/calculo-otimizacao.ts";
import {countingContent} from "./seeds/contagem-ita.ts";
import {systemsContent} from "./seeds/sistemas-ita.ts";
import {variationArgumentContent} from "./seeds/enem-argumentacao-variacao.ts";
import {variationDecisionContent} from "./seeds/enem-decisoes-variacao.ts";
import {algebraArgumentContent} from "./seeds/enem-argumentacao-algebrica.ts";
import {geometryDecisionContent} from "./seeds/enem-decisoes-geometricas.ts";
import {dataInferenceContent} from "./seeds/enem-inferencia-dados.ts";
import {tableProblemContent} from "./seeds/enem-problemas-tabelas.ts";
import {dataArgumentContent} from "./seeds/enem-argumentacao-dados.ts";
import {statisticalArgumentContent} from "./seeds/enem-argumentacao-estatistica.ts";
import {statisticalDecisionContent} from "./seeds/enem-decisoes-estatisticas.ts";
import {planeGeometryContent} from "./seeds/ita-geometria-plana.ts";
import {analyticGeometryContent} from "./seeds/ita-geometria-analitica.ts";
import {spatialGeometryContent} from "./seeds/ita-geometria-espacial.ts";
import {numericRepresentationContent} from "./seeds/enem-representacoes-numericas.ts";
import {numericOperationsContent} from "./seeds/enem-operacoes-numericas.ts";
import {countingPatternContent} from "./seeds/enem-padroes-contagem.ts";
import {numericValidationContent} from "./seeds/enem-validacao-numerica.ts";
import {numericDecisionContent} from "./seeds/enem-decisoes-numericas.ts";
const materials=[...processEvaluationContent,...technologyPropertiesContent,...thermodynamicsContent,...radiationContent,...scientificRepresentationContent,...motionContent,...measurementValidationContent,...measureDecisionContent,...scaleRepresentationContent,...measurementProblemsContent,...unitRelationsContent,...geometricReasoningContent,...appliedGeometryContent,...shapePropertiesContent,...spatialOrientationContent,...numericDecisionContent,...numericValidationContent,...countingPatternContent,...numericOperationsContent,...numericRepresentationContent,...spatialGeometryContent,...analyticGeometryContent,...planeGeometryContent,...statisticalDecisionContent,...statisticalArgumentContent,...dataArgumentContent,...tableProblemContent,...dataInferenceContent,...geometryDecisionContent,...algebraArgumentContent,...variationDecisionContent,...variationArgumentContent,...systemsContent,...countingContent,...optimizationContent,...dependenceContent,...graphContent,...modelingContent,...itaFunctionsContent,...itaTrigonometryContent,...itaPolynomialContent,...approximationContent,...cpnuProportionsContent,...implicitContent,...cpnuMeasuresContent,...initialMath,...reasoningMath,...resourcesMath,...initialMedia,...originalDiagrams,...dynamicsContent,...probabilityContent,...itaWrittenDrafts,itaEssayDraft,cpnuMorningEssay,...portugueseLessons,...arithmeticContent,...sequenceComplexContent,...calculusLimitsContent,...cpnuNumbersContent];
export function contentId(slug:string){
 const hex=createHash("sha256").update("atlas-mvp-content-v1:"+slug).digest("hex").slice(0,32);
 return hex.slice(0,8)+"-"+hex.slice(8,12)+"-5"+hex.slice(13,16)+"-a"+hex.slice(17,20)+"-"+hex.slice(20);
}
export async function seedContent(pool:Pool,email:string){
 const c=await pool.connect();
 try{
  await c.query("BEGIN");
  await c.query("SELECT pg_advisory_xact_lock(hashtext('atlas-seed-content-v1'))");
  const {rows:[author]}=await c.query("SELECT id FROM atlas_user WHERE email=$1 AND verified_at IS NOT NULL AND role IN('editor','admin')",[email.trim().toLowerCase()]);
  if(!author)throw new Error("Verified editorial author required");
  let created=0;
  for(const material of materials){
   const {rows:[skill]}=await c.query("SELECT id FROM curriculum_skill WHERE code=$1",[material.skill]);
   if(!skill)throw new Error("Run official-source curriculum draft seed first");
   const id=contentId(material.slug),family=material.family??null;
   const {rows:[existing]}=await c.query("SELECT id,skill_id,kind,family,assessment_purpose FROM editorial_entry WHERE id=$1",[id]);
   if(existing){
    if(existing.skill_id!==skill.id||existing.kind!==material.kind||existing.family!==family||existing.assessment_purpose!==(material.purpose??"formative"))throw new Error("Seed entry identity drift");
    // Do not overwrite real reviewer corrections, retirement, or published versions.
    // The stable identity prevents repeated imports; subsequent edits belong to CMS.
    continue;
   }
   await c.query("INSERT INTO editorial_entry(id,owner_id,skill_id,kind,family,assessment_purpose) VALUES($1,$2,$3,$4,$5,$6)",[id,author.id,skill.id,material.kind,family,material.purpose??"formative"]);
   await c.query("INSERT INTO editorial_revision(entry_id,revision,title,author_id,academic_level,level_reason) VALUES($1,1,$2,$3,$4,$5)",[id,material.title,author.id,material.level??"unclassified",material.levelReason??""]);
   for(const [position,b] of material.blocks.entries()){
    await c.query("INSERT INTO editorial_block(entry_id,revision,position,kind,body,url,rights,points) VALUES($1,1,$2,$3,$4,$5,$6,$7)",[id,position,b.kind,b.body,b.url??null,b.rights??null,b.points??null]);
   }
   created++;
  }
  await c.query("COMMIT");
  return {created,materials:materials.length,publishedBySeed:0};
 }catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}
}
if(import.meta.main){
 const {DATABASE_URL,ATLAS_SEED_AUTHOR_EMAIL}=process.env;
 if(!DATABASE_URL||!ATLAS_SEED_AUTHOR_EMAIL)throw new Error("DATABASE_URL and ATLAS_SEED_AUTHOR_EMAIL required");
 const pool=new Pool({connectionString:DATABASE_URL});
 try{console.log(JSON.stringify(await seedContent(pool,ATLAS_SEED_AUTHOR_EMAIL)));}finally{await pool.end();}
}
