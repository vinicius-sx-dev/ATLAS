// One fresh objective assessment per skill. Not a calibrated mastery standard.
export const assessmentFormMinimum={application:6,transfer:2} as const;
export const assessmentFormBands={application:[1,1,2,2,3,3],transfer:[3]} as const;
export type AssessmentDimension=keyof typeof assessmentFormMinimum;
type Candidate={dimension:string|null;difficulty:number|null};
/** Call with one independent family per row. Checks the same quota as the runtime selector.
 * An adequate initial form does not guarantee enough families for repeated attempts.
 */
export function supportsAssessmentForm(items:Candidate[]){
 return (Object.keys(assessmentFormMinimum) as AssessmentDimension[]).every(dimension=>{
  const candidates=items.filter(i=>i.dimension===dimension);
  if(candidates.length<assessmentFormMinimum[dimension])return false;
  return [1,2,3].every(difficulty=>candidates.filter(i=>i.difficulty===difficulty).length>=assessmentFormBands[dimension].filter(b=>b===difficulty).length);
 });
}
