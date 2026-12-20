import {Pool} from "pg";
import {contentId} from "./seed-content.ts";
import {itaWrittenDrafts} from "./seeds/ita-discursivas.ts";
import {itaWrittenFormat} from "../domain/ita-written-format.ts";
import {itaEssayDraft,itaPortugueseDrafts} from "./seeds/ita-portugues.ts";
export async function seedWrittenExams(pool:Pool,email:string){
 const c=await pool.connect();
 try{
  await c.query("BEGIN");
  await c.query("SELECT pg_advisory_xact_lock(hashtext('atlas-seed-ita-written-2027-v1'))");
  const {rows:[author]}=await c.query("SELECT id FROM atlas_user WHERE email=$1 AND verified_at IS NOT NULL AND role IN('editor','admin')",[email.trim().toLowerCase()]);
  if(!author)throw new Error("Verified editorial author required");
  const {rows:[matrix]}=await c.query("SELECT m.id FROM curriculum_matrix m JOIN curriculum_source s ON s.id=m.source_id WHERE m.objective=$1 AND m.edition=$2 AND m.phase=$3 AND s.url=$4 ORDER BY m.version LIMIT 1",[itaWrittenFormat.objective,itaWrittenFormat.edition,itaWrittenFormat.phase,itaWrittenFormat.source]);
  if(!matrix)throw new Error("Run exact edition curriculum seed first");
  let created=0;
  for(const subject of ["Matemática","Física","Química"] as const){
   const id=contentId("blueprint-ita-written-2027-"+subject),title="ITA 2027 — "+subject+", forma discursiva autoral Atlas";
   const existing=(await c.query("SELECT matrix_id,subject FROM written_exam_blueprint WHERE id=$1",[id])).rows[0];
   if(existing){if(existing.matrix_id!==matrix.id||existing.subject!==subject)throw new Error("Seed written blueprint identity drift");continue;}
   const items=itaWrittenDrafts.filter(x=>x.subject===subject);
   if(items.length!==10)throw new Error("Ten items required per subject");
   await c.query("INSERT INTO written_exam_blueprint(id,matrix_id,subject,title,version,author_id) SELECT $1,$2,$3,$4,coalesce(max(version),0)+1,$5 FROM written_exam_blueprint WHERE matrix_id=$2 AND subject=$3 AND title=$4",[id,matrix.id,subject,title,author.id]);
   for(const [i,item] of items.entries())await c.query("INSERT INTO written_exam_blueprint_item(blueprint_id,position,entry_id,question_revision) VALUES($1,$2,$3,1)",[id,i+1,contentId(item.slug)]);
   created++;
  }
  const mixedId=contentId("blueprint-ita-mixed-2027-portugues"),subject="Português",title="ITA 2027 — Português e Redação, forma autoral Atlas";
  const existing=(await c.query("SELECT matrix_id,subject FROM written_exam_blueprint WHERE id=$1",[mixedId])).rows[0];
  if(existing){if(existing.matrix_id!==matrix.id||existing.subject!==subject)throw new Error("Seed mixed blueprint identity drift");}
  else{
   if(itaPortugueseDrafts.length!==15)throw new Error("Fifteen Portuguese items required");
   await c.query("INSERT INTO written_exam_blueprint(id,matrix_id,subject,title,version,author_id) SELECT $1,$2,$3,$4,coalesce(max(version),0)+1,$5 FROM written_exam_blueprint WHERE matrix_id=$2 AND subject=$3 AND title=$4",[mixedId,matrix.id,subject,title,author.id]);
   await c.query("INSERT INTO written_exam_blueprint_item(blueprint_id,position,entry_id,question_revision) VALUES($1,1,$2,1)",[mixedId,contentId(itaEssayDraft.slug)]);
   for(const [index,item] of itaPortugueseDrafts.entries()){
    const {rows}=await c.query("SELECT id FROM diagnostic_item WHERE family=$1 AND purpose='institutional_mixed'",["ita-mixed-2027-"+item.slug]);
    if(rows.length!==1)throw new Error("Run objectives seed first; expected one mixed objective "+item.slug);
    await c.query("INSERT INTO written_exam_objective_blueprint(blueprint_id,position,item_id) VALUES($1,$2,$3)",[mixedId,index+2,rows[0].id]);
   }
   created++;
  }
  await c.query("COMMIT");return {created,blueprints:4,publishedBySeed:0};
 }catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}
}
if(import.meta.main){
 const {DATABASE_URL,ATLAS_SEED_AUTHOR_EMAIL}=process.env;
 if(!DATABASE_URL||!ATLAS_SEED_AUTHOR_EMAIL)throw new Error("DATABASE_URL and ATLAS_SEED_AUTHOR_EMAIL required");
 const pool=new Pool({connectionString:DATABASE_URL});try{console.log(JSON.stringify(await seedWrittenExams(pool,ATLAS_SEED_AUTHOR_EMAIL)));}finally{await pool.end();}
}
