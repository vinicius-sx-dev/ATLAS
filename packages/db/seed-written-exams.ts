import {Pool} from "pg";
import {contentId} from "./seed-content.ts";
import {itaWrittenDrafts} from "./seeds/ita-discursivas.ts";
import {itaEssayDraft,itaPortugueseDrafts} from "./seeds/ita-portugues.ts";
import {cpnuMorningDrafts,cpnuMorningEssay,cpnuMorningPrefix} from "./seeds/cpnu-matutino.ts";
import {cpnuMorningSubject,writtenSessionFormat} from "../domain/written-exam-format.ts";

const forms=[
 ...(["Matemática","Física","Química"] as const).map(subject=>({
  id:"blueprint-ita-written-2027-"+subject,subject,title:"ITA 2027 — "+subject+", forma discursiva autoral Atlas",
  items:itaWrittenDrafts.filter(x=>x.subject===subject),families:[],
 })),
 {
  id:"blueprint-ita-mixed-2027-portugues",subject:"Português",title:"ITA 2027 — Português e Redação, forma autoral Atlas",
  items:[itaEssayDraft],families:itaPortugueseDrafts.map(item=>"ita-mixed-2027-"+item.slug),
 },
 {
  id:"blueprint-cpnu8-2024-morning",subject:cpnuMorningSubject,title:"CPNU 2024 — Bloco 8, sessão matutina autoral Atlas",
  items:[cpnuMorningEssay],families:cpnuMorningDrafts.map(item=>cpnuMorningPrefix+item.slug),
 },
];

export async function seedWrittenExams(pool:Pool,email:string){
 const c=await pool.connect();
 try{
  await c.query("BEGIN");
  await c.query("SELECT pg_advisory_xact_lock(hashtext('atlas-seed-ita-written-2027-v1'))");
  const {rows:[author]}=await c.query("SELECT id FROM atlas_user WHERE email=$1 AND verified_at IS NOT NULL AND role IN('editor','admin')",[email.trim().toLowerCase()]);
  if(!author)throw new Error("Verified editorial author required");
  let created=0;
  for(const {id:slug,subject,title,items,families} of forms){
   const format=writtenSessionFormat(subject)!;
   if(items.length!==format.written+format.essay||families.length!==format.objective)throw new Error("Invalid written form size: "+slug);
   const {rows:[matrix]}=await c.query("SELECT m.id FROM curriculum_matrix m JOIN curriculum_source s ON s.id=m.source_id WHERE m.objective=$1 AND m.edition=$2 AND m.phase=$3 AND s.url=$4 ORDER BY m.version LIMIT 1",[format.objectiveName,format.edition,format.phase,format.source]);
   if(!matrix)throw new Error("Run exact edition curriculum seed first: "+slug);
   const id=contentId(slug);
   const {rows:[existing]}=await c.query("SELECT matrix_id,subject FROM written_exam_blueprint WHERE id=$1",[id]);
   if(existing){
    if(existing.matrix_id!==matrix.id||existing.subject!==subject)throw new Error("Seed written blueprint identity drift");
    continue;
   }
   await c.query("INSERT INTO written_exam_blueprint(id,matrix_id,subject,title,version,author_id) SELECT $1,$2,$3,$4,coalesce(max(version),0)+1,$5 FROM written_exam_blueprint WHERE matrix_id=$2 AND subject=$3 AND title=$4",[id,matrix.id,subject,title,author.id]);
   for(const [i,item] of items.entries())await c.query("INSERT INTO written_exam_blueprint_item(blueprint_id,position,entry_id,question_revision) VALUES($1,$2,$3,1)",[id,i+1,contentId(item.slug)]);
   const {rows:objectives}=await c.query("SELECT id,family FROM diagnostic_item WHERE family=ANY($1::text[]) AND purpose='institutional_mixed'",[families]);
   const byFamily=new Map(objectives.map(item=>[item.family,item.id]));
   if(objectives.length!==families.length||byFamily.size!==families.length)throw new Error("Run objectives seed first: "+slug);
   for(const [i,family] of families.entries()){
    await c.query("INSERT INTO written_exam_objective_blueprint(blueprint_id,position,item_id) VALUES($1,$2,$3)",[id,i+2,byFamily.get(family)]);
   }
   created++;
  }
  await c.query("COMMIT");return {created,blueprints:forms.length,publishedBySeed:0};
 }catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}
}
if(import.meta.main){
 const {DATABASE_URL,ATLAS_SEED_AUTHOR_EMAIL}=process.env;
 if(!DATABASE_URL||!ATLAS_SEED_AUTHOR_EMAIL)throw new Error("DATABASE_URL and ATLAS_SEED_AUTHOR_EMAIL required");
 const pool=new Pool({connectionString:DATABASE_URL});try{console.log(JSON.stringify(await seedWrittenExams(pool,ATLAS_SEED_AUTHOR_EMAIL)));}finally{await pool.end();}
}
