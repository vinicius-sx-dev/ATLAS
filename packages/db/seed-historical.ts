import {Pool} from "pg";
import {createHash} from "node:crypto";
const catalog="https://www.vestibular.ita.br/provas.htm";
const rows=[
 {edition:"2023",pages:32,questions:60,description:"Primeira fase, cinco disciplinas com 12 itens cada, incluindo Português. Não aplicar as regras da edição 2027."},
 {edition:"2024",pages:22,questions:60,description:"Primeira fase, 60 itens em cinco disciplinas, incluindo Português. Consultar instruções e gabarito da própria edição."},
 {edition:"2025",pages:28,questions:48,description:"Primeira fase, 48 itens: Matemática, Física, Química e Inglês, 12 por disciplina. Consultar instruções e gabarito da própria edição."}
];
export async function seedHistorical(pool:Pool,email:string){
 const c=await pool.connect();try{
  await c.query("BEGIN");await c.query("SELECT pg_advisory_xact_lock(hashtext('atlas-seed-historical-ita-v1'))");
  const {rows:[author]}=await c.query("SELECT id FROM atlas_user WHERE email=$1 AND verified_at IS NOT NULL AND role IN('editor','admin')",[email.trim().toLowerCase()]);
  if(!author)throw new Error("Verified editorial author required");
  let created=0;
  for(const row of rows){
   const hex=createHash("sha256").update("atlas-historical-ita:"+row.edition).digest("hex");
   const id=hex.slice(0,8)+"-"+hex.slice(8,12)+"-8"+hex.slice(13,16)+"-a"+hex.slice(17,20)+"-"+hex.slice(20,32);
   const {rowCount}=await c.query(`INSERT INTO historical_exam(id,institution,edition,phase,version,paper_url,answer_key_url,catalog_url,pages,question_count,duration_seconds,consulted_on,rights_mode,rights_evidence_url,rights_note,description,author_id)
    SELECT $1,'ITA',$2,'Primeira fase',coalesce(max(version),0)+1,$3,$4,$5,$6,$7,18000,'2026-12-17','link_only',$5,$8,$9,$10
    FROM historical_exam WHERE institution='ITA' AND edition=$2 AND phase='Primeira fase' ON CONFLICT(id) DO NOTHING`,
   [id,row.edition,"https://www.vestibular.ita.br/provas/"+row.edition+"_fase1.pdf","https://www.vestibular.ita.br/provas/gabarito_"+row.edition+".pdf",catalog,row.pages,row.questions,"Titular: Instituto Tecnológico de Aeronáutica; caderno e chave disponíveis no catálogo oficial. Somente direcionamento ao titular; nenhuma licença de reprodução conferida.",row.description,author.id]);
   if(rowCount)created++;
  }
  await c.query("COMMIT");return {created,records:rows.length,publishedBySeed:0};
 }catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}
}
if(import.meta.main){
 const {DATABASE_URL,ATLAS_SEED_AUTHOR_EMAIL}=process.env;
 if(!DATABASE_URL||!ATLAS_SEED_AUTHOR_EMAIL)throw new Error("DATABASE_URL and ATLAS_SEED_AUTHOR_EMAIL required");
 const pool=new Pool({connectionString:DATABASE_URL});try{console.log(JSON.stringify(await seedHistorical(pool,ATLAS_SEED_AUTHOR_EMAIL)));}finally{await pool.end();}
}
