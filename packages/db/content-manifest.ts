// This allowlist projects review metadata from the same PostgreSQL snapshot
// used for the release digest. It never serializes authored answers or users.
type RecordData = Record<string,unknown>;
type Inventory = {
 objectives:RecordData[] | null;
 editorial:{entry:RecordData;revision:RecordData;blocks:RecordData[] | null}[] | null;
 cards:{card:RecordData;source:RecordData}[] | null;
 matrices:{matrix:RecordData;source:RecordData;skills:{membership:RecordData;skill:RecordData}[] | null}[] | null;
 historical:RecordData[] | null;
 blueprints:{blueprint:RecordData;quotas:RecordData[] | null}[] | null;
 written_blueprints:{blueprint:RecordData;items:RecordData[] | null;objectives:RecordData[] | null}[] | null;
};

function sourceUrl(value:unknown){
 if(typeof value!=="string")return null;
 const url=URL.parse(value);
 if(!url||url.protocol!=="https:"||url.username||url.password)return null;
 url.search="";
 // Only simple page locators are safe to copy into a portable manifest.
 if(!/^#page=\d+$/.test(url.hash))url.hash="";
 return url.href;
}

function source(record:RecordData){
 return {
  id:record.id,url:sourceUrl(record.url),publisher:record.publisher,
  edition:record.edition_label,consultedOn:record.consulted_on,rights:record.rights_note,
 };
}

export function projectPublishedManifest(inventory:Inventory){
 return {
  objectives:(inventory.objectives??[]).map(d=>({
   id:d.id,revision:d.editorial_revision,skillId:d.skill_id,family:d.family,purpose:d.purpose,
   difficulty:d.difficulty,dimension:d.dimension,level:d.academic_level,sourceUrl:sourceUrl(d.source_url),rights:d.rights,
  })),
  materials:(inventory.editorial??[]).map(({entry:e,revision:r,blocks})=>({
   id:e.id,revision:r.revision,kind:e.kind,skillId:e.skill_id,family:e.family,purpose:e.assessment_purpose,
   sources:(blocks??[]).filter(b=>typeof b.url==="string").map(b=>({kind:b.kind,url:sourceUrl(b.url),rights:b.rights})),
  })),
  flashcards:(inventory.cards??[]).map(({card:f,source:s})=>({id:f.id,version:f.version,skillId:f.skill_id,source:source(s)})),
  matrices:(inventory.matrices??[]).map(({matrix:m,source:s,skills})=>({
   id:m.id,version:m.version,objective:m.objective,edition:m.edition,phase:m.phase,source:source(s),
   skills:(skills??[]).map(({membership,skill})=>({code:skill.code,subject:skill.subject,locator:membership.source_locator})),
  })),
  historical:(inventory.historical??[]).map(h=>({
   id:h.id,version:h.version,institution:h.institution,phase:h.phase,edition:h.edition,
   catalogUrl:sourceUrl(h.catalog_url),rightsEvidenceUrl:sourceUrl(h.rights_evidence_url),rightsMode:h.rights_mode,
  })),
  objectiveForms:(inventory.blueprints??[]).map(({blueprint:b,quotas})=>({
   id:b.id,version:b.version,matrixId:b.matrix_id,format:b.format_policy,
   sourceUrl:sourceUrl(b.source_url),rights:b.rights_note,durationSeconds:b.duration_seconds,alternatives:b.option_count,
   quotas:(quotas??[]).map(q=>({skillId:q.skill_id,difficulty:q.difficulty,quantity:q.quantity})),
  })),
  writtenForms:(inventory.written_blueprints??[]).map(({blueprint:b,items,objectives})=>({
   id:b.id,version:b.version,matrixId:b.matrix_id,subject:b.subject,
   written:(items??[]).map(i=>({id:i.entry_id,revision:i.question_revision,position:i.position})),
   objective:(objectives??[]).map(i=>({id:i.item_id,position:i.position})),
  })),
 };
}
