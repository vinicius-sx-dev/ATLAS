import assert from "node:assert/strict";
import {randomBytes,randomUUID} from "node:crypto";
import {test} from "node:test";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {mkdir} from "node:fs/promises";
import {join} from "node:path";
import {Client,Pool} from "pg";
import {chromium,devices} from "playwright-core";
import {createAuthServer} from "../../apps/api/http.ts";
import {hashPassword} from "../../apps/api/identity-secrets.ts";
import {draftDiagnosticItem,publishDiagnosticItem} from "../../apps/api/diagnostics.ts";
import {expireExams} from "../../apps/api/exams.ts";

const adminUrl=process.env.ATLAS_TEST_DATABASE_URL;
if(!adminUrl)throw new Error("ATLAS_TEST_DATABASE_URL required");
test("versioned blueprint, scope, real exam autosave/reload, worker expiry, immutable form and evidence",async()=>{
 const db="atlas_exam_"+randomUUID().replaceAll("-",""),admin=new Client({connectionString:adminUrl});
 const connection=new URL(adminUrl);connection.pathname="/"+db;
 const url=new URL("http://127.0.0.1");
 const [editor,reviewer,user,other]=Array.from({length:4},()=>randomUUID()),skills=Array.from({length:3},()=>randomUUID()),source=randomUUID(),matrix=randomUUID();
 const password="exam fixture password";let now=Date.parse("2030-01-01T12:00:00Z");
 let pool:Pool|undefined,server:ReturnType<typeof createAuthServer>|undefined;
 await admin.connect();
 try{
  await admin.query("CREATE DATABASE "+db);
  await promisify(execFile)(process.execPath,[new URL("../../packages/db/migrate.ts",import.meta.url).pathname],{env:{...process.env,DATABASE_URL:connection.href}});
  pool=new Pool({connectionString:connection.href});
  await pool.query("INSERT INTO atlas_user(id,email,password_hash,verified_at,role) SELECT id,id::text||'@example.test',$1,now(),role FROM unnest($2::uuid[],$3::text[]) AS t(id,role)",[await hashPassword(password),[editor,reviewer,user,other],["editor","reviewer","student","student"]]);
  await pool.query("INSERT INTO curriculum_source(id,url,title,publisher,consulted_on,edition_label,rights_note) VALUES($1,'https://example.test','Fixture','Fixture',current_date,'fixture','Fixture')",[source]);
  await pool.query("INSERT INTO curriculum_matrix(id,objective,edition,phase,version,source_id,published_at) VALUES($1,'Exame fixture','2030','Teste',1,$2,now())",[matrix,source]);
  await pool.query("INSERT INTO curriculum_skill(id,code,subject,title) SELECT id,id::text,'Matemática',title FROM unnest($1::uuid[],$2::text[]) t(id,title)",[skills,["Aritmética","Álgebra","Externa"]]);
  await pool.query("INSERT INTO curriculum_matrix_skill(matrix_id,skill_id,source_locator) SELECT $1,id,'fixture' FROM unnest($2::uuid[]) id",[matrix,skills.slice(0,2)]);
  const goal=(await pool.query("INSERT INTO student_goal(user_id,matrix_id,target_date) VALUES($1,$2,'2031-01-01') RETURNING id",[user,matrix])).rows[0].id;
  const partial=(await pool.query("INSERT INTO student_goal(user_id,matrix_id,target_date) VALUES($1,$2,'2031-01-01') RETURNING id",[other,matrix])).rows[0].id;
  await pool.query("INSERT INTO student_goal_skill(goal_id,matrix_id,skill_id) SELECT $1,$2,id FROM unnest($3::uuid[]) id",[goal,matrix,skills.slice(0,2)]);
  await pool.query("INSERT INTO student_goal_skill(goal_id,matrix_id,skill_id) VALUES($1,$2,$3)",[partial,matrix,skills[0]]);
  for(const skill of skills.slice(0,2))for(let i=0;i<2;i++){
   const item=await draftDiagnosticItem(pool,{id:editor,role:"editor"},{skill,purpose:"simulation",family:skill+"-sim-"+i,prompt:"Questão fixture "+i+" "+skill,options:["Resposta A","Resposta B","Resposta C","Resposta D"],correct:0,difficulty:1,seconds:60,solution:"Fixture de teste: alternativa A é a esperada.",source:"https://example.test",rights:"Fixture exclusiva do teste"});
   await publishDiagnosticItem(pool,{id:reviewer,role:"reviewer"},item.id);
  }
  server=createAuthServer(pool,randomBytes(32),url,null,()=>new Date(now));
  await new Promise<void>((resolve,reject)=>{server!.once("error",reject);server!.listen(0,"127.0.0.1",resolve);});
  const address=server.address();assert.ok(address&&typeof address!=="string");url.port=String(address.port);
  const browser=await chromium.launch({executablePath:process.env.ATLAS_BROWSER_EXECUTABLE});
  try{
   const [ec,rc,uc,oc,mc]=await Promise.all([editor,reviewer,user,other,user].map(async(id,i)=>{
    const ctx=await browser.newContext(i===4?devices["Pixel 7"]:{viewport:{width:1440,height:900}});
    assert.equal((await ctx.request.post(new URL("/api/v1/login",url).href,{headers:{origin:url.origin},form:{email:id+"@example.test",password}})).status(),204);return ctx;
   }));
   const api=(ctx:typeof ec,path:string,form:Record<string,string>)=>ctx.request.post(new URL(path,url).href,{headers:{origin:url.origin},form});
   const edit=await ec.newPage();edit.setDefaultTimeout(8000);await edit.goto(new URL("/editorial/simulados",url).href);
   await edit.getByLabel("Matriz publicada").selectOption(matrix);
   await edit.getByLabel("Título",{exact:true}).fill("Simulado fixture");
   await edit.getByLabel("Duração em minutos").fill("5");
   await edit.getByLabel("Fonte URL").fill("https://example.test");
   await edit.getByLabel("Direitos e autoria").fill("Fixture exclusiva do teste");
   await edit.getByLabel("Escopo, limitações e edição").fill("Simulado objetivo autoral parcial exclusivamente de teste.");
   await edit.locator("select[name=skill]").first().selectOption(skills[0]);
   await edit.getByRole("button",{name:"Adicionar quota"}).click();
   assert.equal(await edit.locator("select[name=skill]").count(),2);
   await edit.locator("select[name=skill]").nth(1).selectOption(skills[1]);
   await edit.getByRole("button",{name:"Salvar nova versão"}).click();
   await edit.getByText("Nova versão registrada em rascunho.").waitFor().catch(async e=>{console.error(await edit.locator("#status").innerText());throw e;});
   const blueprint=(await pool.query("SELECT id FROM exam_blueprint WHERE title='Simulado fixture'")).rows[0].id;
   assert.equal((await api(ec,"/api/v1/editorial/exams",{operation:"publish",id:blueprint})).status(),403);
   const forged=new URLSearchParams({operation:"draft",matrix,title:"Fora da matriz",kind:"personalized_objective",minutes:"5",source:"https://example.test",rights:"Fixture de teste",scope:"Escopo de engenharia de teste.",skill:skills[2],difficulty:"1",quantity:"1"});
   const bad=await ec.request.post(new URL("/api/v1/editorial/exams",url).href,{headers:{origin:url.origin,"content-type":"application/x-www-form-urlencoded"},data:forged.toString()});
   assert.equal(bad.status(),409);
   const review=await rc.newPage();await review.goto(new URL("/editorial/simulados",url).href);
   await review.getByRole("button",{name:"Publicar após revisão independente"}).click();
   await review.getByText("Alteração registrada.").waitFor();
   await assert.rejects(pool.query("UPDATE exam_blueprint_quota SET quantity=3 WHERE blueprint_id=$1",[blueprint]),/immutable/);
   assert.equal((await api(oc,"/api/v1/exams",{operation:"start",goal:partial,blueprint,request:randomUUID()})).status(),409);
   const desktop=await uc.newPage();desktop.setDefaultTimeout(8000);
   const errors:string[]=[];desktop.on("pageerror",e=>errors.push(e.message));
   await desktop.goto(new URL("/simulados",url).href);
   await desktop.getByRole("button",{name:"Iniciar simulado"}).click();
   await desktop.getByText("0 de 2 respondidas",{exact:true}).waitFor();
   const id=new URL(desktop.url()).searchParams.get("id")!;
   const read=async(ctx=uc)=>await (await ctx.request.get(new URL("/api/v1/exams?id="+id,url).href)).json();
   const opened=await read();assert.equal(opened.result,null);assert.equal(opened.attempt.formHash,null);
   assert.ok(opened.items.every((i:any)=>i.correct_index===null&&i.source_url===null&&i.solution===null));
   assert.equal((await oc.request.get(new URL("/api/v1/exams?id="+id,url).href)).status(),403);
   await desktop.getByRole("radio",{name:"A. Resposta A",exact:true}).check();
   await desktop.getByText("1 de 2 respondidas",{exact:true}).waitFor().catch(async e=>{console.error(await desktop.locator("main").innerText());throw e;});
   await desktop.getByLabel("Marcar para revisar").check();
   await desktop.getByText("Sincronizado.",{exact:true}).waitFor();
   const phone=await mc.newPage();phone.on("pageerror",e=>errors.push(e.message));
   await phone.goto(new URL("/simulados?id="+id,url).href);
   await phone.getByText("1 de 2 respondidas",{exact:true}).waitFor();
   assert.ok(await phone.getByLabel("Marcar para revisar").isChecked());
   assert.ok(await phone.getByRole("radio",{name:"A. Resposta A",exact:true}).isChecked());
   assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   const live=await read(),revision=live.attempt.revision;
   const form={operation:"save",id,revision:String(revision),position:"2",choice:"blank",flagged:"true",request:randomUUID()};
   assert.equal((await api(uc,"/api/v1/exams",{...form,choice:"4",request:randomUUID()})).status(),409);
   const saved=await api(uc,"/api/v1/exams",form);assert.equal(saved.status(),200);
   const savedData=await saved.json();assert.equal(savedData.attempt.revision,revision+1);
   assert.equal((await (await api(uc,"/api/v1/exams",form)).json()).attempt.revision,revision+1);
   assert.equal((await api(uc,"/api/v1/exams",{...form,choice:"1"})).status(),409);
   assert.equal((await api(uc,"/api/v1/exams",{...form,request:randomUUID()})).status(),409);
   assert.equal((await pool.query("SELECT count(*)::int n FROM learning_evidence_event WHERE user_id=$1",[user])).rows[0].n,0);
   await phone.reload();await phone.getByText("1 de 2 respondidas",{exact:true}).waitFor();
   await phone.getByRole("button",{name:"Entregar prova",exact:true}).click();
   await phone.getByRole("button",{name:"Confirmar entrega definitiva"}).click();
   await phone.getByText("1 acertos de 2 · 0 erros · 1 em branco").waitFor();
   const result=await read();assert.ok(result.attempt.formHash.match(/^[0-9a-f]{64}$/));assert.equal(result.result.correct,1);assert.equal(result.result.blank,1);
   assert.ok(result.items.every((i:any)=>i.solution?.length>=20));
   assert.equal((await pool.query("SELECT count(*)::int n FROM learning_evidence_event WHERE user_id=$1 AND context='simulation'",[user])).rows[0].n,1);
   await assert.rejects(pool.query("UPDATE exam_attempt_item SET choice=1 WHERE attempt_id=$1 AND position=1",[id]),/immutable/);
   if(process.env.ATLAS_BROWSER_EVIDENCE){await mkdir(process.env.ATLAS_BROWSER_EVIDENCE,{recursive:true});await phone.screenshot({path:join(process.env.ATLAS_BROWSER_EVIDENCE,"simulado-mobile.png"),fullPage:true});}
   const secondForm={operation:"start",goal,blueprint,request:randomUUID()};
   const second=await (await api(uc,"/api/v1/exams",secondForm)).json();assert.equal(second.items.length,2);
   assert.equal((await (await api(uc,"/api/v1/exams",secondForm)).json()).attempt.id,second.attempt.id);
   assert.equal((await api(uc,"/api/v1/exams",{...secondForm,request:randomUUID()})).status(),409);
   await api(uc,"/api/v1/exams",{operation:"save",id:second.attempt.id,revision:String(second.attempt.revision),position:"1",choice:"1",flagged:"false",request:randomUUID()});
   now+=301_000;
   assert.equal(await expireExams(pool,new Date(now)),1);assert.equal(await expireExams(pool,new Date(now)),0);
   const expired=await (await uc.request.get(new URL("/api/v1/exams?id="+second.attempt.id,url).href)).json();assert.equal(expired.attempt.status,"expired");assert.equal(expired.result.wrong,1);assert.equal(expired.result.blank,1);
   const late=await (await api(uc,"/api/v1/exams",{operation:"save",id:second.attempt.id,revision:String(expired.attempt.revision),position:"2",choice:"0",flagged:"false",request:randomUUID()})).json();assert.equal(late.result.blank,1);
   assert.equal((await api(uc,"/api/v1/exams",{...secondForm,request:randomUUID()})).status(),409);
   const ledger=(await pool.query("SELECT count(*)::int n,count(DISTINCT family)::int families FROM learning_evidence_event WHERE user_id=$1 AND context='simulation'",[user])).rows[0];assert.deepEqual(ledger,{n:2,families:2});
   assert.equal((await pool.query("SELECT count(DISTINCT family)::int n FROM objective_family_exposure WHERE user_id=$1",[user])).rows[0].n,4);
   assert.equal((await pool.query("SELECT user_id,source_key,score FROM exam_source_evidence EXCEPT SELECT user_id,source_key,score FROM learning_evidence_event")).rowCount,0);
   await desktop.reload();await desktop.getByText("1 acertos de 2 · 0 erros · 1 em branco").waitFor();
   if(process.env.ATLAS_BROWSER_EVIDENCE)await desktop.screenshot({path:join(process.env.ATLAS_BROWSER_EVIDENCE,"simulado-desktop.png"),fullPage:true});
   // Five-option forms do not borrow four-option questions from any pool.
   await edit.goto(new URL("/editorial/diagnostico",url).href);
   await edit.locator('select[name=skill]').selectOption(skills[0]);
   await edit.locator("#draft select[name=purpose]").selectOption("simulation");
   await edit.getByLabel("Família").fill("five-option-fixture");
   await edit.getByLabel("Enunciado").fill("Questão exclusiva com cinco alternativas");
   for(let i=0;i<5;i++)await edit.locator('input[name=option]').nth(i).fill("Resposta "+String.fromCharCode(65+i));
   await edit.getByLabel("Gabarito").selectOption("4");
   await edit.getByLabel("Solução explicada e erro dos distratores").fill("Fixture de teste: alternativa E é a esperada.");
   await edit.getByLabel("Fonte URL").fill("https://example.test");
   await edit.getByLabel("Direitos e autoria").fill("Fixture exclusiva de teste");
   await edit.getByRole("button",{name:"Enviar para revisão independente"}).click();
   await edit.getByText("Item enviado.").waitFor();
   await rc.request.post(new URL("/api/v1/editorial/diagnostic",url).href,{headers:{origin:url.origin},form:{operation:"publish",id:(await pool.query("SELECT id FROM diagnostic_item WHERE family='five-option-fixture'")).rows[0].id}}).then(r=>assert.equal(r.status(),200));
   const create5=await api(ec,"/api/v1/editorial/exams",{operation:"draft",matrix,title:"Forma parcial de cinco alternativas",kind:"institutional_partial_objective",minutes:"330",optionCount:"5",source:"https://example.test",rights:"Fixture exclusiva de teste",scope:"Formato parcial sem alegar equivalência institucional.",skill:skills[0],difficulty:"1",quantity:"1"});
   assert.equal(create5.status(),201);const five=(await create5.json()).id;
   assert.equal((await api(rc,"/api/v1/editorial/exams",{operation:"publish",id:five})).status(),200);
   await phone.goto(new URL("/simulados",url).href);
   const card=phone.locator("article").filter({has:phone.getByRole("heading",{name:"Forma parcial de cinco alternativas · v1"})});
   await card.getByRole("button",{name:"Iniciar simulado"}).click();
   await phone.getByRole("radio",{name:"E. Resposta E",exact:true}).check();
   await phone.getByText("1 de 1 respondidas",{exact:true}).waitFor();
   const fiveId=new URL(phone.url()).searchParams.get("id")!;
   await phone.getByRole("button",{name:"Entregar prova",exact:true}).click();
   await phone.getByRole("button",{name:"Confirmar entrega definitiva"}).click();
   await phone.getByText("1 acertos de 1 · 0 erros · 0 em branco").waitFor();
   const {rows:[fiveRecord]}=await pool.query("SELECT cardinality(i.options) n,i.choice,i.correct_index,extract(epoch FROM a.deadline_at-a.started_at)::int duration FROM exam_attempt_item i JOIN exam_attempt a ON a.id=i.attempt_id WHERE a.id=$1",[fiveId]);
   assert.deepEqual(fiveRecord,{n:5,choice:4,correct_index:4,duration:19800});
   await assert.rejects(pool.query("UPDATE exam_blueprint SET option_count=4 WHERE id=$1",[five]),/immutable/);
   console.log(JSON.stringify({event:"five_option_exam",...fiveRecord}));
   // The ordinary family assignment takes 330s. The alternative takes 180s.
   const [firstSkill,secondSkill]=skills.slice(0,2).sort();
   for(const [skill,family,seconds] of [[firstSkill,"budget-shared",80],[firstSkill,"budget-a",240],[secondSkill,"budget-shared",90],[secondSkill,"budget-b",100]] as const){
    const item=await draftDiagnosticItem(pool,{id:editor,role:"editor"},{skill,purpose:"simulation",family,prompt:"Questão de teste para orçamento de tempo "+family,options:["Resposta A","Resposta B","Resposta C","Resposta D"],correct:0,difficulty:2,seconds,solution:"Fixture de teste: alternativa A é a esperada.",source:"https://example.test",rights:"Fixture exclusiva do teste"});
    await publishDiagnosticItem(pool,{id:reviewer,role:"reviewer"},item.id);
   }
   const tight=new URLSearchParams({operation:"draft",matrix,title:"Prova com duração de cinco minutos",kind:"personalized_objective",minutes:"5",source:"https://example.test",rights:"Fixture exclusiva de teste",scope:"Simulado local para verificação do orçamento de tempo."});
   for(const skill of skills.slice(0,2)){
    tight.append("skill",skill);tight.append("difficulty","2");tight.append("quantity","1");
   }
   const tightResponse=await ec.request.post(new URL("/api/v1/editorial/exams",url).href,{headers:{origin:url.origin,"content-type":"application/x-www-form-urlencoded"},data:tight.toString()});
   assert.equal(tightResponse.status(),201);
   const {id:tightBlueprint}=await tightResponse.json();
   assert.equal((await api(rc,"/api/v1/editorial/exams",{operation:"publish",id:tightBlueprint})).status(),200);
   await pool.query("INSERT INTO diagnostic_session(goal_id,policy,status,budget_seconds,active_since) VALUES($1,'fixture','active',1200,$2)",[goal,new Date(now)]);
   const blockedByDiagnostic=await api(uc,"/api/v1/exams",{operation:"start",goal,blueprint:tightBlueprint,request:randomUUID()});
   assert.equal(blockedByDiagnostic.status(),409);
   assert.equal((await blockedByDiagnostic.json()).error,"ASSESSMENT_ALREADY_ACTIVE");
   const learningBlocked=await api(uc,"/api/v1/learning",{operation:"start",goal,kind:"practice",skill:skills[0]});
   assert.equal(learningBlocked.status(),409);
   assert.equal((await learningBlocked.json()).error,"ASSESSMENT_ALREADY_ACTIVE");
   const paused=await api(uc,"/api/v1/diagnostic",{goal,operation:"pause",revision:"1"});
   assert.equal(paused.status(),200);
   const tightStart=await api(uc,"/api/v1/exams",{operation:"start",goal,blueprint:tightBlueprint,request:randomUUID()});
   assert.equal(tightStart.status(),200);
   const {attempt:tightAttempt}=await tightStart.json();
   const blockedResume=await api(uc,"/api/v1/diagnostic",{goal,operation:"resume",revision:"2"});
   assert.equal(blockedResume.status(),409);
   assert.equal((await blockedResume.json()).error,"ASSESSMENT_ALREADY_ACTIVE");
   assert.equal((await api(uc,"/api/v1/diagnostic",{goal,operation:"finish",revision:"2"})).status(),200);
   const {rows:tightItems}=await pool.query("SELECT family,expected_seconds FROM exam_attempt_item WHERE attempt_id=$1 ORDER BY expected_seconds",[tightAttempt.id]);
   assert.deepEqual(tightItems,[{family:"budget-shared",expected_seconds:80},{family:"budget-b",expected_seconds:100}]);
   assert.equal((await api(uc,"/api/v1/exams",{id:tightAttempt.id,operation:"submit",request:randomUUID(),revision:String(tightAttempt.revision)})).status(),200);

   // Publishing and starting an exam count exact prompt copies as one family,
   // even when the labels differ. A new label cannot make a seen prompt new.
   async function publishCopy(family:string,prompt:string){
    const item=await draftDiagnosticItem(pool!,{id:editor,role:"editor"},{skill:skills[0],purpose:"simulation",family,prompt,
     options:["Resposta A","Resposta B","Resposta C","Resposta D"],correct:0,difficulty:3,seconds:60,
     source:"https://example.test",rights:"Fixture exclusiva de teste",solution:"Fixture de teste: alternativa A é a esperada."});
    await publishDiagnosticItem(pool!,{id:reviewer,role:"reviewer"},item.id);
   }
   await publishCopy("prompt-original","Qual é a unidade deste registro?");
   await publishCopy("prompt-copy","QUAL　É A UNIDADE DESTE REGISTRO?");
   const draft=await api(ec,"/api/v1/editorial/exams",{operation:"draft",matrix,title:"Verificar enunciados repetidos",
    kind:"personalized_objective",minutes:"5",source:"https://example.test",rights:"Fixture exclusiva de teste",
    scope:"Simulado local para verificar independência dos enunciados.",skill:skills[0],difficulty:"3",quantity:"2"});
   assert.equal(draft.status(),201);
   const {id:deduped}=await draft.json();
   const refused=await api(rc,"/api/v1/editorial/exams",{operation:"publish",id:deduped});
   assert.equal(refused.status(),409);
   assert.equal((await refused.json()).error,"EXAM_QUOTA_UNAVAILABLE");
   await publishCopy("prompt-new","O que indica o eixo vertical deste gráfico?");
   assert.equal((await api(rc,"/api/v1/editorial/exams",{operation:"publish",id:deduped})).status(),200);
   const unique=await api(uc,"/api/v1/exams",{operation:"start",goal,blueprint:deduped,request:randomUUID()});
   assert.equal(unique.status(),200);
   const {attempt:uniqueAttempt,items:uniqueItems}=await unique.json();
   assert.equal(uniqueItems.length,2);
   assert.equal((await api(uc,"/api/v1/exams",{id:uniqueAttempt.id,operation:"submit",request:randomUUID(),revision:String(uniqueAttempt.revision)})).status(),200);
   await publishCopy("prompt-new-alias","O QUE INDICA O EIXO VERTICAL DESTE GRÁFICO?");
   await publishCopy("prompt-original-alias","Qual é a unidade  deste registro?");
   const replayBlocked=await api(uc,"/api/v1/exams",{operation:"start",goal,blueprint:deduped,request:randomUUID()});
   assert.equal(replayBlocked.status(),409);
   assert.equal((await replayBlocked.json()).error,"EXAM_QUOTA_UNAVAILABLE");
   assert.deepEqual(errors,[]);
  }finally{await browser.close();}
 }finally{
  if(server?.listening)await new Promise<void>(resolve=>server!.close(()=>resolve()));
  await pool?.end();await admin.query("DROP DATABASE IF EXISTS "+db);await admin.end();
 }
});
