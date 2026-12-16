import { observeBkt, type BktParameters } from './bkt.ts';
export const diagnosticPolicy = 'bkt-diagnostic-v1';
// Conservative engineering prior; no Atlas calibration or validity claim.
export const diagnosticPrior: BktParameters = {initialMastery:0.5, learn:0, slip:0.1, guess:0.25};
export type Observation = {skill_id:string; correct:boolean};
export type Candidate = {id:string; skill_id:string; family:string; difficulty:number; expected_seconds:number; impact:number};
export function diagnosticProfile(observations: Observation[]) {
  const profile = new Map<string,{estimate:number; count:number}>();
  for (const event of observations) {
    const old = profile.get(event.skill_id);
    profile.set(event.skill_id,{estimate:observeBkt(old?.estimate ?? null,event.correct,diagnosticPrior),count:(old?.count ?? 0)+1});
  }
  return profile;
}
export function selectDiagnostic(candidates: Candidate[], observations: Observation[], remaining:number) {
  const profile = diagnosticProfile(observations);
  return candidates.filter(c=>c.expected_seconds<=remaining).map(c=>{
    const p = profile.get(c.skill_id);
    // Unobserved skills have coverage priority, not a reported mastery of 0.5.
    const estimate = p?.estimate ?? diagnosticPrior.initialMastery;
    const uncertainty = 4 * estimate * (1-estimate);
    const desiredDifficulty = estimate < .35 ? 1 : estimate > .75 ? 3 : 2;
    const score = (.35*uncertainty + .25*Number(!p) + .20*Math.min(c.impact/5,1) + .10*(1-Math.abs(c.difficulty-desiredDifficulty)/2) + .10/(1+(p?.count??0)))/Math.max(c.expected_seconds/60,.5);
    return {candidate:c,score,reason:!p?'coverage':desiredDifficulty===1?'probe-foundation':desiredDifficulty===3?'probe-transfer':'reduce-uncertainty'};
  }).sort((a,b)=>b.score-a.score||a.candidate.id.localeCompare(b.candidate.id))[0] ?? null;
}
