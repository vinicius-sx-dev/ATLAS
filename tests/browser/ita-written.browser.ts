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
import {expireWrittenExams} from "../../apps/api/written-exams.ts";
import {itaWrittenFormat} from "../../packages/domain/ita-written-format.ts";
import {mkdir} from "node:fs/promises";
import {join} from "node:path";
const adminUrl=process.env.ATLAS_TEST_DATABASE_URL;
if(!adminUrl)throw new Error("ATLAS_TEST_DATABASE_URL required");
test("ITA written: timed 10-question form, mobile persistence, blind grading, third reviewer and ledger",async()=>{
 const db="atlas_written_"+randomUUID().replaceAll("-",""),admin=new Client({connectionString:adminUrl}),connection=new URL(adminUrl);
 connection.pathname="/"+db;const url=new URL("http://127.0.0.1"),password="fixture written password";
 const [editor,r1,r2,r3,student,other]=Array.from({length:6},()=>randomUUID()),skills=[randomUUID(),randomUUID()];
 const author={id:editor,role:"editor"},review={id:r1,role:"reviewer"};
 let pool:Pool|undefined,server:ReturnType<typeof createAuthServer>|undefined;
 await admin.connect();
 try{
  await admin.query("CREATE DATABASE "+db);
  await promisify(execFile)(process.execPath,[new URL("../../packages/db/migrate.ts",import.meta.url).pathname],{env:{...process.env,DATABASE_URL:connection.href}});
  pool=new Pool({connectionString:connection.href});
  await pool.query("INSERT INTO atlas_user(id,email,password_hash,verified_at,role) SELECT id,id::text||'@example.test',$1,now(),role FROM unnest($2::uuid[],$3::text[]) AS t(id,role)",[await hashPassword(password),[editor,r1,r2,r3,student,other],["editor","reviewer","reviewer","reviewer","student","student"]]);
  await pool.query("INSERT INTO curriculum_skill(id,code,subject,title) SELECT id,id::text,subject,'Fixture '||subject FROM unnest($1::uuid[],$2::text[]) AS t(id,subject)",[skills,["Matemática","Física"]]);
  const m=await draftMatrix(pool,author,{objective:"ITA",edition:"2027",phase:"Segunda fase",source:{url:itaWrittenFormat.source,title:"Fixture estrutural",publisher:"Fixture",edition:"2027 fixture",rights:"Fixture exclusiva de engenharia"},skills:skills.map(id=>({id,locator:"Fixture",prerequisites:[]}))});
  await matrixAction(pool,author,m.id,"submit");await matrixAction(pool,review,m.id,"publish");
  const goal=(await pool.query("INSERT INTO student_goal(user_id,matrix_id,target_date) VALUES($1,$2,'2031-01-01') RETURNING id",[student,m.id])).rows[0].id;
  await pool.query("INSERT INTO student_goal_skill(goal_id,matrix_id,skill_id) SELECT $1,$2,id FROM unnest($3::uuid[]) id",[goal,m.id,skills]);
  const items:string[][]=[[],[]];
  for(const [j,skill] of skills.entries())for(let i=0;i<10;i++){
   const item=await saveEditorial(pool,author,{kind:"open_question",purpose:"institutional_written",skill,family:"fixture-written-"+j+"-"+i,title:"Fixture "+j+" — "+i,blocks:[{kind:"prompt",body:"Enunciado de teste "+i},{kind:"rubric",body:"Critério estrutural para validar notas",points:100},{kind:"reference",body:"Somente teste",url:"https://example.test",rights:"Fixture de engenharia"}]});
   await editorialAction(pool,author,item.id,item.revision,"submit");await editorialAction(pool,review,item.id,item.revision,"publish");items[j].push(item.id+":1");
  }
  let now=new Date("2030-01-01T12:00:00Z");
  server=createAuthServer(pool,randomBytes(32),url,null,()=>now);
  await new Promise<void>((resolve,reject)=>{server!.once("error",reject);server!.listen(0,"127.0.0.1",resolve);});
  const address=server.address();assert.ok(address&&typeof address!=="string");url.port=String(address.port);
  const browser=await chromium.launch({executablePath:process.env.ATLAS_BROWSER_EXECUTABLE});
  try{
   const [ec,rc,rc2,rc3,sc,mc,oc]=await Promise.all([editor,r1,r2,r3,student,student,other].map(async(id,i)=>{
    const ctx=await browser.newContext(i===5?devices["Pixel 7"]:{viewport:{width:1440,height:900}});
    assert.equal((await ctx.request.post(new URL("/api/v1/login",url).href,{headers:{origin:url.origin},form:{email:id+"@example.test",password}})).status(),204);return ctx;
   }));
   const path="/api/v1/editorial/written-exams",ep="/api/v1/written-exams",grades="/api/v1/editorial/written-grades";
   async function post(ctx:typeof ec,path:string,form:URLSearchParams|Record<string,string>){return ctx.request.post(new URL(path,url).href,{headers:{origin:url.origin,"content-type":"application/x-www-form-urlencoded"},data:new URLSearchParams(form).toString()});}
   const [math,physics]=await Promise.all(["Matemática","Física"].map(async(subject,j)=>{
    const f=new URLSearchParams({operation:"draft",matrix:m.id,subject,title:"Sessão "+subject});items[j].forEach(v=>f.append("item",v));const res=await post(ec,path,f);assert.equal(res.status(),201,await res.text());return (await res.json()).id as string;
   }));
   assert.equal((await post(ec,path,{operation:"publish",id:math})).status(),403);
   const reviewerPage=await rc.newPage();await reviewerPage.goto(new URL("/editorial/simulados-discursivos",url).href);
   await reviewerPage.getByRole("button",{name:"Publicar após revisão"}).first().click();await reviewerPage.getByText("Operação concluída.").waitFor();
   const published=await pool.query("SELECT id FROM written_exam_blueprint WHERE published_at IS NULL");
   assert.equal(published.rowCount,1);assert.equal((await post(rc,path,{operation:"publish",id:published.rows[0].id})).status(),200);
   const page=await sc.newPage(),errors:string[]=[];page.on("pageerror",e=>errors.push(e.message));await page.goto(new URL("/simulados/discursivos",url).href);
   await page.getByRole("article").filter({hasText:"Sessão Matemática"}).getByRole("button",{name:"Iniciar prova"}).click();
   await page.getByText("0 de 10 respostas salvas").waitFor();const id=new URL(page.url()).searchParams.get("id")!;
   const read=async()=>await (await sc.request.get(new URL(ep+"?id="+id,url).href)).json();
   const live=await read();assert.equal(live.items.length,10);assert.equal(live.attempt.remainingSeconds,14400);assert.equal(live.result,null);assert.ok(live.items.every((x:any)=>x.feedback===null&&x.solution===null&&x.score===null));
   assert.equal((await oc.request.get(new URL(ep+"?id="+id,url).href)).status(),403);
   const pinned=items[0][0].split(":")[0];
   const staffResponse=await rc.request.get(new URL("/api/v1/editorial?id="+pinned+"&revision=1",url).href);assert.equal(staffResponse.status(),200);
   assert.equal((await staffResponse.json()).entry.revision,1);
   assert.equal((await sc.request.get(new URL("/api/v1/materials?id="+pinned,url).href)).status(),404);
   assert.equal((await sc.request.get(new URL("/api/v1/materials?id="+pinned+"&revision=1",url).href)).status(),400);
   assert.equal((await post(sc,"/api/v1/diagnostic",{goal,operation:"start"})).status(),409);
   await page.getByLabel("Resolução e cálculos").fill("Resposta estrutural A");await page.getByRole("button",{name:"Salvar resposta"}).click();await page.getByText("1 de 10 respostas salvas").waitFor();
   const phone=await mc.newPage();phone.on("pageerror",e=>errors.push(e.message));await phone.goto(new URL("/simulados/discursivos?id="+id,url).href);await phone.getByText("1 de 10 respostas salvas").waitFor();
   await phone.getByRole("button",{name:"Questão 2",exact:true}).click();await phone.getByLabel("Resolução e cálculos").fill("Resposta estrutural B");await phone.getByRole("button",{name:"Salvar resposta"}).click();await phone.getByText("2 de 10 respostas salvas").waitFor();
   assert.equal((await post(sc,ep,{operation:"save",id,revision:"1",request:randomUUID(),position:"1",answer:"stale"})).status(),409);
   assert.equal((await post(sc,ep,{operation:"start",goal,blueprint:physics,request:randomUUID()})).status(),409);
   await phone.getByRole("button",{name:"Entregar prova"}).click();await phone.getByRole("button",{name:"Confirmar entrega definitiva"}).click();await phone.getByText("Correção humana ainda em andamento. Nota indisponível.").waitFor();
   const queue=async(ctx:typeof ec)=>await (await ctx.request.get(new URL(grades,url).href)).json();
   const before=await queue(rc);assert.equal(before.questions.length,2);assert.ok(before.questions.every((q:any)=>!Object.hasOwn(q,"user_id")&&!Object.hasOwn(q,"score")));
   const grade=async(ctx:typeof ec,position:number,score:number)=>post(ctx,grades,{id,position:String(position),marks:JSON.stringify({marks:[{criterion:1,score,rationale:"Justificativa de fixture",start:0,end:8}]})});
   const reviewPage=await rc.newPage();await reviewPage.goto(new URL("/editorial/correcao-discursiva",url).href);await reviewPage.getByRole("button",{name:"Corrigir questão 1"}).click();
   await reviewPage.getByLabel("Pontuação").fill("80");await reviewPage.getByLabel("Justificativa").fill("Justificativa de fixture");await reviewPage.locator("#answer").evaluate((el:HTMLTextAreaElement)=>el.setSelectionRange(0,8));await reviewPage.getByRole("button",{name:"Usar trecho selecionado na resposta"}).click();await reviewPage.getByRole("button",{name:"Registrar correção definitiva"}).click();await reviewPage.getByText("Correção registrada.").waitFor();
   assert.equal((await grade(rc,1,80)).status(),409);
   for(const [ctx,pos,score] of [[rc2,1,90],[rc,2,40],[rc2,2,90]] as const){const r=await grade(ctx,pos,score);assert.equal(r.status(),200,await r.text());}
   assert.equal((await read()).result.score,null);assert.equal((await read()).items[1].correction_state,"third_required");
   assert.equal((await grade(rc3,2,80)).status(),200);const done=await read();assert.equal(done.result.score,1.7);assert.equal(done.result.blank,8);assert.equal(done.items[0].score,8.5);assert.equal(done.items[1].score,8.5);assert.ok(done.items[0].solution.some((x:any)=>x.kind==="rubric"));
   assert.equal((await pool.query("SELECT count(*)::int n FROM learning_evidence_event WHERE user_id=$1 AND context='institutional_written'",[student])).rows[0].n,2);
   await phone.getByRole("button",{name:"Atualizar correção"}).click();await phone.getByText("Nota orientativa: 1,7/10").waitFor();assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
   if(process.env.ATLAS_BROWSER_EVIDENCE){await mkdir(process.env.ATLAS_BROWSER_EVIDENCE,{recursive:true});await phone.screenshot({path:join(process.env.ATLAS_BROWSER_EVIDENCE,"ita-written-mobile.png"),fullPage:true});}
   const second=await post(sc,ep,{operation:"start",goal,blueprint:physics,request:randomUUID()});assert.equal(second.status(),200,await second.text());const secondId=(await second.json()).attempt.id;
   now=new Date(+now+14400001);await expireWrittenExams(pool,now);const expired=await (await sc.request.get(new URL(ep+"?id="+secondId,url).href)).json();assert.equal(expired.result.score,0);assert.equal(expired.result.blank,10);assert.equal(expired.attempt.status,"expired");
   await assert.rejects(pool.query("DELETE FROM written_exam_grade WHERE attempt_id=$1",[id]),/immutable/);
   await pool.query("DELETE FROM atlas_user WHERE id=$1",[student]);assert.equal((await pool.query("SELECT count(*)::int n FROM written_exam_grade")).rows[0].n,0);
   console.log(JSON.stringify({event:"ita_written_e2e",fixture:true,questions:10,seconds:14400,score:done.result.score,blank:8,corrections:5,evidence:2,expired:"10 blanks",desktop:true,mobile:true}));
  }finally{await browser.close();}
 }finally{if(server)await new Promise<void>(resolve=>{server!.close(()=>resolve());server!.closeAllConnections();});await pool?.end();await admin.query("DROP DATABASE IF EXISTS "+db);await admin.end();}
});
