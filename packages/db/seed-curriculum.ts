import {createHash} from 'node:crypto';
import {Pool} from 'pg';
import {orderCurriculum,curriculumModules} from '../domain/curriculum.ts';
import {seedMatrices,sourceSets,seedModuleLabel} from './seeds/curriculum.ts';
function stableId(key:string) {
 const hex=createHash('sha256').update('atlas-seed-curriculum-v1:'+key).digest('hex');
 return hex.slice(0,8)+'-'+hex.slice(8,12)+'-8'+hex.slice(13,16)+'-a'+hex.slice(17,20)+'-'+hex.slice(20,32);
}
export async function seedCurriculum(pool:Pool,authorEmail:string) {
 const c=await pool.connect();
 try {
  await c.query('BEGIN');
  await c.query('SELECT pg_advisory_xact_lock(817126353)');
  const {rows:[actor]}=await c.query("SELECT id FROM atlas_user WHERE email=$1 AND verified_at IS NOT NULL AND role IN ('editor','admin')",[authorEmail.toLowerCase().trim()]);
  if(!actor)throw new Error('Verified editorial author required; seed never creates staff identities');
  let created=0;
  for(const matrix of seedMatrices){
   orderCurriculum(matrix.skills.map(s=>({id:s.code,prerequisiteIds:s.prerequisites})),matrix.skills.map(s=>s.code));
   curriculumModules(matrix.skills.map(s=>({id:s.code,title:s.title,subject:s.subject,moduleLabel:seedModuleLabel(s),prerequisiteIds:s.prerequisites})));
   const source=sourceSets[matrix.source];const matrixId=stableId(matrix.key);
   await c.query(`INSERT INTO curriculum_source(url,title,publisher,consulted_on,edition_label,rights_note) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(url,edition_label) DO NOTHING`,[source.url,source.title,source.publisher,source.consulted,source.edition,source.rights]);
   const {rows:[saved]}=await c.query(`SELECT id FROM curriculum_source WHERE url=$1 AND edition_label=$2 AND title=$3 AND publisher=$4 AND rights_note=$5`,[source.url,source.edition,source.title,source.publisher,source.rights]);
   if(!saved)throw new Error('Seed source metadata mismatch');
   const existing=(await c.query('SELECT objective,edition,phase,source_id FROM curriculum_matrix WHERE id=$1',[matrixId])).rows[0];
   if(existing){
    if(existing.objective!==matrix.objective||existing.edition!==matrix.edition||existing.phase!==matrix.phase||existing.source_id!==saved.id)throw new Error('Seed matrix identity mismatch');
    const {rows}=await c.query(`SELECT s.code,s.title,s.subject,ms.source_locator FROM curriculum_matrix_skill ms JOIN curriculum_skill s ON s.id=ms.skill_id WHERE ms.matrix_id=$1 ORDER BY s.code`,[matrixId]);
    const expected=matrix.skills.map(s=>({code:s.code,title:s.title,subject:s.subject,source_locator:s.locator})).sort((a,b)=>a.code.localeCompare(b.code));
    if(JSON.stringify(rows)!==JSON.stringify(expected))throw new Error('Seed matrix drift; create a new version instead of overwriting');
    const {rows:edges}=await c.query(`SELECT s.code AS skill,p.code AS prerequisite FROM curriculum_prerequisite e JOIN curriculum_skill s ON s.id=e.skill_id JOIN curriculum_skill p ON p.id=e.prerequisite_id WHERE matrix_id=$1 ORDER BY s.code,p.code`,[matrixId]);
    const expectedEdges=matrix.skills.flatMap(s=>s.prerequisites.map(p=>({skill:s.code,prerequisite:p}))).sort((a,b)=>a.skill.localeCompare(b.skill)||a.prerequisite.localeCompare(b.prerequisite));
    if(JSON.stringify(edges)!==JSON.stringify(expectedEdges))throw new Error('Seed prerequisite drift; create a new version instead of overwriting');

    continue;
   }
   for(const skill of matrix.skills){
    await c.query('INSERT INTO curriculum_skill(code,subject,title) VALUES($1,$2,$3) ON CONFLICT(code) DO NOTHING',[skill.code,skill.subject,skill.title]);
    const {rows:[stored]}=await c.query('SELECT id FROM curriculum_skill WHERE code=$1 AND subject=$2 AND title=$3',[skill.code,skill.subject,skill.title]);
    if(!stored)throw new Error('Seed skill metadata mismatch');
   }
   await c.query(`INSERT INTO curriculum_matrix(id,objective,edition,phase,version,source_id) SELECT $1,$2,$3,$4,coalesce(max(version),0)+1,$5 FROM curriculum_matrix WHERE objective=$2 AND edition=$3 AND phase=$4`,[matrixId,matrix.objective,matrix.edition,matrix.phase,saved.id]);
   await c.query('INSERT INTO curriculum_matrix_editorial(matrix_id,author_id,state) VALUES($1,$2,\'draft\')',[matrixId,actor.id]);
   for(const skill of matrix.skills){
    await c.query(`INSERT INTO curriculum_matrix_skill(matrix_id,skill_id,source_locator,module_label,reasoning_required) SELECT $1,id,$3,$4,true FROM curriculum_skill WHERE code=$2`,[matrixId,skill.code,skill.locator,seedModuleLabel(skill)]);
    for(const prereq of skill.prerequisites)await c.query(`INSERT INTO curriculum_prerequisite(matrix_id,skill_id,prerequisite_id) SELECT $1,s.id,p.id FROM curriculum_skill s CROSS JOIN curriculum_skill p WHERE s.code=$2 AND p.code=$3`,[matrixId,skill.code,prereq]);
   }
   created++;
  }
  await c.query('COMMIT');return {created,matrices:seedMatrices.length,publishedBySeed:0};
 }catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}
}
if(import.meta.main){
 const url=process.env.DATABASE_URL,email=process.env.ATLAS_SEED_AUTHOR_EMAIL;
 if(!url||!email)throw new Error('DATABASE_URL and ATLAS_SEED_AUTHOR_EMAIL required');
 const pool=new Pool({connectionString:url});
 try{console.log(JSON.stringify(await seedCurriculum(pool,email)));}finally{await pool.end();}
}
