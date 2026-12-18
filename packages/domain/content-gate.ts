type Metric={metric:string;minimumReached:boolean};
type Coverage={objective:string;skills:number;skillsWithLesson:number;skillsWithOperationalPools:number};
export function contentGateBlockers(input:{metrics:Metric[];matrices:Coverage[];excludedQuestions:string[];exactDuplicates:string[][];crossPoolGroups:string[][]}){
 const blockers=input.metrics.filter(m=>!m.minimumReached).map(m=>"MINIMUM:"+m.metric);
 if(input.excludedQuestions.length)blockers.push("QUESTION_PROVENANCE");
 if(input.exactDuplicates.length)blockers.push("DUPLICATE_PROMPT");
 if(input.crossPoolGroups.length)blockers.push("CROSS_POOL_FAMILY");
 for(const objective of ["ENEM","ITA"])if(!input.matrices.some(m=>m.objective===objective&&m.skills>0&&m.skillsWithLesson===m.skills&&m.skillsWithOperationalPools===m.skills))blockers.push("CORE_COVERAGE:"+objective);
 return blockers;
}
