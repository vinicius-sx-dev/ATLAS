import assert from "node:assert/strict";
import {randomBytes,randomUUID} from "node:crypto";
import {test} from "node:test";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {Client,Pool} from "pg";
import {chromium,devices} from "playwright-core";
import {createAuthServer} from "../../apps/api/http.ts";
import {hashPassword} from "../../apps/api/identity-secrets.ts";
import {matrixAction} from "../../apps/api/matrix-editorial.ts";
import {publishDiagnosticItem} from "../../apps/api/diagnostics.ts";
import {blueprintAction} from "../../apps/api/exams.ts";
import {seedCurriculum} from "../../packages/db/seed-curriculum.ts";
import {seedObjectives} from "../../packages/db/seed-objectives.ts";
import {seedExams} from "../../packages/db/seed-exams.ts";
import {mkdir} from "node:fs/promises";
import {join} from "node:path";
const adminUrl=process.env.ATLAS_TEST_DATABASE_URL;
if(!adminUrl)throw new Error("ATLAS_TEST_DATABASE_URL required");
test("authored 90-item ENEM second day: editorial gate, desktop/mobile persisted attempt",async()=>{
 const db="atlas_enem_"+randomUUID().replaceAll("-",""),admin=new Client({connectionString:adminUrl}),connection=new URL(adminUrl);
 connection.pathname="/"+db;
 const url=new URL("http://127.0.0.1"),password="fixture browser password";
 const [editor,reviewer,student]=Array.from({length:3},()=>randomUUID());
 let pool:Pool|undefined,server:ReturnType<typeof createAuthServer>|undefined;
 await admin.connect();
 try{
  await admin.query("CREATE DATABASE "+db);
  await promisify(execFile)(process.execPath,[new URL("../../packages/db/migrate.ts",import.meta.url).pathname],{env:{...process.env,DATABASE_URL:connection.href}});
  pool=new Pool({connectionString:connection.href});
  await pool.query("INSERT INTO atlas_user(id,email,password_hash,verified_at,role) SELECT id,id::text||'@example.test',$1,now(),role FROM unnest($2::uuid[],$3::text[]) AS t(id,role)",[await hashPassword(password),[editor,reviewer,student],["editor","reviewer","student"]]);
  await seedCurriculum(pool,editor+"@example.test");await seedObjectives(pool,editor+"@example.test");await seedExams(pool,editor+"@example.test");
  const {rows:[matrix]}=await pool.query("SELECT id FROM curriculum_matrix WHERE objective='ENEM' AND edition='2026'");
  const {rows:[blueprint]}=await pool.query("SELECT id FROM exam_blueprint WHERE format_policy='enem-2026-day2'");
  const owner={id:editor,role:"editor"},review={id:reviewer,role:"reviewer"};
  await matrixAction(pool,owner,matrix.id,"submit");await matrixAction(pool,review,matrix.id,"publish");
  await assert.rejects(blueprintAction(pool,review,blueprint.id,"publish"));
  const {rows:items}=await pool.query("SELECT id FROM diagnostic_item WHERE family LIKE 'enem-day2-%'");
  assert.equal(items.length,90);for(const item of items)await publishDiagnosticItem(pool,review,item.id);
  await blueprintAction(pool,review,blueprint.id,"publish");
  const goal=(await pool.query("INSERT INTO student_goal(user_id,matrix_id,target_date) VALUES($1,$2,'2031-01-01') RETURNING id",[student,matrix.id])).rows[0].id;
  await pool.query("INSERT INTO student_goal_skill(goal_id,matrix_id,skill_id) SELECT $1,$2,skill_id FROM curriculum_matrix_skill WHERE matrix_id=$2",[goal,matrix.id]);
  server=createAuthServer(pool,randomBytes(32),url,null,()=>new Date("2030-01-01T12:00:00Z"));
  await new Promise<void>((resolve,reject)=>{server!.once("error",reject);server!.listen(0,"127.0.0.1",resolve);});
  const address=server.address();assert.ok(address&&typeof address!=="string");url.port=String(address.port);
  const browser=await chromium.launch({executablePath:process.env.ATLAS_BROWSER_EXECUTABLE});
  try{
   const [desktop,mobile]=await Promise.all([false,true].map(async phone=>{
    const ctx=await browser.newContext(phone?devices["Pixel 7"]:{viewport:{width:1440,height:900}});
    assert.equal((await ctx.request.post(new URL("/api/v1/login",url).href,{headers:{origin:url.origin},form:{email:student+"@example.test",password}})).status(),204);return ctx;
   }));
   const page=await desktop.newPage(),errors:string[]=[];page.on("pageerror",e=>errors.push(e.message));await page.goto(new URL("/simulados",url).href);
   await page.getByRole("button",{name:"Iniciar simulado"}).click();await page.getByText("0 de 90 respondidas").waitFor();
   const id=new URL(page.url()).searchParams.get("id")!;
   const read=async()=>await (await desktop.request.get(new URL("/api/v1/exams?id="+id,url).href)).json();
   const live=await read();assert.equal(live.items.length,90);assert.equal(live.result,null);assert.ok(live.items.every((i:any)=>i.correct_index===null&&i.options.length===5));
   await page.getByRole("radio").first().check();await page.getByText("1 de 90 respondidas").waitFor();
   const phone=await mobile.newPage();phone.on("pageerror",e=>errors.push(e.message));await phone.goto(new URL("/simulados?id="+id,url).href);
   await phone.getByText("1 de 90 respondidas").waitFor();await phone.getByRole("button",{name:"Questão 46, em branco",exact:true}).click();
   await phone.getByRole("radio").first().check();await phone.getByText("2 de 90 respondidas").waitFor();
   await phone.getByRole("button",{name:"Entregar prova",exact:true}).click();await phone.getByRole("button",{name:"Confirmar entrega definitiva"}).click();
   await phone.getByText(/Ciências da Natureza: .*\/45 acertos/).waitFor();
   const done=await read();assert.equal(done.result.blank,88);assert.equal(done.result.institutional.itaIndicativeMean,null);assert.ok(done.result.institutional.complete);assert.deepEqual(done.result.institutional.sections.map((s:any)=>[s.subject,s.total]),[["Ciências da Natureza",45],["Matemática",45]]);
   assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
   if(process.env.ATLAS_BROWSER_EVIDENCE){await mkdir(process.env.ATLAS_BROWSER_EVIDENCE,{recursive:true});await phone.screenshot({path:join(process.env.ATLAS_BROWSER_EVIDENCE,"authored-enem-mobile.png"),fullPage:true});}
   console.log(JSON.stringify({event:"authored_enem_browser",fixtureDatabase:true,questions:90,sections:done.result.institutional.sections,blank:88,productionPublications:0}));
  }finally{await browser.close();}
 }finally{if(server)await new Promise<void>(resolve=>{server!.close(()=>resolve());server!.closeAllConnections();});await pool?.end();await admin.query("DROP DATABASE IF EXISTS "+db);await admin.end();}
});
