/**
 * ITA 2027 second-phase composition and scoring, based on the official
 * published document §§4.1.3, 4.2.1, 4.6.6, 4.7, checked 2026-12-18.
 * Scores are orientative Atlas practice scores, never admission decisions.
 * This pure policy does not provide editorial review or a timed attempt.
 */
export const itaWrittenFormat={
 objective:"ITA",edition:"2027",phase:"Segunda fase",
 source:"https://www.vestibular.ita.br/instrucoes/edital_2027.pdf",
 sessions:[
  {subject:"Matemática",seconds:14400,objective:0,written:10,essay:0},
  {subject:"Química",seconds:14400,objective:0,written:10,essay:0},
  {subject:"Física",seconds:14400,objective:0,written:10,essay:0},
  {subject:"Português",seconds:14400,objective:15,written:0,essay:1}
 ],
 essayCriteria:["tema","tipo","coerencia","coesao","norma"] as const
} as const;
type CorrectionState={state:"pending"|"third_required"|"panel_required";score:null}|{state:"resolved";score:number};
type Grade={reviewer:string;score:number};
type EssayGrade={reviewer:string;criteria:readonly number[]};
function validGrade(n:number,max:number){return Number.isFinite(n)&&n>=0&&n<=max;}
function distinctReviewers(grades:readonly {reviewer:string}[]){
 if(grades.length>3||grades.some(g=>!g.reviewer.trim())||new Set(grades.map(g=>g.reviewer)).size!==grades.length)throw new RangeError("INVALID_INDEPENDENT_REVIEWERS");
}
const mean=(values:readonly number[])=>values.reduce((sum,value)=>sum+value,0)/values.length;
const pending=(state:"pending"|"third_required"|"panel_required"):CorrectionState=>({state,score:null});
const resolved=(score:number):CorrectionState=>({state:"resolved",score});
const largestTwo=(values:readonly number[])=>[...values].sort((a,b)=>b-a).slice(0,2);
/** §4.6.6.2: reviewers' totals on the 0–10 scale; preserve null until
 * independent assessments settle. Blank is explicitly resolved by caller,
 * not simulated as missing grades. */
export function resolveItaWritten(grades:readonly Grade[]):CorrectionState{
 distinctReviewers(grades);
 if(grades.some(g=>!validGrade(g.score,10)))throw new RangeError("INVALID_WRITTEN_SCORE");
 if(grades.length<2)return pending("pending");
 const [a,b]=grades;
 if(Math.abs(a.score-b.score)<=2){
  if(grades.length!==2)throw new RangeError("UNNECESSARY_THIRD_REVIEW");
  return resolved(mean([a.score,b.score]));
 }
 if(grades.length<3)return pending("third_required");
 return resolved(mean(largestTwo(grades.map(g=>g.score))));
}
/** §4.6.6.4: a disagreement of ≥1 in ANY criterion triggers a third
 * correction, even if total scores agree. If the two highest totals
 * remain >2 apart the result stays pending a panel; never auto-resolved.
 * Explicit zero grounds (theme, genre, copying, line length) must be
 * adjudicated separately by the human reviewer; do not infer from typing. */
export function resolveItaEssay(grades:readonly EssayGrade[]):CorrectionState{
 distinctReviewers(grades);
 if(grades.some(g=>g.criteria.length!==5||g.criteria.some(n=>!validGrade(n,2))))throw new RangeError("INVALID_ESSAY_CRITERIA");
 if(grades.length<2)return pending("pending");
 const totals=grades.map(g=>g.criteria.reduce((s,n)=>s+n,0));
 const discrepancy=Math.abs(totals[0]-totals[1])>2||grades[0].criteria.some((n,i)=>Math.abs(n-grades[1].criteria[i])>=1);
 if(!discrepancy){
  if(grades.length!==2)throw new RangeError("UNNECESSARY_THIRD_REVIEW");
  return resolved(mean(totals));
 }
 if(grades.length<3)return pending("third_required");
 const top=largestTwo(totals);
 return top[0]-top[1]>2?pending("panel_required"):resolved(mean(top));
}
type WrittenSubjects="Matemática"|"Física"|"Química";
export function itaSecondPhaseResult(input:{written:Record<WrittenSubjects,readonly (number|null)[]>;portugueseCorrect:number|null;essayScore:number|null;firstPhaseMean:number|null}){
 const subjects=["Matemática","Química","Física"] as const;
 for(const subject of subjects){
  const scores=input.written[subject];
  if(scores.length!==10||scores.some(n=>n!==null&&!validGrade(n,10)))throw new RangeError("INVALID_WRITTEN_SECTION");
 }
 const {portugueseCorrect,essayScore,firstPhaseMean}=input;
 if(portugueseCorrect!==null&&(!Number.isInteger(portugueseCorrect)||!validGrade(portugueseCorrect,15))||essayScore!==null&&!validGrade(essayScore,10)||firstPhaseMean!==null&&!validGrade(firstPhaseMean,10))throw new RangeError("INVALID_PHASE_SCORE");
 const written=Object.fromEntries(subjects.map(s=>[s,input.written[s].some(n=>n===null)?null:mean(input.written[s] as readonly number[])])) as Record<WrittenSubjects,number|null>;
 const objective=portugueseCorrect===null?null:portugueseCorrect*10/15;
 const portuguese=objective===null||essayScore===null?null:mean([objective,essayScore]);
 const sections={...written,"Português":portuguese};
 const scores=Object.values(sections);
 const secondComplete=scores.every(n=>n!==null);
 // Missing correction is NOT zero, and no final average while anything pending.
 const indicativeOverall=secondComplete&&firstPhaseMean!==null?mean([firstPhaseMean,...scores as number[]]):null;
 const belowSectionMinimum=scores.some(n=>n!==null&&n<4);
 const portugueseThreshold=portugueseCorrect===null||essayScore===null?null:portugueseCorrect>=6&&essayScore>=4;
 return {sections,objectivePortuguese:objective,essay:essayScore,secondComplete,indicativeOverall,belowSectionMinimum,portugueseThreshold,
  note:"Pontuações orientativas de treino; não equivalem a classificação ou nota oficial."};
}
