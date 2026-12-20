export type CurriculumTopic = {
  id: string;
  prerequisiteIds: readonly string[];
};

export class CurriculumError extends Error {
  readonly code: "OUTSIDE_MATRIX" | "DUPLICATE_TOPIC" | "PREREQUISITE_CYCLE" | "MODULE_CYCLE";

  constructor(code: CurriculumError["code"], id: string) {
    super(`${code}: ${id}`);
    this.code = code;
  }
}

export function orderCurriculum(topics: readonly CurriculumTopic[], selectedIds: readonly string[]): string[] {
  const byId = new Map<string, CurriculumTopic>();
  for (const topic of topics) {
    if (byId.has(topic.id)) throw new CurriculumError("DUPLICATE_TOPIC", topic.id);
    byId.set(topic.id, topic);
  }

  const visiting = new Set<string>();
  const visited = new Set<string>();
  const ordered: string[] = [];

  function visit(id: string): void {
    if (visited.has(id)) return;
    if (visiting.has(id)) throw new CurriculumError("PREREQUISITE_CYCLE", id);
    const topic = byId.get(id);
    if (!topic) throw new CurriculumError("OUTSIDE_MATRIX", id);
    visiting.add(id);
    for (const prerequisite of topic.prerequisiteIds) visit(prerequisite);
    visiting.delete(id);
    visited.add(id);
    ordered.push(id);
  }

  for (const id of selectedIds) visit(id);
  return ordered;
}

export type ModuleTopic=CurriculumTopic&{subject:string;moduleLabel:string|null;title:string};
// Subject qualifies labels; two equal labels in different subjects must never
// inadvertently merge. Missing labels are isolated single-skill modules.
export function curriculumModules(topics:readonly ModuleTopic[]){
 const skillOrder=orderCurriculum(topics,topics.map(t=>t.id)),byId=new Map(topics.map(t=>[t.id,t]));
 const key=(t:ModuleTopic)=>t.moduleLabel?JSON.stringify([t.subject,t.moduleLabel]):JSON.stringify([t.id]);
 const groups=new Map<string,{id:string;title:string;subject:string;skillIds:string[];prerequisiteIds:string[]}>();
 for(const id of skillOrder){
  const t=byId.get(id)!,groupId=key(t);
  const group=groups.get(groupId)??{id:groupId,title:t.moduleLabel??t.title,subject:t.subject,skillIds:[],prerequisiteIds:[]};
  group.skillIds.push(id);
  for(const prerequisite of t.prerequisiteIds){
   const ancestor=key(byId.get(prerequisite)!);
   if(ancestor!==groupId&&!group.prerequisiteIds.includes(ancestor))group.prerequisiteIds.push(ancestor);
  }
  groups.set(groupId,group);
 }
 let order:string[];
 try{order=orderCurriculum([...groups.values()],[...groups.keys()]);}catch(e){
  if(e instanceof CurriculumError&&e.code==="PREREQUISITE_CYCLE")throw new CurriculumError("MODULE_CYCLE",e.message);
  throw e;
 }
 return order.map(id=>groups.get(id)!);
}
