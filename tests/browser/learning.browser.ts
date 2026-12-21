import assert from "node:assert/strict";
import {createECDH,randomBytes,randomUUID} from "node:crypto";
import {test} from "node:test";
import {mkdir} from "node:fs/promises";
import {join} from "node:path";
import {Pool} from "pg";
import {SMTPServer} from "smtp-server";
import {createSmtp} from "../../apps/worker/smtp.ts";
import {scheduleReviewNotices,sendReviewMail} from "../../apps/worker/review-notices.ts";
import {chromium,devices,type Page} from "playwright-core";
import {createAuthServer} from "../../apps/api/http.ts";
import {hashPassword} from "../../apps/api/identity-secrets.ts";
import {saveEditorial,editorialAction} from "../../apps/api/editorial.ts";
import {draftDiagnosticItem,publishDiagnosticItem} from "../../apps/api/diagnostics.ts";

const connectionString=process.env.ATLAS_TEST_DATABASE_URL;
if(!connectionString)throw new Error("ATLAS_TEST_DATABASE_URL required");
test("independent practice, prerequisite gates, unseen checks, remediation, final and optional maintenance",async()=>{
 const pool=new Pool({connectionString}),url=new URL("http://127.0.0.1"),ids=Array.from({length:4},()=>randomUUID());
 const [editor,reviewer,user,other]=ids,skills=[randomUUID(),randomUUID()],source=randomUUID(),matrix=randomUUID();
 const password="learning browser fixture";
 const vapid=createECDH("prime256v1"),device=createECDH("prime256v1");vapid.generateKeys();device.generateKeys();
 const config={NODE_ENV:"test",WEB_PUSH_ENABLED:"true",WEB_PUSH_PUBLIC_KEY:vapid.getPublicKey().toString("base64url"),ATLAS_PUSH_TEST_ORIGIN:"https://127.0.0.1:12345"};
 const priorEnv=Object.fromEntries(Object.keys(config).map(k=>[k,process.env[k]]));Object.assign(process.env,config);
 let now=Date.parse("2030-01-01T09:00:00Z");
 const key=randomBytes(32),server=createAuthServer(pool,key,url,null,()=>new Date(now+=1000));
 const captured:string[]=[];let rejectFirst=true;
 const mailServer=new SMTPServer({disabledCommands:["AUTH","STARTTLS"],onData(stream,_session,callback){
  let message="";stream.setEncoding("utf8");stream.on("data",chunk=>message+=chunk);
  stream.once("end",()=>{if(rejectFirst){rejectFirst=false;callback(Object.assign(new Error("Temporary test rejection"),{responseCode:451}));}else{captured.push(message);callback();}});
  stream.once("error",callback);
 }});
 let mailStarted=false;
 try{
  await pool.query(`INSERT INTO atlas_user(id,email,password_hash,verified_at,role) SELECT id,id::text||'@example.test',$1,now(),role FROM unnest($2::uuid[],$3::text[]) AS t(id,role)`,[await hashPassword(password),ids,["editor","reviewer","student","student"]]);
  await pool.query(`INSERT INTO curriculum_source(id,url,title,publisher,consulted_on,edition_label,rights_note) VALUES($1,'https://example.test','Fixture','Fixture',current_date,$1::uuid::text,'Test only')`,[source]);
  await pool.query(`INSERT INTO curriculum_matrix(id,objective,edition,phase,version,source_id,published_at) VALUES($1,'Trilha teste',$1::uuid::text,'test',1,$2,now())`,[matrix,source]);
  await pool.query(`INSERT INTO curriculum_skill(id,code,subject,title) SELECT id,id::text,'Matemática',title FROM unnest($1::uuid[],$2::text[]) AS t(id,title)`,[skills,["Fundamento","Desdobramento"]]);
  await pool.query("INSERT INTO curriculum_matrix_skill(matrix_id,skill_id,source_locator,module_label) SELECT $1,id,'fixture','Fundamentos e desdobramentos' FROM unnest($2::uuid[]) id",[matrix,skills]);
  await pool.query("INSERT INTO curriculum_prerequisite(matrix_id,skill_id,prerequisite_id) VALUES($1,$2,$3)",[matrix,skills[1],skills[0]]);
  const goal=(await pool.query("INSERT INTO student_goal(user_id,matrix_id,target_date) VALUES($1,$2,'2031-01-01') RETURNING id",[user,matrix])).rows[0].id;
  await pool.query("INSERT INTO student_goal_skill(goal_id,matrix_id,skill_id) SELECT $1,$2,id FROM unnest($3::uuid[]) id",[goal,matrix,skills]);
  // All items are isolated fixtures, not a production corpus. Author and reviewer
  // pass the actual services so the fixture follows the same independent gate.
  for(const [index,skill] of skills.entries())for(const kind of ["practice","module_check","proficiency","retention"]){
   const forms=index===0&&["practice","module_check"].includes(kind)?2:1;
   for(let form=0;form<forms;form++)for(let i=0;i<8;i++){
    const item=await draftDiagnosticItem(pool,{id:editor,role:"editor"},{skill,purpose:kind,dimension:i<6?"application":"transfer",family:`${skill}-${kind.replaceAll("_","-")}-${form}-${i}`,prompt:`Fixture ${index} ${kind} ${form} ${i}`,options:["Resposta A","Resposta B","Resposta C","Resposta D"],correct:0,difficulty:i<6?i%3+1:3,seconds:60,solution:"Fixture de teste: alternativa A é a esperada.",source:"https://example.test",rights:"Fixture de teste"});
    await publishDiagnosticItem(pool,{id:reviewer,role:"reviewer"},item.id);
   }
  }
  await new Promise<void>((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve);});
  const address=server.address();assert.ok(address&&typeof address!=="string");url.port=String(address.port);
  const browser=await chromium.launch(process.env.ATLAS_BROWSER_EXECUTABLE?{executablePath:process.env.ATLAS_BROWSER_EXECUTABLE}:{channel:"chromium"});
  try{
   const context=await browser.newContext({viewport:{width:1440,height:900}});
   const mobile=await browser.newContext(devices["Pixel 7"]);
   const outsider=await browser.newContext();
   for(const [ctx,id] of [[context,user],[mobile,user],[outsider,other]] as const){
    assert.equal((await ctx.request.post(new URL("/api/v1/login",url).href,{headers:{origin:url.origin},form:{email:id+"@example.test",password}})).status(),204);
   }
   const desktop=await context.newPage(),phone=await mobile.newPage();
   const errors:string[]=[];for(const page of [desktop,phone]){page.setDefaultTimeout(9000);page.on("pageerror",e=>errors.push(e.message));}
   const endpoint=new URL("/api/v1/learning",url).href,read=async()=>await (await context.request.get(endpoint+"?goal="+goal)).json();
   const post=async(form:Record<string,string>)=>await context.request.post(endpoint,{headers:{origin:url.origin},form:{goal,...form}});
   assert.equal((await outsider.request.get(endpoint+"?goal="+goal)).status(),403);
   await desktop.goto(new URL("/trilha",url).href);
   await desktop.getByText("Bloqueada · pré-requisitos: Fundamento").waitFor();
   await desktop.getByRole("heading",{name:"Matemática · Fundamentos e desdobramentos"}).waitFor();
   await desktop.getByText("0 de 2 habilidades aprovadas",{exact:true}).waitFor();
   assert.equal((await post({operation:"start",kind:"module_check",skill:skills[0]})).status(),409);
   assert.equal((await post({operation:"start",kind:"practice",skill:skills[1]})).status(),409);
   assert.equal((await post({operation:"start",kind:"proficiency"})).status(),409);
   const module=(p:Page,title:string)=>p.locator(".learning-module").filter({has:p.getByRole("heading",{name:"Matemática · "+title,exact:true})});
   async function answerForm(page:Page,n:number,good:boolean){
    await page.locator("#assessment").waitFor();
    for(let i=0;i<n;i++){
     await page.getByText(i+" de "+n+" respondidas",{exact:true}).waitFor();
     await page.getByRole("radio",{name:good?"Resposta A":"Resposta B",exact:true}).check();
     await page.getByRole("button",{name:"Confirmar resposta"}).click();
    }
    await page.locator("#assessment").waitFor({state:"hidden"});
   }
   // Planner uses the same unseen-item selector and links the real assessment
   // to the calendar, without allowing a reading click to mark it complete.
   const planner=new URL("/api/v1/planner",url).href;
   const preview=await (await context.request.post(planner,{headers:{origin:url.origin},form:{operation:"preview",goal,start:"2030-01-01T10:00:00.000Z",end:"2030-01-01T10:30:00.000Z",weeklyMinutes:"30",timezone:"UTC"}})).json();
   assert.equal(preview.slots.length,1);assert.equal(preview.slots[0].candidate.assessmentKind,"practice");assert.equal(preview.slots[0].candidate.minutes,8);
   assert.equal((await context.request.post(planner,{headers:{origin:url.origin},form:{operation:"apply",id:preview.id}})).status(),200);
   const planned=(await pool.query("SELECT session_id FROM study_assessment_activity WHERE goal_id=$1",[goal])).rows[0].session_id;
   assert.equal((await post({operation:"start",kind:"practice",skill:skills[0],session:randomUUID()})).status(),409);
   await desktop.goto(new URL("/?day=2030-01-01",url).href);
   await desktop.getByRole("button",{name:/Prática: Fundamento/}).click();
   await desktop.getByRole("link",{name:"Abrir avaliação"}).click();
   await module(desktop,"Fundamento").getByRole("button",{name:"Iniciar prática"}).click();
   await desktop.locator("#assessment").waitFor();
   assert.ok((await pool.query("SELECT assessment_id FROM study_assessment_activity WHERE session_id=$1",[planned])).rows[0].assessment_id);
   assert.equal((await pool.query("SELECT completed_at FROM study_assessment_activity WHERE session_id=$1",[planned])).rows[0].completed_at,null);
   const first=await read();assert.equal(first.assessment.progress.total,8);
   assert.equal(first.assessment.current.correct_index,undefined);
   assert.equal((await post({operation:"answer",id:first.assessment.id,revision:String(first.assessment.revision),position:"2",choice:"0"})).status(),409);
   await answerForm(desktop,8,true);
   assert.ok((await pool.query("SELECT completed_at FROM study_assessment_activity WHERE session_id=$1",[planned])).rows[0].completed_at);
   await module(desktop,"Fundamento").getByRole("button",{name:"Iniciar avaliação"}).click();
   await answerForm(desktop,8,false);
   await desktop.getByText("Avaliação de habilidade · Não aprovado").waitFor();
   const gap=await read();assert.equal(gap.reinforcement.length,1);assert.deepEqual(gap.reinforcement[0].dimensions.map((d:any)=>[d.dimension,d.correct,d.total]),[["application",0,6],["transfer",0,2]]);
   await desktop.getByText("Não há material de reforço publicado para esta habilidade.",{exact:false}).waitFor();
   const ref=await saveEditorial(pool,{id:editor,role:"editor"},{kind:"lesson",skill:skills[0],title:"Reforço fixture",blocks:[{kind:"theory",body:"Teoria fixture"},{kind:"formula",body:"x+1"},{kind:"example",body:"Exemplo fixture"},{kind:"figure",body:"Figura",url:"https://example.test/figure",rights:"Fixture"},{kind:"reference",body:"Fonte",url:"https://example.test",rights:"Fixture"}]});
   await editorialAction(pool,{id:editor,role:"editor"},ref.id,ref.revision,"submit");await editorialAction(pool,{id:reviewer,role:"reviewer"},ref.id,ref.revision,"publish");
   await desktop.reload();await desktop.getByRole("link",{name:"Reestudar: Reforço fixture"}).waitFor();
   assert.equal((await read()).reinforcement[0].materials[0].id,ref.id);
   assert.equal((await post({operation:"start",kind:"module_check",skill:skills[0]})).status(),409);
   await module(desktop,"Fundamento").getByRole("button",{name:"Iniciar prática"}).click();
   await answerForm(desktop,8,true);
   assert.equal((await post({operation:"start",kind:"module_check",skill:skills[0]})).status(),409);
   now+=86_400_000;
   await phone.goto(new URL("/trilha",url).href);
   await module(phone,"Fundamento").getByRole("button",{name:"Iniciar avaliação"}).click();
   await phone.getByText("0 de 8 respondidas",{exact:true}).waitFor();
   await phone.reload();
   await answerForm(phone,8,true);
   await module(phone,"Desdobramento").getByRole("button",{name:"Iniciar prática"}).click();
   await phone.waitForFunction(()=>document.activeElement?.id==='prompt');
   assert.equal(await phone.locator('#prompt').evaluate(n=>{const r=n.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;}),true);
   await answerForm(phone,8,true);
   await module(phone,"Desdobramento").getByRole("button",{name:"Iniciar avaliação"}).click();
   await answerForm(phone,8,true);
   await phone.getByRole("button",{name:"Iniciar prova final"}).click();
   await answerForm(phone,16,true);
   await phone.getByText(/Proficiência interna aprovada/).waitFor();
   await phone.getByText("2 de 2 habilidades aprovadas",{exact:true}).waitFor();
   const state=await read();assert.equal(state.proficient,true);assert.equal(state.maintenance.length,4);
   const task=phone.locator("#tasks article").first();
   await task.getByRole("button",{name:"Recusar"}).click();
   await task.getByText("Recusada",{exact:true}).waitFor();
   const secondTask=phone.locator("#tasks article").nth(1);
   await secondTask.getByRole("button",{name:"Aceitar"}).click();
   await secondTask.getByText("Aceita",{exact:true}).waitFor();
   assert.equal((await post({operation:"start",kind:"retention",task:state.maintenance[1].id})).status(),409);
   await desktop.goto(new URL("/avisos",url).href);
   await desktop.getByText("Nenhum aviso registrado.").waitFor();
   // Chromium permission and actual service worker registration. This does not
   // contact FCM: the local TLS adapter/queue is tested separately.
   await context.grantPermissions(["notifications"],{origin:url.origin});
   await desktop.getByRole("button",{name:"Ativar neste navegador",exact:true}).waitFor();
   const notificationPermission=await desktop.evaluate(()=>Notification.permission);
   if(notificationPermission!=="granted"){
    // Some headless Chromium builds do not support system notifications even
    // when the CDP permission override is accepted. Assert fail-closed, report
    // the positive display case as unsupported instead of fabricating delivery.
    if(notificationPermission==="denied"){
     await desktop.reload();
     await desktop.getByText(/Permissão de notificações bloqueada/).waitFor();
     assert.equal(await desktop.getByRole("button",{name:"Ativar neste navegador",exact:true}).isDisabled(),true);
    }
    assert.equal((await pool.query("SELECT * FROM review_push_subscription WHERE user_id=$1",[user])).rowCount,0);
    console.log("Web Push native notification unsupported in this Chromium: permission="+notificationPermission+"; positive display case NOT RUN.");
   }
   const protocol=await context.newCDPSession(desktop);
   let registrationId="";
   protocol.on("ServiceWorker.workerRegistrationUpdated",event=>{
    for(const registration of event.registrations){if(registration.scopeURL===url.origin+"/"&&!registration.isDeleted)registrationId=registration.registrationId;}
   });
   await protocol.send("ServiceWorker.enable");
   await desktop.evaluate(async()=>{await navigator.serviceWorker.register("/review-push-sw.js");await Promise.race([navigator.serviceWorker.ready,new Promise((_resolve,reject)=>setTimeout(()=>reject(new Error("Service worker did not activate")),10000))]);});
   const pushEndpoint=config.ATLAS_PUSH_TEST_ORIGIN+"/push/fixture";
   const subscription={operation:"subscribe",endpoint:pushEndpoint,p256dh:device.getPublicKey().toString("base64url"),auth:randomBytes(16).toString("base64url")};
   const pushPath=new URL("/api/v1/review-push",url).href;
   assert.equal((await context.request.post(pushPath,{headers:{origin:url.origin},form:subscription})).status(),200);
   assert.equal((await outsider.request.post(pushPath,{headers:{origin:url.origin},form:subscription})).status(),409);
   assert.equal((await context.request.post(pushPath,{headers:{origin:url.origin},form:{...subscription,endpoint:"https://127.0.0.1:9999/push"}})).status(),400);
   await desktop.reload();
   await desktop.getByText(/1 dispositivo\(s\) inscrito/).waitFor();
   assert.ok(registrationId);
   if(notificationPermission==="granted"){
    await protocol.send("ServiceWorker.deliverPushMessage",{origin:url.origin,registrationId,data:JSON.stringify({kind:"review",notice:randomUUID()})});
    await desktop.waitForFunction(async()=>{const r=await navigator.serviceWorker.ready;return (await r.getNotifications()).some(n=>n.title==="Revisão opcional disponível no Atlas");});
   }
   await desktop.getByRole("button",{name:"Revogar todos os dispositivos"}).click();
   await desktop.getByText("Todos os dispositivos foram revogados.").waitFor();
   assert.equal((await pool.query("SELECT * FROM review_push_subscription WHERE user_id=$1",[user])).rowCount,0);
   await protocol.detach();
   assert.equal(await desktop.getByLabel("Receber por e-mail lembretes de revisões aceitas").isChecked(),false);
   await desktop.getByLabel("Receber por e-mail lembretes de revisões aceitas").check();
   await desktop.getByRole("button",{name:"Salvar preferência"}).click();
   await desktop.getByText("Preferência salva.").waitFor();
   await new Promise<void>((resolve,reject)=>{mailServer.once("error",reject);mailServer.listen(0,"127.0.0.1",resolve);});mailStarted=true;
   const listener=mailServer.server.address();assert.ok(listener&&typeof listener!=="string");
   const smtp=createSmtp({NODE_ENV:"test",MAIL_MODE:"mailpit",SMTP_HOST:"127.0.0.1",SMTP_PORT:String(listener.port),SMTP_SECURE:"false",SMTP_REQUIRE_TLS:"false",MAIL_FROM_NAME:"Atlas",MAIL_FROM_ADDRESS:"atlas@example.test"});
   now+=31*86_400_000;
   const scheduled=await Promise.all([scheduleReviewNotices(pool,key,new Date(now)),scheduleReviewNotices(pool,key,new Date(now))]);
   assert.equal(scheduled.reduce((sum,x)=>sum+x.queued,0),1);
   assert.equal((await scheduleReviewNotices(pool,key,new Date(now))).queued,0);
   assert.equal(await sendReviewMail(pool,smtp,key,url,new Date(now)),"retry");
   assert.equal(await sendReviewMail(pool,smtp,key,url,new Date(now)),"idle");
   now+=61_000;
   assert.deepEqual((await Promise.all([sendReviewMail(pool,smtp,key,url,new Date(now)),sendReviewMail(pool,smtp,key,url,new Date(now))])).sort(),["accepted","idle"]);
   assert.equal(captured.length,1);
   const wire=captured[0].replace(/=\r?\n/g,"").replaceAll("=3D","=");
   assert.ok(wire.includes("/trilha?goal="+goal));
   await desktop.reload();
   await desktop.getByRole("link",{name:"Abrir trilha"}).waitFor();
   const notices=(await (await context.request.get(new URL("/api/v1/review-notices",url).href)).json()).notices;
   assert.equal(notices.length,1);assert.equal(notices[0].email_status,"accepted");
   await desktop.getByRole("link",{name:"Ver no calendário"}).click();
   const marker=desktop.getByRole("link",{name:"Revisão opcional · Disponível"});
   await marker.waitFor();
   assert.ok((await marker.getAttribute("href"))?.includes("#review-"+state.maintenance[1].id));
   await marker.click();
   await desktop.locator("#review-"+state.maintenance[1].id).getByText("Aceita",{exact:true}).waitFor();
   await desktop.goto(new URL("/avisos",url).href);
   assert.equal((await outsider.request.post(new URL("/api/v1/review-notices",url).href,{headers:{origin:url.origin},form:{operation:"read",id:notices[0].id}})).status(),404);
   await desktop.getByRole("button",{name:"Marcar como lido"}).click();
   await desktop.getByRole("button",{name:"Marcar como lido"}).waitFor({state:"hidden"});
   await desktop.getByRole("link",{name:"Abrir trilha"}).click();
   await desktop.getByText(/Proficiência interna aprovada/).waitFor();

   await secondTask.getByRole("button",{name:"Iniciar revisão quando devida"}).click();
   await answerForm(phone,16,true);
   assert.ok((await read()).proficient);
   await secondTask.getByText("Concluída",{exact:true}).waitFor();
   const thirdTask=phone.locator("#tasks article").nth(2);
   await thirdTask.getByRole("button",{name:"Aceitar"}).click();
   await thirdTask.getByText("Aceita",{exact:true}).waitFor();
   now+=30*86_400_000;
   assert.equal((await scheduleReviewNotices(pool,key,new Date(now))).queued,1);
   await desktop.goto(new URL("/avisos",url).href);
   await desktop.getByLabel("Receber por e-mail lembretes de revisões aceitas").waitFor();
   await desktop.getByLabel("Receber por e-mail lembretes de revisões aceitas").uncheck();
   await desktop.getByRole("button",{name:"Salvar preferência"}).click();
   await desktop.getByText("Preferência salva.").waitFor();
   assert.equal(await sendReviewMail(pool,smtp,key,url,new Date(now)),"idle");
   assert.equal(captured.length,1);
   const mailJobs=await pool.query("SELECT status,attempts,encrypted_payload FROM mail_outbox WHERE user_id=$1 AND kind='study_review' ORDER BY created_at",[user]);
   assert.deepEqual(mailJobs.rows,[{status:"accepted",attempts:2,encrypted_payload:null},{status:"expired",attempts:0,encrypted_payload:null}]);

   const {rows:[counts]}=await pool.query(`SELECT count(*)::int total,count(DISTINCT i.family)::int families FROM learning_assessment_item r JOIN learning_assessment a ON a.id=r.assessment_id JOIN diagnostic_item i ON i.id=r.item_id WHERE a.goal_id=$1`,[goal]);
   assert.equal(counts.total,counts.families);
   assert.equal(counts.total,80);
   const ledger=await pool.query("SELECT count(*)::int n FROM learning_evidence_event WHERE user_id=$1 AND source_kind='objective'",[user]);
   assert.equal(ledger.rows[0].n,80);
   const profile=await context.request.get(new URL("/api/v1/evidence?goal="+goal,url).href);
   assert.equal(profile.status(),200);const profileData=await profile.json();
   assert.equal(profileData.skills.reduce((sum:number,s:any)=>sum+s.objective,0),80);
   assert.equal((await outsider.request.get(new URL("/api/v1/evidence?goal="+goal,url).href)).status(),403);
   // An abandoned optional review remains accepted, with its spent form
   // excluded from future selection, instead of falsely counting as complete.
   for(const skill of skills)for(let i=0;i<8;i++){
    const item=await draftDiagnosticItem(pool,{id:editor,role:"editor"},{skill,purpose:"retention",dimension:i<6?"application":"transfer",family:skill+"-retention-abandon-"+i,prompt:"Fixture retention retry "+i,options:["A","B","C","D"],correct:0,difficulty:i<6?i%3+1:3,seconds:60,solution:"Fixture de teste: alternativa A é a esperada.",source:"https://example.test",rights:"Fixture de teste"});
    await publishDiagnosticItem(pool,{id:reviewer,role:"reviewer"},item.id);
   }
   const started=await (await post({operation:"start",kind:"retention",task:state.maintenance[2].id})).json();
   assert.equal(started.assessment.progress.total,16);
   assert.equal((await post({operation:"abandon",id:started.assessment.id,revision:String(started.assessment.revision)})).status(),200);
   const retry=(await pool.query("SELECT status,assessment_id FROM learning_maintenance WHERE id=$1",[state.maintenance[2].id])).rows[0];
   assert.deepEqual(retry,{status:"accepted",assessment_id:null});
   assert.equal((await post({operation:"start",kind:"retention",task:state.maintenance[2].id})).status(),409);
   assert.equal((await read()).proficient,true);
   assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.deepEqual(errors,[]);
   if(process.env.ATLAS_BROWSER_EVIDENCE){await mkdir(process.env.ATLAS_BROWSER_EVIDENCE,{recursive:true});await phone.screenshot({path:join(process.env.ATLAS_BROWSER_EVIDENCE,"trilha-mobile.png"),fullPage:true});await desktop.goto(new URL("/trilha",url).href);await desktop.getByText(/Proficiência interna aprovada/).waitFor();await desktop.screenshot({path:join(process.env.ATLAS_BROWSER_EVIDENCE,"trilha-desktop.png"),fullPage:true});}
  }finally{await browser.close();}
 }finally{
  if(server.listening)await new Promise<void>(resolve=>server.close(()=>resolve()));
  if(mailStarted)await new Promise<void>(resolve=>mailServer.close(resolve));
  await pool.query("DELETE FROM student_goal WHERE user_id=ANY($1::uuid[])",[ids]);
  await pool.query("DELETE FROM diagnostic_item WHERE skill_id=ANY($1::uuid[])",[skills]);
  await pool.query("DELETE FROM editorial_action WHERE entry_id IN(SELECT id FROM editorial_entry WHERE skill_id=ANY($1::uuid[]))",[skills]);
  await pool.query("DELETE FROM editorial_block WHERE entry_id IN(SELECT id FROM editorial_entry WHERE skill_id=ANY($1::uuid[]))",[skills]);
  await pool.query("DELETE FROM editorial_revision WHERE entry_id IN(SELECT id FROM editorial_entry WHERE skill_id=ANY($1::uuid[]))",[skills]);
  await pool.query("DELETE FROM editorial_entry WHERE skill_id=ANY($1::uuid[])",[skills]);
  await pool.query("DELETE FROM curriculum_prerequisite WHERE matrix_id=$1",[matrix]);
  await pool.query("DELETE FROM curriculum_matrix_skill WHERE matrix_id=$1",[matrix]);
  await pool.query("DELETE FROM curriculum_matrix WHERE id=$1",[matrix]);
  await pool.query("DELETE FROM curriculum_source WHERE id=$1",[source]);
  await pool.query("DELETE FROM atlas_user WHERE id=ANY($1::uuid[])",[ids]);
  await pool.query("DELETE FROM curriculum_skill WHERE id=ANY($1::uuid[])",[skills]);
  await pool.end();
  for(const [k,v] of Object.entries(priorEnv)){if(v===undefined)delete process.env[k];else process.env[k]=v;}
 }
});
