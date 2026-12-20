import assert from "node:assert/strict";
import {randomUUID,randomBytes} from "node:crypto";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {createServer} from "node:http";
import {mkdir,readFile,mkdtemp,rm} from "node:fs/promises";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {createBackup,restoreBackup} from "../../packages/db/backup.ts";
import {test} from "node:test";
import {Client,Pool} from "pg";
import {chromium,devices,type Page} from "playwright-core";
import {SMTPServer} from "smtp-server";
import axe from "axe-core";
import {createAuthServer} from "../../apps/api/http.ts";
import {createAiProvider} from "../../apps/api/ai/provider.ts";
import {hashPassword} from "../../apps/api/identity-secrets.ts";
import {draftDiagnosticItem,publishDiagnosticItem} from "../../apps/api/diagnostics.ts";
import {saveEditorial,editorialAction} from "../../apps/api/editorial.ts";
import {draftBlueprint,blueprintAction} from "../../apps/api/exams.ts";
import {draftCard,cardAction} from "../../apps/api/flashcard-editorial.ts";
import {registerEssayTheme} from "../../apps/api/essays.ts";
import {createSmtp} from "../../apps/worker/smtp.ts";
import {sendVerificationMail} from "../../apps/worker/verification-mail.ts";

const adminUrl=process.env.ATLAS_TEST_DATABASE_URL;
if(!adminUrl)throw Error("ATLAS_TEST_DATABASE_URL required");
test("one real browser learner journey from verified signup to assistant and reconciled ledger",async()=>{
 const db="atlas_journey_"+randomUUID().replaceAll("-",""),admin=new Client({connectionString:adminUrl}),connection=new URL(adminUrl);
 connection.pathname="/"+db;
 const url=new URL("http://127.0.0.1"),key=randomBytes(32),password="journey test only password";
 const skill=randomUUID(),source=randomUUID(),matrix=randomUUID(),editor=randomUUID(),reviewer=randomUUID();
 const author={id:editor,role:"editor"},review={id:reviewer,role:"reviewer"},now=new Date("2030-01-02T12:00:00Z");
 const captured:string[]=[],steps:string[]=[];
 const smtpServer=new SMTPServer({disabledCommands:["AUTH","STARTTLS"],onData(stream,_session,cb){let message="";stream.setEncoding("utf8");stream.on("data",c=>message+=c);stream.once("end",()=>{captured.push(message);cb();});stream.once("error",cb);}});
 let pool:Pool|undefined,server:ReturnType<typeof createAuthServer>|undefined,toolResult:any,smtpStarted=false;
 const photo=await readFile(new URL("../fixtures/photos/notebook-legible.jpg",import.meta.url));
 const upstream=createServer(async(req,res)=>{
  const chunks:Buffer[]=[];for await(const c of req)chunks.push(c);
  const {model,input}=JSON.parse(Buffer.concat(chunks).toString());
  let output;
  if(model==="vision-journey") {
   const image=input[0].content.find((x:any)=>x.type==="input_image");assert.deepEqual(Buffer.from(image.image_url.split(",")[1],"base64"),photo);
   output=[{type:"message",content:[{type:"output_text",text:JSON.stringify({text:"∂f/∂y(0,0)=0",uncertainPages:[],regions:[]})}]}];
  }else if(JSON.stringify(input).includes("cinco competências ENEM")){
   output=[{type:"message",content:[{type:"output_text",text:JSON.stringify({marks:Array.from({length:5},(_,i)=>({criterion:i+1,score:16,rationale:"Avaliação formativa de teste.",start:0,end:5}))})}]}];
  }else if(JSON.stringify(input).includes("Expressão legível")){
   output=[{type:"message",content:[{type:"output_text",text:JSON.stringify({marks:[{criterion:1,score:100,rationale:"Expressão legível confirmada.",start:0,end:1}]})}]}];
  }else {
   const result=input.find((x:any)=>x.type==="function_call_output");
   if(!result)output=[{type:"function_call",call_id:"journey",name:"get_skill_evidence",arguments:JSON.stringify({skillId:skill})}];
   else {toolResult=JSON.parse(result.output);output=[{type:"message",content:[{type:"output_text",text:"Consulte as evidências registradas na sua trilha."}]}];}
  }
  res.setHeader("content-type","application/json");res.end(JSON.stringify({status:"completed",output}));
 });
 await admin.connect();
 try{
  await admin.query("CREATE DATABASE "+db);
  await promisify(execFile)(process.execPath,[new URL("../../packages/db/migrate.ts",import.meta.url).pathname],{env:{...process.env,DATABASE_URL:connection.href}});
  pool=new Pool({connectionString:connection.href});
  await pool.query("INSERT INTO atlas_user(id,email,password_hash,verified_at,role) SELECT id,id::text||'@example.test',$1,now(),role FROM unnest($2::uuid[],$3::text[]) t(id,role)",[await hashPassword(password),[editor,reviewer],["editor","reviewer"]]);
  await pool.query("INSERT INTO curriculum_source(id,url,title,publisher,consulted_on,edition_label,rights_note) VALUES($1,'https://example.test','Journey fixture','Fixture',current_date,'test','Test only')",[source]);
  await pool.query("INSERT INTO curriculum_matrix(id,objective,edition,phase,version,source_id,published_at) VALUES($1,'Jornada teste','2030','Teste',1,$2,now())",[matrix,source]);
  await pool.query("INSERT INTO curriculum_skill(id,code,subject,title) VALUES($1,'JOURNEY','Matemática','Notação e raciocínio')",[skill]);
  await pool.query("INSERT INTO curriculum_matrix_skill(matrix_id,skill_id,source_locator) VALUES($1,$2,'fixture')",[matrix,skill]);
  for(const purpose of ["diagnostic","practice","module_check","proficiency","simulation"])for(let i=0;i<(purpose==="diagnostic"||purpose==="simulation"?1:8);i++){
   const item=await draftDiagnosticItem(pool,author,{skill,purpose,family:purpose.replace("_","-")+"-journey-"+i,dimension:i<6?"application":"transfer",difficulty:purpose==="diagnostic"?2:purpose==="simulation"?1:i<6?i%3+1:3,prompt:"Questão de teste "+purpose+" "+i,options:["Resposta A","Resposta B","Resposta C","Resposta D"],correct:0,seconds:60,solution:"Fixture isolada; alternativa A é a esperada.",source:"https://example.test",rights:"Fixture não produtiva"});
   await publishDiagnosticItem(pool,review,item.id);
  }
  async function publish(input:Parameters<typeof saveEditorial>[2]){
   const entry=await saveEditorial(pool!,author,input);
   await editorialAction(pool!,author,entry.id,entry.revision,"submit");
   await editorialAction(pool!,review,entry.id,entry.revision,"publish");return entry;
  }
  const ref={kind:"reference",body:"Fonte de teste",url:"https://example.test/reference",rights:"Fixture não produtiva"};
  const lesson=await publish({kind:"lesson",skill,title:"Lição jornada",blocks:[{kind:"theory",body:"Interpretação de notação matemática."},{kind:"formula",body:"f(x)=x"},{kind:"example",body:"A derivada de x é 1."},{kind:"figure",body:"Figura de referência",url:"https://example.test/figure",rights:"Fixture"},ref]});
  const question=await publish({kind:"open_question",skill,family:"journey-photo",title:"Questão manuscrita",blocks:[{kind:"prompt",body:"Transcreva a expressão visível."},{kind:"rubric",body:"Expressão legível",points:100},ref]});
  const essay=await publish({kind:"open_question",skill,family:"journey-essay",title:"Tema jornada",blocks:[{kind:"prompt",body:"Discuta a contribuição da educação científica."},...["Registro formal","Tema","Argumentação","Coesão","Intervenção"].map(body=>({kind:"rubric",body,points:20})),{kind:"reference",body:"Cartilha INEP",url:"https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem",rights:"Referência bibliográfica"}]});
  await registerEssayTheme(pool,reviewer,essay.id,essay.revision);
  const blueprint=await draftBlueprint(pool,author,{matrix,title:"Simulado jornada",kind:"personalized_objective",duration:300,source:"https://example.test",rights:"Fixture não produtiva",scope:"Simulado parcial exclusivamente para teste integrado.",quotas:[{skill_id:skill,difficulty:1,quantity:1}]});
  await blueprintAction(pool,review,blueprint.id,"publish");
  const card=await draftCard(pool,author,{skill,prompt:"Qual a derivada de x?",answer:"A derivada é 1.",source:"https://example.test/card",title:"Fixture card",publisher:"Fixture",edition:"teste",rights:"Fixture não produtiva"});
  await cardAction(pool,review,card.id,"publish");
  await new Promise<void>(r=>upstream.listen(0,"127.0.0.1",r));const up=upstream.address();assert.ok(up&&typeof up!=="string");
  const provider=createAiProvider({NODE_ENV:"test",AI_ENABLED:"true",AI_PROVIDER:"openai-compatible",AI_BASE_URL:`http://127.0.0.1:${up.port}/v1`,AI_API_KEY:"test",AI_CHAT_MODEL:"chat-journey",AI_VISION_MODEL:"vision-journey",AI_EMBEDDING_MODEL:"embed-journey"});
  server=createAuthServer(pool,key,url,provider,()=>now);
  await new Promise<void>(r=>server!.listen(0,"127.0.0.1",r));const addr=server.address();assert.ok(addr&&typeof addr!=="string");url.port=String(addr.port);
  await new Promise<void>(r=>smtpServer.listen(0,"127.0.0.1",r));smtpStarted=true;
  const smtpAddr=smtpServer.server.address();assert.ok(smtpAddr&&typeof smtpAddr!=="string");
  const smtp=createSmtp({NODE_ENV:"test",MAIL_MODE:"mailpit",SMTP_HOST:"127.0.0.1",SMTP_PORT:String(smtpAddr.port),SMTP_SECURE:"false",SMTP_REQUIRE_TLS:"false",MAIL_FROM_NAME:"Atlas",MAIL_FROM_ADDRESS:"atlas@example.test"});
  const browser=await chromium.launch({executablePath:process.env.ATLAS_BROWSER_EXECUTABLE});
  try{
   const desktop=await browser.newContext({viewport:{width:1440,height:900},timezoneId:"UTC"}),mobile=await browser.newContext({...devices["Pixel 7"],timezoneId:"UTC"});
   const d=await desktop.newPage(),m=await mobile.newPage(),errors:string[]=[],failed:string[]=[];
   for(const p of [d,m]){p.setDefaultTimeout(10000);p.on("pageerror",e=>errors.push(e.message));p.on("response",r=>{if(r.status()>=400&&r.url().startsWith(url.origin)&&r.status()!==401)failed.push(r.status()+" "+new URL(r.url()).pathname);});await p.clock.setFixedTime(now);}
   const api=(ctx:typeof desktop,path:string,form:Record<string,string>)=>ctx.request.post(new URL(path,url).href,{headers:{origin:url.origin},form});
   const snap=async(p:Page,label:string)=>{
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await p.evaluate(axe.source);
    const violations=await p.evaluate(async()=>{const result=await (window as any).axe.run({runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]}});return result.violations.map((v:any)=>v.id);});
    assert.deepEqual(violations,[],label);
    steps.push(label);
    if(process.env.ATLAS_BROWSER_EVIDENCE){await mkdir(process.env.ATLAS_BROWSER_EVIDENCE,{recursive:true});await p.screenshot({path:join(process.env.ATLAS_BROWSER_EVIDENCE,"journey-"+label+".png"),fullPage:true});}
   };
   const email="journey-"+randomUUID()+"@example.test";
   assert.equal((await api(desktop,"/api/v1/register",{email,password})).status(),202);
   assert.equal(await sendVerificationMail(pool,smtp,key,url),"accepted");
   const wire=captured[0].replace(/=\r?\n/g,"").replaceAll("=3D","=");
   const link=/\/verify\?token=[A-Za-z0-9_-]{43}/.exec(wire)?.[0];assert.ok(link);
   await d.goto(new URL(link,url).href);await d.getByRole("button",{name:"Confirmar e-mail"}).click();await d.waitForURL(new URL("/verified",url).href);
   await snap(d,"01-verification");
   for(const c of [desktop,mobile])assert.equal((await api(c,"/api/v1/login",{email,password})).status(),204);
   const user=(await pool.query("SELECT id FROM atlas_user WHERE email=$1 AND verified_at IS NOT NULL",[email])).rows[0].id;
   await d.goto(new URL("/diagnostico",url).href);await d.getByLabel("Matriz").selectOption(matrix);
   await d.getByLabel(/Notação e raciocínio/).check();await d.getByLabel("Data-alvo").fill("2031-01-01");
   await d.getByRole("button",{name:"Criar objetivo"}).click();
   await d.waitForFunction(()=>Boolean(document.querySelector<HTMLSelectElement>("#goal")?.value));
   const emptyGoal=await d.locator("#goal").inputValue();
   await m.goto(new URL("/perfil",url).href);await m.getByText("Não avaliado por evidência objetiva",{exact:true}).waitFor();await snap(m,"02-empty-profile");
   const emptyProfile=await (await mobile.request.get(new URL("/api/v1/evidence?goal="+emptyGoal,url).href)).json();
   assert.equal(emptyProfile.skills[0].objective,0);assert.equal(emptyProfile.skills[0].formative,0);assert.equal(emptyProfile.skills[0].memory,0);
   await d.getByRole("button",{name:"Iniciar diagnóstico"}).click();
   await d.getByRole("radio",{name:"Resposta A",exact:true}).check();await d.getByRole("button",{name:"Confirmar resposta"}).click();
   const goal=await d.locator("#goal").inputValue();assert.ok(goal);
   await d.getByText(/Notação e raciocínio: .*1 observação/).waitFor();await snap(d,"02-diagnostic");
   const planResp=await api(desktop,"/api/v1/planner",{operation:"preview",goal,start:"2030-01-02T16:00:00.000Z",end:"2030-01-02T16:30:00.000Z",weeklyMinutes:"60",timezone:"UTC"});assert.equal(planResp.status(),200);
   const plan=await planResp.json();assert.equal(plan.slots[0].candidate.id,lesson.id);
   assert.equal((await api(desktop,"/api/v1/planner",{operation:"apply",id:plan.id})).status(),200);
   await m.goto(url.href);await m.getByRole("button",{name:/Lição jornada/}).click();await m.getByRole("link",{name:"Abrir lição"}).waitFor();await snap(m,"03-planned");
   await m.getByRole("link",{name:"Abrir lição"}).click();await m.getByText("Interpretação de notação matemática.").waitFor();await snap(m,"04-lesson");
   await m.goto(url.href);await m.getByRole("button",{name:/Lição jornada/}).click();await m.getByRole("button",{name:"Registrar leitura realizada"}).click();await m.getByText(/Concluída/).first().waitFor();
   await m.goto(new URL("/questao?id="+question.id,url).href);await m.getByLabel("Foto ou PDF").setInputFiles({name:"notebook.jpg",mimeType:"image/jpeg",buffer:photo});
   await m.getByRole("button",{name:"Registrar resposta"}).click();await m.getByRole("button",{name:"Transcrever anexo"}).click();
   await m.waitForFunction(()=>document.querySelector<HTMLTextAreaElement>("#attempt-details textarea")?.value==="∂f/∂y(0,0)=0");
   await m.getByRole("button",{name:"Confirmar transcrição"}).click();await m.getByRole("button",{name:"Solicitar feedback por critério"}).click();await m.getByText("Avaliação formativa: 100/100").waitFor();await snap(m,"05-photo");
   await d.goto(new URL("/redacao",url).href);await d.getByRole("button",{name:"Tema jornada",exact:true}).click();
   await d.getByLabel("Texto da redação").fill("A educação científica permite avaliar hipóteses e participar da sociedade.");
   await d.getByRole("button",{name:"Registrar versão"}).click();await d.getByRole("button",{name:"Solicitar feedback da redação"}).click();await d.getByText("Estimativa formativa: 800/1000").waitFor();await snap(d,"06-essay");
   await m.goto(new URL("/simulados",url).href);await m.getByRole("button",{name:"Iniciar simulado"}).click();await m.getByRole("radio",{name:"A. Resposta A",exact:true}).check();await m.getByText("1 de 1 respondidas",{exact:true}).waitFor();await m.getByRole("button",{name:"Entregar prova",exact:true}).click();await m.getByRole("button",{name:"Confirmar entrega definitiva"}).click();await m.getByText("1 acertos de 1 · 0 erros · 0 em branco").waitFor();await snap(m,"07-exam");
   await d.goto(new URL("/trilha",url).href);
   for(const label of ["Iniciar prática","Iniciar avaliação","Iniciar prova final"]){
    await d.getByRole("button",{name:label,exact:true}).click();
    for(let i=0;i<8;i++){await d.getByText(i+" de 8 respondidas",{exact:true}).waitFor();await d.getByRole("radio",{name:"Resposta A",exact:true}).check();await d.getByRole("button",{name:"Confirmar resposta"}).click();}
    await d.locator("#assessment").waitFor({state:"hidden"});
   }
   await d.getByText(/Proficiência interna aprovada/).waitFor();await snap(d,"08-proficiency");
   const reviewPlan=(await (await api(mobile,"/api/v1/planner",{operation:"preview",goal,start:"2030-01-02T17:00:00.000Z",end:"2030-01-02T17:15:00.000Z",weeklyMinutes:"60",timezone:"UTC"})).json());assert.ok(reviewPlan.slots.some((s:any)=>s.candidate.id===card.id));
   assert.equal((await api(mobile,"/api/v1/planner",{operation:"apply",id:reviewPlan.id})).status(),200);
   const session=(await pool.query("SELECT session_id FROM study_calendar_activity WHERE user_id=$1 AND flashcard_id=$2",[user,card.id])).rows[0].session_id;
   await m.goto(url.href);await m.getByRole("button",{name:/Qual a derivada de x/}).click();await snap(m,"09-review");
   assert.equal((await api(mobile,"/api/v1/flashcard-review",{flashcardId:card.id,sessionId:session,requestId:randomUUID(),rating:"good"})).status(),200);
   await d.goto(new URL("/assistente",url).href);await d.getByLabel("Mensagem").fill("Qual minha evidência na habilidade?");
   await d.getByRole("button",{name:"Enviar",exact:true}).click();await d.getByText("Consulte as evidências registradas na sua trilha.").waitFor();assert.equal(toolResult.ledger.objective_events,26);assert.equal(toolResult.ledger.formative_events,2);assert.equal(toolResult.ledger.memory_events,1);await snap(d,"10-assistant");
   const profile=await (await desktop.request.get(new URL("/api/v1/evidence?goal="+goal,url).href)).json();
   const {rows:ledger}=await pool.query("SELECT source_kind,count(*)::int n FROM current_learning_evidence WHERE user_id=$1 GROUP BY source_kind ORDER BY source_kind",[user]);
   assert.equal(profile.skills[0].objective,26);assert.equal(profile.skills[0].memory,1);assert.equal(profile.skills[0].formative,2);
   assert.equal(ledger.reduce((sum,r)=>sum+r.n,0),29);
   await m.goto(new URL("/perfil",url).href);await m.getByText(/26\/26 acertos independentes/).waitFor();await snap(m,"11-profile");
   const exported=await desktop.request.get(new URL("/api/v1/privacy/export",url).href);assert.equal(exported.status(),200);
   const raw=await exported.text();const sections=raw.trim().split("\n").map(line=>JSON.parse(line));assert.equal(sections.at(-1).complete,true);
   assert.equal(sections.filter(x=>x.section==="learning_evidence").length,29);
   assert.equal(sections.filter(x=>x.section==="artifacts").length,1);
   assert.deepEqual(Buffer.from(sections.find(x=>x.section==="artifacts").row.base64,"base64"),photo);
   assert.ok(!raw.includes("password_hash")&&!raw.includes(editor+"@example.test"));
   if(process.env.ATLAS_JOURNEY_RESTORE==="1"){
    const target=db+"_restore",targetUrl=new URL(connection);targetUrl.pathname="/"+target;
    const temp=await mkdtemp(join(tmpdir(),"atlas-journey-backup-")),archive=join(temp,"journey.enc"),backupKey=randomBytes(32);
    let restored:Client|undefined;
    try{
     await admin.query("CREATE DATABASE "+target);
     const metadata=await createBackup(connection.href,archive,backupKey);
     assert.equal((await restoreBackup(archive,backupKey,targetUrl.href)).restored,true);
     restored=new Client({connectionString:targetUrl.href});await restored.connect();
     const queries=[
      "SELECT * FROM current_learning_evidence WHERE user_id=$1 ORDER BY id",
      "SELECT id,sha256,encode(payload,'hex') AS payload FROM private_answer_artifact WHERE owner_id=$1 ORDER BY id",
      "SELECT id,status,form_sha256 FROM exam_attempt WHERE user_id=$1 ORDER BY id",
      "SELECT id,goal_id,entry_id,attempt_id FROM reasoning_assignment WHERE user_id=$1 ORDER BY id",
      "SELECT session_id,entry_id,completed_at FROM study_lesson_activity WHERE user_id=$1 ORDER BY session_id",
      "SELECT id,goal_id,completed_at,status FROM learning_assessment WHERE goal_id IN(SELECT id FROM student_goal WHERE user_id=$1) ORDER BY id",
     ];
     for(const query of queries)assert.deepEqual((await restored.query(query,[user])).rows,(await pool.query(query,[user])).rows);
     assert.deepEqual((await restored.query("SELECT name,sha256 FROM atlas_schema_migration ORDER BY name")).rows,(await pool.query("SELECT name,sha256 FROM atlas_schema_migration ORDER BY name")).rows);
     console.log(JSON.stringify({event:"journey_restore",sha256:metadata.sha256,bytes:metadata.bytes,reconciled:true,checks:queries.length+1}));
    }finally{await restored?.end();await admin.query("DROP DATABASE IF EXISTS "+target);await rm(temp,{recursive:true,force:true});}
   }else console.log("Journey encrypted archive restore NOT RUN locally (enable ATLAS_JOURNEY_RESTORE=1 with pg_dump and pg_restore).");
   assert.equal((await api(desktop,"/api/v1/privacy/delete",{password,confirmation:"EXCLUIR"})).status(),204);
   for(const query of ["SELECT 1 FROM atlas_user WHERE id=$1","SELECT 1 FROM learning_evidence_event WHERE user_id=$1","SELECT 1 FROM private_answer_artifact WHERE owner_id=$1","SELECT 1 FROM assistant_conversation WHERE owner_id=$1","SELECT 1 FROM exam_attempt WHERE user_id=$1"])assert.equal((await pool.query(query,[user])).rowCount,0);
   assert.equal((await mobile.request.get(new URL("/api/v1/session",url).href)).status(),401);
   console.log(JSON.stringify({event:"journey_privacy",exportRows:sections.length,artifactReconciled:true,deleted:true,sessionRevoked:true}));
   assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
   console.log(JSON.stringify({event:"single_learner_journey",steps,ledger,errors:errors.length,unexpectedHttp:failed.length,axe:"zero detected WCAG A/AA"}));
  }finally{await browser.close();}
 }finally{if(server)await new Promise<void>(r=>server!.close(()=>r()));if(smtpStarted)await new Promise<void>(r=>smtpServer.close(()=>r()));await new Promise<void>(r=>upstream.close(()=>r()));await pool?.end();await admin.query("DROP DATABASE IF EXISTS "+db);await admin.end();}
});
