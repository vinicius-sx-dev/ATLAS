import {Pool} from "pg";
import {itaPhase1Drafts} from "./seeds/objetivas-ita-fase1.ts";
import {institutionalObjectiveFormats} from "../domain/institutional-exam.ts";
const id="48ef8cb1-2997-41d2-ae5c-b81fb112ed11";
const title="ITA 2027 — primeira fase, forma autoral Atlas";
export async function seedExams(pool:Pool,email:string){
 const c=await pool.connect();
 try{
  await c.query("BEGIN");
  await c.query("SELECT pg_advisory_xact_lock(hashtext('atlas-seed-exam-ita-2027-v1'))");
  const {rows:[author]}=await c.query("SELECT id FROM atlas_user WHERE email=$1 AND verified_at IS NOT NULL AND role IN('editor','admin')",[email.trim().toLowerCase()]);
  if(!author)throw new Error("Verified editorial author required");
  const p=institutionalObjectiveFormats["ita-2027-phase1"];
  const {rows:[matrix]}=await c.query(`SELECT m.id FROM curriculum_matrix m JOIN curriculum_source s ON s.id=m.source_id
   WHERE m.objective=$1 AND m.edition=$2 AND m.phase=$3 AND s.url=$4 ORDER BY m.version LIMIT 1`,[p.objective,p.edition,p.phase,p.source]);
  if(!matrix)throw new Error("Run exact edition curriculum seed first");
  const {rows:[existing]}=await c.query("SELECT id,matrix_id,kind,format_policy FROM exam_blueprint WHERE id=$1",[id]);
  if(existing){
   if(existing.matrix_id!==matrix.id||existing.kind!=="institutional_full_objective"||existing.format_policy!=="ita-2027-phase1")throw new Error("Seed blueprint identity drift");
   await c.query("COMMIT");return {created:0,blueprints:1,publishedBySeed:0};
  }
  const groups=new Map<string,{skill:string;difficulty:number;quantity:number}>();
  for(const item of itaPhase1Drafts){
   const key=item.skill+":"+item.difficulty,group=groups.get(key);
   if(group)group.quantity++;else groups.set(key,{skill:item.skill,difficulty:item.difficulty,quantity:1});
   const {rowCount}=await c.query(`SELECT 1 FROM diagnostic_item i JOIN curriculum_skill s ON s.id=i.skill_id
    JOIN curriculum_matrix_skill ms ON ms.skill_id=s.id AND ms.matrix_id=$1
    WHERE s.code=$2 AND i.family=$3 AND i.purpose='simulation' AND cardinality(i.options)=5`,[matrix.id,item.skill,"ita-phase1-"+item.slug]);
   if(!rowCount)throw new Error("Run seed:objectives first; absent item "+item.slug);
  }
  await c.query(`INSERT INTO exam_blueprint(id,matrix_id,title,version,kind,duration_seconds,source_url,rights_note,scope_note,author_id,option_count,format_policy)
    SELECT $1,$2,$3,coalesce(max(version),0)+1,'institutional_full_objective',$4,$5,$6,$7,$8,$9,'ita-2027-phase1' FROM exam_blueprint WHERE matrix_id=$2 AND title=$3`,
    [id,matrix.id,title,p.seconds,p.source,"LINK_ONLY — edital de referência; forma e questões autorais Atlas, não caderno oficial.",
    "Estrutura de 48 itens/300 minutos, 12 por disciplina. Questões e textos de leitura originais; não equivalência de dificuldade nem reprodução oficial. Revisão independente obrigatória da matriz, do banco e do blueprint.",author.id,p.optionCount]);
  for(const g of groups.values())await c.query(`INSERT INTO exam_blueprint_quota(blueprint_id,matrix_id,skill_id,difficulty,quantity)
   SELECT $1,$2,s.id,$3,$4 FROM curriculum_skill s WHERE s.code=$5`,[id,matrix.id,g.difficulty,g.quantity,g.skill]);
  await c.query("COMMIT");return {created:1,blueprints:1,publishedBySeed:0};
 }catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}
}
if(import.meta.main){
 const {DATABASE_URL,ATLAS_SEED_AUTHOR_EMAIL}=process.env;
 if(!DATABASE_URL||!ATLAS_SEED_AUTHOR_EMAIL)throw new Error("DATABASE_URL and ATLAS_SEED_AUTHOR_EMAIL required");
 const pool=new Pool({connectionString:DATABASE_URL});try{console.log(JSON.stringify(await seedExams(pool,ATLAS_SEED_AUTHOR_EMAIL)));}finally{await pool.end();}
}
