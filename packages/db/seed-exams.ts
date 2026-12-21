import {unicampPhase1Drafts} from "./seeds/objetivas-unicamp-fase1.ts";
import {unicamp2027Program} from "./seeds/unicamp-curriculum.ts";
import {imePhase1Drafts} from "./seeds/objetivas-ime-fase1.ts";
import {imeAtiva2027Source} from "./seeds/ime-curriculum.ts";
import {fuvestPhase1Drafts} from "./seeds/objetivas-fuvest-fase1.ts";
import {fuvestProgramSource} from "./seeds/fuvest-curriculum.ts";
import {cpnuAfternoonDrafts,cpnuAfternoonSource} from "./seeds/objetivas-cpnu-tarde.ts";
import {Pool} from "pg";
import {itaPhase1Drafts} from "./seeds/objetivas-ita-fase1.ts";
import {enemDay2Drafts} from "./seeds/objetivas-enem-dia2.ts";
import {institutionalObjectiveFormats,type InstitutionalFormat} from "../domain/institutional-exam.ts";
const forms=[
 {id:"a6efb0ca-3d44-4b7a-b1c3-715dcf19ba21",title:"Unicamp 2027 — primeira fase, forma autoral Atlas",policy:"unicamp-2027-phase1-atlas" as InstitutionalFormat,
  matrixSource:unicamp2027Program,prefix:"unicamp-phase1-",items:unicampPhase1Drafts,
  scope:"72 itens originais de quatro alternativas em cinco horas. São 12 de Matemática, 12 de Língua Portuguesa e Literaturas, 7 de Inglês, 21 de Natureza e 20 de Humanas. A divisão interna das duas últimas áreas é editorial Atlas. Não cobre todas as leituras, interdisciplinaridade, segunda fase ou provas específicas. Sem nota oficial ou classificação."},
 {id:"0ad72b15-279a-4628-9d1e-76812d97a929",title:"IME CFG/Ativa 2026/2027 — primeira fase, forma autoral Atlas",policy:"ime-cfg-ativa-2026-2027-phase1-atlas" as InstitutionalFormat,
  matrixSource:imeAtiva2027Source,prefix:"ime-phase1-",items:imePhase1Drafts,
  scope:"40 questões originais em 300 minutos: 15 Matemática, 15 Física e 10 Química. Cinco alternativas nesta forma autoral. Conferir retificações, caderno da edição e discrepância no preâmbulo do edital em revisão independente; não cobre segunda fase nem calcula nota ou aprovação oficial."},
 {id:"5c69ec29-b178-4d73-91a6-249991cc1418",title:"FUVEST 2027 — primeira fase, forma autoral Atlas",policy:"fuvest-2027-phase1-atlas" as InstitutionalFormat,
  matrixSource:fuvestProgramSource,prefix:"fuvest-phase1-",items:fuvestPhase1Drafts,
  scope:"80 itens de cinco alternativas em 300 minutos. A distribuição entre 12 componentes é editorial Atlas, não quotas oficiais. Questões e textos originais; não cobre integralmente leituras obrigatórias, interdisciplinaridade ou segunda fase; não é caderno oficial nem equivalência de dificuldade. Revisão independente de programa, retificações, banco e blueprint obrigatória."},
 {id:"b33ec6e1-8b16-4dd8-8af2-38168ff78290",title:"CPNU 2024 — Bloco 8, tarde, forma autoral Atlas",policy:"cpnu-2024-bloco8-afternoon" as InstitutionalFormat,
  matrixSource:cpnuAfternoonSource,prefix:"cpnu-tarde-",items:cpnuAfternoonDrafts,
  scope:"Sessão objetiva da tarde, 45 itens/180 minutos, 15 por disciplina. Não inclui turno da manhã (Português/redação), notas ponderadas, títulos, classificação nem previsão de aprovação. Questões autorais; conteúdo jurídico histórico deve ser revisado à luz da edição de 2024. Não é caderno oficial."},
 {id:"48ef8cb1-2997-41d2-ae5c-b81fb112ed11",title:"ITA 2027 — primeira fase, forma autoral Atlas",policy:"ita-2027-phase1" as InstitutionalFormat,
  matrixSource:institutionalObjectiveFormats["ita-2027-phase1"].source,prefix:"ita-phase1-",items:itaPhase1Drafts,
  scope:"Estrutura de 48 itens/300 minutos, 12 por disciplina. Questões e textos de leitura originais; não equivalência de dificuldade nem reprodução oficial. Revisão independente obrigatória da matriz, do banco e do blueprint."},
 {id:"a5a48bf5-a8a9-4b37-bef7-5c10300dcbee",title:"ENEM 2026 — segundo dia, forma autoral Atlas",policy:"enem-2026-day2" as InstitutionalFormat,
  matrixSource:"https://download.inep.gov.br/download/enem/matriz_referencia.pdf",prefix:"enem-day2-",items:enemDay2Drafts,
  scope:"Estrutura de 90 itens/300 minutos, 45 Matemática e 45 Ciências da Natureza (15 Física, 15 Química, 15 Biologia no banco autoral). Cenários originais hipotéticos; sem reprodução oficial, TRI ou equivalência de dificuldade. Revisão independente da matriz, banco e blueprint."}
];
export async function seedExams(pool:Pool,email:string){
 const c=await pool.connect();
 try{
  await c.query("BEGIN");
  await c.query("SELECT pg_advisory_xact_lock(hashtext('atlas-seed-exam-ita-2027-v1'))");
  const {rows:[author]}=await c.query("SELECT id FROM atlas_user WHERE email=$1 AND verified_at IS NOT NULL AND role IN('editor','admin')",[email.trim().toLowerCase()]);
  if(!author)throw new Error("Verified editorial author required");
  let created=0;
  for(const form of forms){
   const {id,title,policy,matrixSource,prefix,items,scope}=form,p=institutionalObjectiveFormats[policy];
   const {rows:[matrix]}=await c.query(`SELECT m.id FROM curriculum_matrix m JOIN curriculum_source s ON s.id=m.source_id
    WHERE m.objective=$1 AND m.edition=$2 AND m.phase=$3 AND s.url=$4 ORDER BY m.version LIMIT 1`,[p.objective,p.edition,p.phase,matrixSource]);
   if(!matrix)throw new Error("Run exact edition curriculum seed first");
   const {rows:[existing]}=await c.query("SELECT id,matrix_id,kind,format_policy FROM exam_blueprint WHERE id=$1",[id]);
   if(existing){
    if(existing.matrix_id!==matrix.id||existing.kind!=="institutional_full_objective"||existing.format_policy!==policy)throw new Error("Seed blueprint identity drift");
    continue;
   }
   const groups=new Map<string,{skill:string;difficulty:number;quantity:number}>();
   for(const item of items){
    const key=item.skill+":"+item.difficulty,group=groups.get(key);
    if(group)group.quantity++;else groups.set(key,{skill:item.skill,difficulty:item.difficulty,quantity:1});
    const {rowCount}=await c.query(`SELECT 1 FROM diagnostic_item i JOIN curriculum_skill s ON s.id=i.skill_id
     JOIN curriculum_matrix_skill ms ON ms.skill_id=s.id AND ms.matrix_id=$1
     WHERE s.code=$2 AND i.family=$3 AND i.purpose='simulation' AND cardinality(i.options)=$4`,[matrix.id,item.skill,prefix+item.slug,p.optionCount]);
    if(!rowCount)throw new Error("Run seed:objectives first; absent item "+item.slug);
   }
   await c.query(`INSERT INTO exam_blueprint(id,matrix_id,title,version,kind,duration_seconds,source_url,rights_note,scope_note,author_id,option_count,format_policy)
     SELECT $1,$2,$3,coalesce(max(version),0)+1,'institutional_full_objective',$4,$5,$6,$7,$8,$9,$10 FROM exam_blueprint WHERE matrix_id=$2 AND title=$3`,
     [id,matrix.id,title,p.seconds,p.source,"LINK_ONLY — fonte institucional de referência; forma e questões autorais Atlas, não caderno oficial.",scope,author.id,p.optionCount,policy]);
   for(const g of groups.values())await c.query(`INSERT INTO exam_blueprint_quota(blueprint_id,matrix_id,skill_id,difficulty,quantity)
    SELECT $1,$2,s.id,$3,$4 FROM curriculum_skill s WHERE s.code=$5`,[id,matrix.id,g.difficulty,g.quantity,g.skill]);
   created++;
  }
  await c.query("COMMIT");return {created,blueprints:forms.length,publishedBySeed:0};
 }catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}
}
if(import.meta.main){
 const {DATABASE_URL,ATLAS_SEED_AUTHOR_EMAIL}=process.env;
 if(!DATABASE_URL||!ATLAS_SEED_AUTHOR_EMAIL)throw new Error("DATABASE_URL and ATLAS_SEED_AUTHOR_EMAIL required");
 const pool=new Pool({connectionString:DATABASE_URL});try{console.log(JSON.stringify(await seedExams(pool,ATLAS_SEED_AUTHOR_EMAIL)));}finally{await pool.end();}
}
