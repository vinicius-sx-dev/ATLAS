import type {SeedBlock,SeedMaterial} from "./matematica-inicial.ts";
import type {ObjectiveRow} from "./objetivas-proporcao.ts";

export const enemNaturezaSource="https://download.inep.gov.br/download/enem/matriz_referencia.pdf";
type ObjectiveQuestion=[slug:string,prompt:string,answer:string,distractors:[string,string,string],solution:string];

export function natureDrafts(skill:"ENEM-CN-17"|"ENEM-CN-18"|"ENEM-CN-19"|"ENEM-CN-20"|"ENEM-CN-21"|"ENEM-CN-22"){
 const reference:SeedBlock={kind:"reference",body:`INEP, Matriz de Referência do ENEM, Ciências da Natureza, H${Number(skill.slice(-2))}. Desenvolvimento original Atlas.`,
  url:enemNaturezaSource,rights:"LINK_ONLY — referência curricular, sem reprodução de questões."};
 return {
  lesson(slug:string,title:string,blocks:SeedBlock[]):SeedMaterial{
   return {slug,skill,title,kind:"lesson",blocks:[...blocks,reference]};
  },
  exercise(slug:string,title:string,prompt:string,criteria:[string,number][]):SeedMaterial{
   return {slug,skill,title,kind:"open_question",purpose:"independent_reasoning",family:slug,
    blocks:[{kind:"prompt",body:prompt},...criteria.map(([body,points])=>({kind:"rubric" as const,body,points})),reference]};
  },
  pool(purpose:"diagnostic"|"practice"|"module_check"|"proficiency"|"retention",questions:ObjectiveQuestion[]):ObjectiveRow[]{
   const diagnostic=purpose==="diagnostic", bands=diagnostic?[1,2,3] as const:[1,1,2,2,3,3,2,3] as const;
   if(questions.length!==bands.length)throw new Error(`Unexpected draft pool size for ${skill} / ${purpose}`);
   return questions.map(([slug,prompt,answer,distractors,solution],i)=>({
    purpose,slug,prompt,answer,distractors,solution,difficulty:bands[i],dimension:i>=(diagnostic?2:6)?"transfer":"application",
   }));
  },
 };
}
