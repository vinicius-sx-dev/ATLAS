import {fileURLToPath} from "node:url";
import {execFile} from "node:child_process";
import {randomBytes,randomUUID} from "node:crypto";
import {promisify} from "node:util";
import {Client,Pool} from "pg";
import {createAuthServer} from "../apps/api/http.ts";
import {hashPassword} from "../apps/api/identity-secrets.ts";
import {createGoal} from "../apps/api/goals.ts";
import {createStudySession} from "../apps/api/study-calendar.ts";
import {saveEditorial,editorialAction} from "../apps/api/editorial.ts";
import {draftBlueprint,blueprintAction} from "../apps/api/exams.ts";
import {draftDiagnosticItem,publishDiagnosticItem} from "../apps/api/diagnostics.ts";
import {saveStudentIdentity} from "../apps/api/student-participation.ts";

const endpoint=process.env.ATLAS_DEMO_ADMIN_URL;
const adminUrl=endpoint?new URL(endpoint):null;
if(process.env.NODE_ENV==="production"||!adminUrl||!["127.0.0.1","localhost","[::1]"].includes(adminUrl.hostname))
  throw new Error("Informe ATLAS_DEMO_ADMIN_URL de um PostgreSQL local com permissão para criar um banco descartável.");
const admin=new Client({connectionString:adminUrl.href});
const db="atlas_demo_"+randomUUID().replaceAll("-","");
const local=new URL(adminUrl);local.pathname="/"+db;
const origin=new URL("http://127.0.0.1");
const port=Number(process.env.ATLAS_DEMO_PORT??4174);
if(!Number.isInteger(port)||port<1024||port>65535)throw new RangeError("Porta de demonstração inválida.");
origin.port=String(port);
let pool:Pool|undefined,created=false;
try{
  await admin.connect();
  await admin.query("CREATE DATABASE "+db);
  created=true;
  await promisify(execFile)(process.execPath,[fileURLToPath(new URL("../packages/db/migrate.ts",import.meta.url))],
    {env:{...process.env,DATABASE_URL:local.href}});
  pool=new Pool({connectionString:local.href});
  const [learner,author,reviewer,peer,source,matrix,skill]=Array.from({length:7},()=>randomUUID());
  const password="atlas-"+randomBytes(9).toString("hex");
  await pool.query(`INSERT INTO atlas_user(id,email,password_hash,verified_at,role)
    SELECT id,email,$1,now(),role FROM unnest($2::uuid[],$3::text[],$4::text[]) u(id,email,role)`,
    [await hashPassword(password),[learner,author,reviewer,peer],["aluno@atlas.test","editor@atlas.test","revisor@atlas.test","colega@atlas.test"],
      ["student","editor","reviewer","student"]]);
  await pool.query(`INSERT INTO curriculum_source(id,url,title,publisher,consulted_on,edition_label,rights_note)
    VALUES($1,'https://example.test/atlas-demo','Conteúdo de demonstração','Atlas',current_date,'Demo','Material sintético para demonstração local')`,[source]);
  await pool.query(`INSERT INTO curriculum_matrix(id,objective,edition,phase,version,source_id,published_at)
    VALUES($1,'Matemática · Demonstração','Local','Fundamentos',1,$2,now())`,[matrix,source]);
  await pool.query("INSERT INTO curriculum_skill(id,code,subject,title) VALUES($1,'DEMO-MT-01','Matemática','Razão e proporção')",[skill]);
  await pool.query("INSERT INTO curriculum_matrix_skill(matrix_id,skill_id,source_locator) VALUES($1,$2,'Demonstração')",[matrix,skill]);
  const targetDate=new Date(Date.now()+30*86400_000).toISOString().slice(0,10);
  const goal=await createGoal(pool,learner,{matrixId:matrix,targetDate,skillIds:[skill]});
  const editor={id:author,role:"editor"},judge={id:reviewer,role:"reviewer"};
  const ref={kind:"reference",body:"Material autoral de demonstração",url:"https://example.test/atlas-demo",rights:"Original Atlas para teste local"};
  const lesson=await saveEditorial(pool,editor,{skill,kind:"lesson",title:"Comparar misturas pela razão",blocks:[
    {kind:"theory",body:"Use uma unidade comum para comparar misturas. A razão entre duas quantidades indica quanto da primeira corresponde a uma unidade da segunda."},
    {kind:"example",body:"Uma jarra recebe 2 copos de suco e 3 de água. Outra recebe 3 copos de suco e 5 de água. Compare 2/3 com 3/5. Como 10/15 é maior que 9/15, a primeira jarra tem mais suco por copo de água."},ref,
  ]});
  await editorialAction(pool,editor,lesson.id,lesson.revision,"submit");
  await editorialAction(pool,judge,lesson.id,lesson.revision,"publish");
  const questions=[
    ["Qual mistura tem mais suco por copo de água: 2 por 3 ou 3 por 5?",["2 por 3","3 por 5","São iguais","Depende do tamanho do copo"],0,"Compare as frações com denominador 15: 10/15 e 9/15."],
    ["Um corredor percorre 9 km em 45 min. Qual é a distância a cada 15 min, a ritmo constante?",["1 km","2 km","3 km","5 km"],2,"Quinze minutos correspondem à terça parte de 45 minutos."],
    ["Em uma planta, 2 cm representam 3 m. Quanto representam 8 cm?",["6 m","9 m","12 m","24 m"],2,"O comprimento no papel quadruplicou, então a distância real também quadruplica."],
    ["Uma receita para 4 pessoas usa 3 tomates. Quantos tomates serão usados para 12 pessoas?",["6","9","10","12"],1,"Multiplique todos os ingredientes por três, pois o número de pessoas triplicou."],
    ["Doze páginas levam 8 minutos. Mantida a velocidade, quanto levam 30 páginas?",["16 min","20 min","24 min","28 min"],1,"Cada página leva dois terços de um minuto, e 30 vezes dois terços são 20."],
    ["Dois grupos de ciclistas fazem o mesmo percurso. O primeiro usa 30 min e o segundo 40 min. Qual a razão das velocidades do primeiro para o segundo?",["3/4","4/3","1","7/4"],1,"Para uma mesma distância, a razão das velocidades é o inverso da razão dos tempos."],
    ["Três cadernos custam R$ 21. Quanto custam cinco com o mesmo preço unitário?",["R$ 28","R$ 30","R$ 35","R$ 42"],2,"O preço unitário é 21 dividido por 3, isto é, sete reais."],
    ["Uma torneira enche 4 litros em 25 segundos. Quanto enche em 100 segundos?",["8 L","12 L","16 L","20 L"],2,"O tempo é quatro vezes maior e o volume também quadruplica."],
    ["Uma sala usa 5 mesas para 20 alunos. Mantendo a ocupação, quantas mesas acomodam 32 alunos?",["6","7","8","9"],2,"Há quatro alunos por mesa. Trinta e dois divididos por quatro são oito."],
    ["Um trem percorre 18 km em 12 minutos. A velocidade se mantém por 30 minutos. Que distância ele percorre?",["36 km","40 km","45 km","60 km"],2,"O trem percorre 1,5 quilômetro por minuto; em meia hora percorre 45."],
    ["Uma imagem de 12 por 18 cm será redimensionada com 8 cm de largura. Qual será a altura?",["10 cm","11 cm","12 cm","14 cm"],2,"A largura foi multiplicada por dois terços. Multiplique também os 18 centímetros pelo mesmo fator."],
    ["Em um mapa de escala 1:2000, dois pontos distam 6 cm. Qual a distância real em metros?",["12 m","60 m","120 m","1200 m"],2,"Seis centímetros vezes 2000 são 12000 centímetros, equivalentes a 120 metros."],
    ["Uma amostra A contém 7 g de sal em 200 g de mistura; B contém 12 g em 300 g. Qual tem maior fração de sal?",["A","B","As duas têm a mesma fração","Não é possível comparar"],1,"As frações são 3,5% em A e 4% em B. A maior concentração é a de B."],
    ["Em um trajeto fixo, a velocidade aumenta de 40 km/h para 50 km/h. Por qual fator o tempo de viagem é multiplicado?",["4/5","5/4","2/5","1"],0,"Para distância fixa, o tempo é inversamente proporcional à velocidade: 40 dividido por 50."],
  ] as const;
  for(const [index,[prompt,options,correct,solution]] of questions.entries()){
    const item=await draftDiagnosticItem(pool,editor,{skill,family:"demo-razao-"+index,prompt,options:[...options],correct,
      difficulty:index%3+1,seconds:45,source:ref.url,rights:ref.rights,solution,purpose:index<3?"diagnostic":index<11?"practice":"simulation",dimension:index%2?"transfer":"application"});
    await publishDiagnosticItem(pool,judge,item.id);
  }
  const exam=await draftBlueprint(pool,editor,{matrix,title:"Simulado de demonstração — proporções",kind:"personalized_objective",
    duration:300,source:ref.url,rights:ref.rights,scope:"Três questões de proporção para testar o fluxo de simulado local.",
    quotas:[1,2,3].map(difficulty=>({skill_id:skill,difficulty,quantity:1}))});
  await blueprintAction(pool,judge,exam.id,"publish");
  const {rows:[card]}=await pool.query(`INSERT INTO flashcard(skill_id,source_id,prompt,answer,published_at)
   VALUES($1,$2,'Como comparar duas razões?','Escreva com um denominador comum.',now()) RETURNING id`,[skill,source]);
  const start=new Date(Date.now()+3600_000),end=new Date(start.getTime()+25*60_000);
  await createStudySession(pool,learner,{goalId:goal.id,title:"Revisar razão e proporção",start,end,flashcardIds:[card.id]});
  const day=new Date().toLocaleDateString("sv-SE",{timeZone:"America/Sao_Paulo"});
  await pool.query(`INSERT INTO calendar_postit(user_id,day,body,color) VALUES
    ($1,$2,'Resolver duas comparações no caderno.','sand'),($1,$2,'Anotar o raciocínio antes da resposta.','mint')`,[learner,day]);
  await saveStudentIdentity(pool,learner,{nickname:"EstudanteAtlas",avatar:{preset:11},leaderboardOptIn:false,showPhoto:false,removePhoto:false,photo:""});
  await saveStudentIdentity(pool,peer,{nickname:"ColegaAtlas",avatar:{preset:4},leaderboardOptIn:true,showPhoto:false,removePhoto:false,photo:""});
  await pool.query("INSERT INTO material_study(user_id,entry_id,active_seconds,completed_at) VALUES($1,$2,24,now())",[peer,lesson.id]);
  await pool.query("INSERT INTO material_comment(user_id,entry_id,body) VALUES($1,$2,'Usei a mesma quantidade de água como referência.')",[peer,lesson.id]);
  const server=createAuthServer(pool,randomBytes(32),origin);
  await new Promise<void>((resolve,reject)=>{server.once("error",reject);server.listen(port,"127.0.0.1",resolve);});
  console.log(`Atlas de demonstração: ${origin.href}\nE-mail: aluno@atlas.test\nSenha desta execução: ${password}\nEncerre com Ctrl+C para descartar o banco.`);
  await new Promise<void>(resolve=>{
    const stop=()=>{server.close(()=>resolve());server.closeAllConnections();};
    process.once("SIGINT",stop);process.once("SIGTERM",stop);
  });
}finally{
  await pool?.end();
  if(created)await admin.query("DROP DATABASE "+db);
  await admin.end();
}
