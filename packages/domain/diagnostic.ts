import { observeBkt, type BktParameters } from './bkt.ts';
export const diagnosticPolicy = 'bkt-diagnostic-v2';
// Conservative engineering prior; no Atlas calibration or validity claim.
export const diagnosticPrior: BktParameters = {initialMastery:0.5, learn:0, slip:0.1, guess:0.25};
export type Observation = {skill_id:string; correct:boolean;subject?:string};
export type Candidate = {id:string; skill_id:string; family:string; difficulty:number; expected_seconds:number; impact:number;subject?:string};
export function diagnosticProfile(observations: Observation[]) {
  const profile = new Map<string,{estimate:number; count:number}>();
  for (const event of observations) {
    const old = profile.get(event.skill_id);
    profile.set(event.skill_id,{estimate:observeBkt(old?.estimate ?? null,event.correct,diagnosticPrior),count:(old?.count ?? 0)+1});
  }
  return profile;
}
function entropy(p:number){return p<=0||p>=1?0:-p*Math.log2(p)-(1-p)*Math.log2(1-p);}
export function expectedBktInformation(p:number){
  const {slip,guess}=diagnosticPrior;
  const correctProbability=p*(1-slip)+(1-p)*guess;
  return Math.max(0,entropy(p)-correctProbability*entropy(observeBkt(p,true,diagnosticPrior))-(1-correctProbability)*entropy(observeBkt(p,false,diagnosticPrior)));
}
export function selectDiagnostic(candidates: Candidate[], observations: Observation[], remaining:number,policy=diagnosticPolicy) {
  const profile = diagnosticProfile(observations);
  const bySubject=new Map<string,number>();
  for(const event of observations)if(event.subject)bySubject.set(event.subject,(bySubject.get(event.subject)??0)+1);
  return candidates.filter(c=>c.expected_seconds<=remaining).map(c=>{
    const p = profile.get(c.skill_id);
    // Unobserved skills have coverage priority, not a reported mastery of 0.5.
    const estimate = p?.estimate ?? diagnosticPrior.initialMastery;
    const uncertainty = 4 * estimate * (1-estimate);
    const desiredDifficulty = estimate < .35 ? 1 : estimate > .75 ? 3 : 2;
    const information=expectedBktInformation(estimate);
    const fit=1-Math.abs(c.difficulty-desiredDifficulty)/2;
    const subjectCoverage=1/(1+(bySubject.get(c.subject??"")??0));
    const value=policy==='bkt-diagnostic-v1'
      ?.35*uncertainty+.25*Number(!p)+.20*Math.min(c.impact/5,1)+.10*fit+.10/(1+(p?.count??0))
      :.30*information+.25*Number(!p)+.15*Math.min(c.impact/5,1)+.15*fit+.10/(1+(p?.count??0))+.05*subjectCoverage;
    const score=value/Math.max(c.expected_seconds/60,.5);
    return {candidate:c,score,reason:!p?'coverage':desiredDifficulty===1?'probe-foundation':desiredDifficulty===3?'probe-transfer':'reduce-uncertainty'};
  }).sort((a,b)=>b.score-a.score||a.candidate.id.localeCompare(b.candidate.id))[0] ?? null;
}
