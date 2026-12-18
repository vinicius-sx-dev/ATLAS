import assert from "node:assert/strict";
import {randomBytes,randomUUID} from "node:crypto";
import {test} from "node:test";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {Client,Pool} from "pg";
import {chromium,devices} from "playwright-core";
import {createAuthServer} from "../../apps/api/http.ts";
import {hashPassword} from "../../apps/api/identity-secrets.ts";
import {draftMatrix,matrixAction} from "../../apps/api/matrix-editorial.ts";
import {saveEditorial,editorialAction} from "../../apps/api/editorial.ts";
import {draftDiagnosticItem,publishDiagnosticItem} from "../../apps/api/diagnostics.ts";
import {itaWrittenFormat} from "../../packages/domain/ita-written-format.ts";
import {mkdir} from "node:fs/promises";
import {join} from "node:path";
const adminUrl=process.env.ATLAS_TEST_DATABASE_URL;
if(!adminUrl)throw new Error("ATLAS_TEST_DATABASE_URL required");
test("ITA mixed Portuguese: shared timer, objective keys hidden, criterion discrepancy, unanimous panel, evidence and privacy",async()=>{
 const db="atlas_mixed_"+randomUUID().replaceAll("-",""),admin=new Client({connectionString:adminUrl}),connection=new URL(adminUrl);
 connection.pathname="/"+db;const url=new URL("http://127.0.0.1"),password="fixture mixed password";
 const [editor,r1,r2,r3,coordinator,student,other]=Array.from({length:7},()=>randomUUID()),skills=[randomUUID(),randomUUID()];
 const author={id:editor,role:"editor"},review={id:r1,role:"reviewer"};
 let pool:Pool|undefined,server:ReturnType<typeof createAuthServer>|undefined;
 await admin.connect();
 try{
  await admin.query("CREATE DATABASE "+db);
  await promisify(execFile)(process.execPath,[new URL("../../packages/db/migrate.ts",import.meta.url).pathname],{env:{...process.env,DATABASE_URL:connection.href}});
  pool=new Pool({connectionString:connection.href});
  await pool.query("INSERT INTO atlas_user(id,email,password_hash,verified_at,role) SELECT id,id::text||'@example.test',$1,now(),role FROM unnest($2::uuid[],$3::text[]) AS t(id,role)",[await hashPassword(password),[editor,r1,r2,r3,coordinator,student,other],["editor","reviewer","reviewer","reviewer","admin","student","student"]]);
  await pool.query("INSERT INTO curriculum_skill(id,code,subject,title) SELECT id,id::text,subject,'Fixture '||subject FROM unnest($1::uuid[],$2::text[]) AS t(id,subject)",[skills,["Português","Redação"]]);
  const m=await draftMatrix(pool,author,{objective:"ITA",edition:"2027",phase:"Segunda fase",source:{url:itaWrittenFormat.source,title:"Fixture estrutural",publisher:"Fixture",edition:"2027 fixture",rights:"Fixture exclusiva de engenharia"},skills:skills.map(id=>({id,locator:"Fixture",prerequisites:[]}))});
  await matrixAction(pool,author,m.id,"submit");await matrixAction(pool,review,m.id,"publish");
  const goal=(await pool.query("INSERT INTO student_goal(user_id,matrix_id,target_date) VALUES($1,$2,'2031-01-01') RETURNING id",[student,m.id])).rows[0].id;
  await pool.query("INSERT INTO student_goal_skill(goal_id,matrix_id,skill_id) SELECT $1,$2,id FROM unnest($3::uuid[]) id",[goal,m.id,skills]);
  const objectives=[];
  for(let i=0;i<15;i++){const d=await draftDiagnosticItem(pool,author,{skill:skills[0],purpose:"institutional_mixed",family:"mixed-fixture-"+i,prompt:"Questão de engenharia "+i,options:["Um","Dois","Três","Quatro","Cinco"],correct:0,difficulty:2,seconds:120,source:"https://example.test",rights:"Fixture exclusivamente técnica",solution:"Explicação de teste para verificar liberação da solução."});await publishDiagnosticItem(pool,review,d.id);objectives.push(d.id);}
  const theme=await saveEditorial(pool,author,{kind:"open_question",purpose:"institutional_written",skill:skills[1],family:"mixed-fixture-essay",title:"Tema de engenharia",blocks:[{kind:"prompt",body:"Apresente uma tese fundamentada."},...["Tema","Tipo","Coerência","Coesão","Norma"].map(body=>({kind:"rubric",body,points:20})),{kind:"reference",body:"Somente teste",url:"https://example.test",rights:"Fixture de engenharia"}]});
  await editorialAction(pool,author,theme.id,theme.revision,"submit");await editorialAction(pool,review,theme.id,theme.revision,"publish");
  const now=new Date("2030-01-01T12:00:00Z");server=createAuthServer(pool,randomBytes(32),url,null,()=>now);
  await new Promise<void>((resolve,reject)=>{server!.once("error",reject);server!.listen(0,"127.0.0.1",resolve);});
  const address=server.address();assert.ok(address&&typeof address!=="string");url.port=String(address.port);
  const browser=await chromium.launch({executablePath:process.env.ATLAS_BROWSER_EXECUTABLE});
  try{
   const [ec,rc,rc2,rc3,cc,sc,mc,oc]=await Promise.all([editor,r1,r2,r3,coordinator,student,student,other].map(async(id,i)=>{
    const ctx=await browser.newContext(i===6?devices["Pixel 7"]:{viewport:{width:1440,height:900}});
    assert.equal((await ctx.request.post(new URL("/api/v1/login",url).href,{headers:{origin:url.origin},form:{email:id+"@example.test",password}})).status(),204);return ctx;
   }));
   const path="/api/v1/editorial/written-exams",ep="/api/v1/written-exams",grades="/api/v1/editorial/written-grades";
   async function post(ctx:typeof ec,path:string,form:URLSearchParams|Record<string,string>){return ctx.request.post(new URL(path,url).href,{headers:{origin:url.origin,"content-type":"application/x-www-form-urlencoded"},data:new URLSearchParams(form).toString()});}
   const form=new URLSearchParams({operation:"draft",matrix:m.id,subject:"Português",title:"Sessão mista fixture",item:theme.id+":"+theme.revision});
   objectives.forEach(v=>form.append("objective",v));const draft=await post(ec,path,form);assert.equal(draft.status(),201,await draft.text());const bid=(await draft.json()).id;
   assert.equal((await post(ec,path,{operation:"publish",id:bid})).status(),403);
   const pub=await post(rc,path,{operation:"publish",id:bid});assert.equal(pub.status(),200,await pub.text());
   const page=await sc.newPage();await page.goto(new URL("/simulados/discursivos",url).href);
   await page.getByRole("article").filter({hasText:"Sessão mista fixture"}).getByRole("button",{name:"Iniciar prova"}).click();
   await page.getByText("0 de 16 respostas salvas").waitFor();const id=new URL(page.url()).searchParams.get("id")!;
   const read=async()=>await (await sc.request.get(new URL(ep+"?id="+id,url).href)).json();
   let live=await read();assert.equal(live.items.length,16);assert.equal(live.attempt.remainingSeconds,14400);assert.equal(live.items[0].correct_index,null);assert.equal(live.items[0].explanation,null);assert.equal(live.items[15].solution,null);
   assert.equal((await oc.request.get(new URL(ep+"?id="+id,url).href)).status(),403);
   await page.getByRole("radio",{name:"A) Um"}).check();await page.getByRole("button",{name:"Salvar resposta"}).click();await page.getByText("1 de 16 respostas salvas").waitFor();
   for(let pos=3;pos<=7;pos++){live=await read();const saved=await post(sc,ep,{operation:"save",id,revision:String(live.attempt.revision),request:randomUUID(),position:String(pos),answer:"0"});assert.equal(saved.status(),200,await saved.text());}
   const phone=await mc.newPage();await phone.goto(new URL("/simulados/discursivos?id="+id,url).href);await phone.getByText("6 de 16 respostas salvas").waitFor();await phone.getByRole("button",{name:"Redação",exact:true}).click();await phone.getByLabel("Redação com título").fill("Título de engenharia\nTexto de engenharia para justificar todas as notas.");await phone.getByRole("button",{name:"Salvar resposta"}).click();await phone.getByText("7 de 16 respostas salvas").waitFor();
   await phone.getByRole("button",{name:"Entregar prova"}).click();await phone.getByRole("button",{name:"Confirmar entrega definitiva"}).click();await phone.getByText("Objetivas: 6/15 · Redação: pendente").waitFor();
   let pending=await read();assert.equal(pending.result.score,null);assert.equal(pending.items[0].correct_index,0);
   const queue=async(ctx:typeof ec)=>await (await ctx.request.get(new URL(grades,url).href)).json();
   assert.equal((await queue(rc)).questions.length,1);
   const marks=(scores:number[])=>JSON.stringify({marks:scores.map((score,i)=>({criterion:i+1,score,rationale:"Justificativa de engenharia "+i,start:0,end:6}))});
   const grade=async(ctx:typeof ec,scores:number[])=>post(ctx,grades,{id,position:"1",marks:marks(scores)});
   // One criterion differs by 2 while total is equal; third grading is compulsory.
   for(const [ctx,scores] of [[rc,[20,0,0,0,0]],[rc2,[0,20,0,0,0]]] as const){const r=await grade(ctx,[...scores]);assert.equal(r.status(),200,await r.text());}
   pending=await read();assert.equal(pending.items[15].correction_state,"third_required");assert.equal(pending.result.essayScore,null);
   assert.equal((await grade(rc3,[20,20,20,20,20])).status(),200);
   pending=await read();assert.equal(pending.items[15].correction_state,"panel_required");assert.equal(pending.result.score,null);
   assert.equal((await queue(rc)).panels.length,1);assert.equal((await queue(cc)).panels[0].canPropose,true);
   const panel={id,position:"1",operation:"propose",version:"1",rationale:"Decisão proposta pelo coordenador da banca de teste.",marks:marks([12,12,12,12,12])};
   assert.equal((await post(rc,grades,panel)).status(),403);
   const proposal=await post(cc,grades,panel);assert.equal(proposal.status(),200,await proposal.text());
   const vote=(ctx:typeof ec,operation:string,version="1")=>post(ctx,grades,{id,position:"1",operation,version,rationale:"Fundamentação do voto do painel de engenharia."});
   assert.equal((await vote(cc,"approve")).status(),403);
   assert.equal((await vote(rc,"approve")).status(),200);
   assert.equal((await vote(rc2,"reject")).status(),200);
   assert.equal((await vote(rc3,"approve")).status(),409);
   const coordinatorPage=await cc.newPage();await coordinatorPage.goto(new URL("/editorial/correcao-discursiva",url).href);
   await coordinatorPage.getByRole("button",{name:"Propor decisão colegiada"}).click();
   for(let i=0;i<5;i++){
    await coordinatorPage.getByLabel("Pontuação",{exact:true}).nth(i).fill("12");
    await coordinatorPage.getByLabel("Justificativa",{exact:true}).nth(i).fill("Justificativa de engenharia "+i);
    await coordinatorPage.locator("#answer").evaluate((e:HTMLTextAreaElement)=>{e.focus();e.setSelectionRange(0,6);});
    await coordinatorPage.getByRole("button",{name:"Usar trecho selecionado na resposta"}).nth(i).click();
   }
   await coordinatorPage.getByLabel("Fundamentação colegiada").fill("Nova proposta do coordenador de engenharia após rejeição.");
   await coordinatorPage.getByRole("button",{name:"Registrar proposta colegiada"}).click();
   await coordinatorPage.getByText("Correção registrada.",{exact:true}).waitFor();
   const reviewerPage=await rc.newPage();await reviewerPage.goto(new URL("/editorial/correcao-discursiva",url).href);
   await reviewerPage.getByRole("button",{name:"Examinar proposta colegiada"}).click();
   await reviewerPage.getByText("Proposta v2 · 6/10").waitFor();
   await reviewerPage.getByLabel("Fundamentação colegiada").fill("Fundamentação do voto de engenharia pelo navegador.");
   await reviewerPage.getByRole("button",{name:"Aprovar proposta colegiada"}).click();
   await reviewerPage.getByText("Voto registrado.",{exact:true}).waitFor();
   const v=await vote(rc2,"approve","2");assert.equal(v.status(),200,await v.text());
   assert.equal((await read()).result.score,null);
   const final=await vote(rc3,"approve","2");assert.equal(final.status(),200,await final.text());
   const done=await read();assert.equal(done.result.score,5);assert.equal(done.result.essayScore,6);assert.equal(done.result.portugueseThreshold,true);
   assert.equal(done.items[15].panel.score,6);
   assert.equal((await pool.query("SELECT count(*)::int n FROM learning_evidence_event WHERE user_id=$1 AND context='institutional_mixed'",[student])).rows[0].n,6);
   assert.equal((await pool.query("SELECT count(*)::int n FROM learning_evidence_event WHERE user_id=$1 AND context='institutional_essay'",[student])).rows[0].n,1);
   await phone.getByRole("button",{name:"Atualizar correção"}).click();await phone.getByText("Nota orientativa: 5/10").waitFor();assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await page.goto(new URL("/simulados/discursivos",url).href);await page.getByRole("heading",{name:"Resultado orientativo das fases"}).waitFor();
   await page.getByText("Português: 5/10",{exact:true}).waitFor();await page.getByText("Média das fases: Pendente",{exact:true}).waitFor();
   const aggregate=await (await sc.request.get(new URL(ep+"?goal="+goal,url).href)).json();assert.equal(aggregate.phaseSummary.firstPhaseAttempt,null);assert.equal(aggregate.phaseSummary.indicativeOverall,null);assert.equal(aggregate.phaseSummary.secondComplete,false);
   if(process.env.ATLAS_BROWSER_EVIDENCE){await mkdir(process.env.ATLAS_BROWSER_EVIDENCE,{recursive:true});await phone.screenshot({path:join(process.env.ATLAS_BROWSER_EVIDENCE,"ita-mixed-mobile.png"),fullPage:true});}
   await pool.query("DELETE FROM atlas_user WHERE id=$1",[student]);assert.equal((await pool.query("SELECT count(*)::int n FROM written_essay_panel_vote")).rows[0].n,0);
   console.log(JSON.stringify({event:"ita_mixed_e2e",fixture:true,questions:15,essay:1,seconds:14400,objectiveCorrect:6,essayScore:6,score:5,committee:4,committeeBrowser:true,aggregateBrowser:true,objectiveEvidence:6,essayEvidence:1,desktop:true,mobile:true}));
  }finally{await browser.close();}
 }finally{if(server)await new Promise<void>(resolve=>{server!.close(()=>resolve());server!.closeAllConnections();});await pool?.end();await admin.query("DROP DATABASE IF EXISTS "+db);await admin.end();}
});
