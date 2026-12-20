type Metric={metric:string;minimumReached:boolean};
type Coverage={objective:string;edition:string;phase:string;skills:number;skillsWithLesson:number;skillsWithOperationalPools:number};
export function contentGateBlockers(input:{metrics:Metric[];matrices:Coverage[];excludedQuestions:string[];exactDuplicates:string[][];crossPoolGroups:string[][]}){
 const blockers=input.metrics.filter(m=>!m.minimumReached).map(m=>"MINIMUM:"+m.metric);
 if(input.excludedQuestions.length)blockers.push("QUESTION_PROVENANCE");
 if(input.exactDuplicates.length)blockers.push("DUPLICATE_PROMPT");
 if(input.crossPoolGroups.length)blockers.push("CROSS_POOL_FAMILY");
 const complete=(m:Coverage)=>m.skills>0&&m.skillsWithLesson===m.skills&&m.skillsWithOperationalPools===m.skills;
 if(!input.matrices.some(m=>m.objective==="ENEM"&&m.phase==="Prova objetiva — matriz de referência"&&complete(m)))blockers.push("CORE_COVERAGE:ENEM");
 const ita=input.matrices.filter(m=>m.objective==="ITA"&&complete(m));
 if(!ita.some(m=>m.phase==="Primeira fase"&&ita.some(n=>n.edition===m.edition&&n.phase==="Segunda fase")))blockers.push("CORE_COVERAGE:ITA");
 return blockers;
}
