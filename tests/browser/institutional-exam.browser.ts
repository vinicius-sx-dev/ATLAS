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
import {draftDiagnosticItem,publishDiagnosticItem} from "../../apps/api/diagnostics.ts";
import {institutionalObjectiveFormats} from "../../packages/domain/institutional-exam.ts";
import {contentAudit} from "../../packages/db/content-audit.ts";
import {mkdir} from "node:fs/promises";
import {join} from "node:path";
const adminUrl=process.env.ATLAS_TEST_DATABASE_URL;
if(!adminUrl)throw new Error("ATLAS_TEST_DATABASE_URL required");
test("complete ITA objective format: source, independent review, strict 48-item quotas and mobile result",async()=>{
 const db="atlas_full_"+randomUUID().replaceAll("-",""),admin=new Client({connectionString:adminUrl}),connection=new URL(adminUrl);
 connection.pathname="/"+db;
 const url=new URL("http://127.0.0.1"),password="fixture exam password";
 const [editor,reviewer,student]=Array.from({length:3},()=>randomUUID()),subjects=["Matemática","Física","Química","Inglês"];
 const ids=subjects.map(()=>randomUUID()),policy=institutionalObjectiveFormats["ita-2027-phase1"];
 const author={id:editor,role:"editor"},review={id:reviewer,role:"reviewer"};
 let pool:Pool|undefined,server:ReturnType<typeof createAuthServer>|undefined;
 await admin.connect();
 try{
  await admin.query("CREATE DATABASE "+db);
  await promisify(execFile)(process.execPath,[new URL("../../packages/db/migrate.ts",import.meta.url).pathname],{env:{...process.env,DATABASE_URL:connection.href}});
  pool=new Pool({connectionString:connection.href});
  await pool.query("INSERT INTO atlas_user(id,email,password_hash,verified_at,role) SELECT id,id::text||'@example.test',$1,now(),role FROM unnest($2::uuid[],$3::text[]) AS t(id,role)",[await hashPassword(password),[editor,reviewer,student],["editor","reviewer","student"]]);
  await pool.query("INSERT INTO curriculum_skill(id,code,subject,title) SELECT id,id::text,subject,'Fixture '||subject FROM unnest($1::uuid[],$2::text[]) AS t(id,subject)",[ids,subjects]);
  const m=await draftMatrix(pool,author,{objective:policy.objective,edition:policy.edition,phase:policy.phase,source:{url:policy.source,title:"Fixture estrutural — edital",publisher:"Fixture",edition:"2027 fixture",rights:"Fixture exclusiva de engenharia"},skills:ids.map(id=>({id,locator:"Fixture",prerequisites:[]}))});
  await matrixAction(pool,author,m.id,"submit");await matrixAction(pool,review,m.id,"publish");
  const goal=(await pool.query("INSERT INTO student_goal(user_id,matrix_id,target_date) VALUES($1,$2,'2031-01-01') RETURNING id",[student,m.id])).rows[0].id;
  await pool.query("INSERT INTO student_goal_skill(goal_id,matrix_id,skill_id) SELECT $1,$2,id FROM unnest($3::uuid[]) id",[goal,m.id,ids]);
  for(const skill of ids)for(let i=0;i<12;i++){
   const item=await draftDiagnosticItem(pool,author,{skill,purpose:"simulation",family:skill+"-"+i,prompt:"Fixture exclusivo "+skill+" "+i,options:["A","B","C","D","E"],correct:4,difficulty:2,seconds:90,source:"https://example.test",rights:"Fixture de engenharia",solution:"Solução artificial exclusivamente para teste de estrutura."});
   await publishDiagnosticItem(pool,review,item.id);
  }
  server=createAuthServer(pool,randomBytes(32),url,null,()=>new Date("2030-01-01T12:00:00Z"));
  await new Promise<void>((resolve,reject)=>{server!.once("error",reject);server!.listen(0,"127.0.0.1",resolve);});
  const address=server.address();assert.ok(address&&typeof address!=="string");url.port=String(address.port);
  const browser=await chromium.launch({executablePath:process.env.ATLAS_BROWSER_EXECUTABLE});
  try{
   const [ec,rc,sc,mc]=await Promise.all([editor,reviewer,student,student].map(async(id,i)=>{
    const ctx=await browser.newContext(i===3?devices["Pixel 7"]:{viewport:{width:1440,height:900}});
    assert.equal((await ctx.request.post(new URL("/api/v1/login",url).href,{headers:{origin:url.origin},form:{email:id+"@example.test",password}})).status(),204);return ctx;
   }));
   const path="/api/v1/editorial/exams",form=new URLSearchParams({operation:"draft",matrix:m.id,title:"ITA 2027 fixture estrutural",kind:"institutional_full_objective",formatPolicy:"ita-2027-phase1",minutes:"300",optionCount:"5",source:policy.source,rights:"Fixture exclusivamente de teste",scope:"Estrutura real, questões artificiais apenas para teste E2E."});
   for(const id of ids){form.append("skill",id);form.append("difficulty","2");form.append("quantity","12");}
   const draft=async(f:URLSearchParams)=>ec.request.post(new URL(path,url).href,{headers:{origin:url.origin,"content-type":"application/x-www-form-urlencoded"},data:f.toString()});
   const bad=new URLSearchParams(form);bad.set("minutes","299");assert.equal((await draft(bad)).status(),409);
   const bad2=new URLSearchParams(form);bad2.delete("quantity");["13","11","12","12"].forEach(q=>bad2.append("quantity",q));assert.equal((await draft(bad2)).status(),409);
   const bad3=new URLSearchParams(form);bad3.set("source","https://example.test");assert.equal((await draft(bad3)).status(),400);
   const edit=await ec.newPage();await edit.goto(new URL("/editorial/simulados",url).href);
   await edit.getByLabel("Categoria").selectOption("institutional_full_objective");await edit.getByLabel("Formato e edição verificados").selectOption("ita-2027-phase1");
   await edit.getByText(/Matemática: 12.*Inglês: 12/).waitFor();assert.equal(await edit.getByLabel("Duração em minutos").inputValue(),"300");
   const valid=await draft(form);assert.equal(valid.status(),201,await valid.text());const {id}=await valid.json();
   // DB guard cannot be bypassed via direct SQL even before publishing.
   await pool.query("UPDATE exam_blueprint_quota SET quantity=11 WHERE blueprint_id=$1 AND skill_id=$2",[id,ids[0]]);
   await assert.rejects(pool.query("UPDATE exam_blueprint SET published_at=now(),reviewer_id=$2 WHERE id=$1",[id,reviewer]),/Institutional quota mismatch/);
   await pool.query("UPDATE exam_blueprint_quota SET quantity=12 WHERE blueprint_id=$1 AND skill_id=$2",[id,ids[0]]);
   const rpage=await rc.newPage();await rpage.goto(new URL("/editorial/simulados",url).href);
   await rpage.getByRole("button",{name:"Publicar após revisão independente"}).click();await rpage.getByText("Alteração registrada.").waitFor();
   assert.equal((await contentAudit(pool)).metrics.find(m=>m.metric==="verified_exam_blueprints")?.actual,0);
   const page=await sc.newPage();const errors:string[]=[];page.on("pageerror",e=>errors.push(e.message));await page.goto(new URL("/simulados",url).href);
   await page.getByRole("button",{name:"Iniciar simulado"}).click();await page.getByText("0 de 48 respondidas").waitFor();
   const attempt=new URL(page.url()).searchParams.get("id")!;
   const read=async()=>await (await sc.request.get(new URL("/api/v1/exams?id="+attempt,url).href)).json();
   const live=await read();assert.equal(live.items.length,48);assert.equal(live.result,null);assert.ok(live.items.every((i:any)=>i.correct_index===null&&i.options.length===5));
   assert.deepEqual(live.items.map((i:any)=>i.subject),subjects.flatMap(s=>Array(12).fill(s)));
   await page.getByRole("radio",{name:"E. E",exact:true}).check();await page.getByText("1 de 48 respondidas").waitFor();
   const phone=await mc.newPage();phone.on("pageerror",e=>errors.push(e.message));await phone.goto(new URL("/simulados?id="+attempt,url).href);
   await phone.getByText("1 de 48 respondidas").waitFor();await phone.getByRole("button",{name:"Questão 37, em branco",exact:true}).click();
   await phone.getByRole("radio",{name:"E. E",exact:true}).check();await phone.getByText("2 de 48 respondidas").waitFor();
   await phone.getByRole("button",{name:"Entregar prova",exact:true}).click();await phone.getByRole("button",{name:"Confirmar entrega definitiva"}).click();
   await phone.getByText("Inglês: 1/12 acertos · 11 em branco",{exact:true}).waitFor();
   const done=await read();assert.equal(done.result.correct,2);assert.equal(done.result.blank,46);assert.equal(done.result.institutional.itaIndicativeMean,10/36);assert.ok(done.result.institutional.complete);
   assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
   if(process.env.ATLAS_BROWSER_EVIDENCE){await mkdir(process.env.ATLAS_BROWSER_EVIDENCE,{recursive:true});await phone.screenshot({path:join(process.env.ATLAS_BROWSER_EVIDENCE,"institutional-ita-mobile.png"),fullPage:true});}
   console.log(JSON.stringify({event:"institutional_format_e2e",fixture:true,questions:48,sections:done.result.institutional.sections,mean:done.result.institutional.itaIndicativeMean,blank:46}));
  }finally{await browser.close();}
 }finally{if(server)await new Promise<void>(resolve=>{server!.close(()=>resolve());server!.closeAllConnections();});await pool?.end();await admin.query("DROP DATABASE IF EXISTS "+db);await admin.end();}
});
