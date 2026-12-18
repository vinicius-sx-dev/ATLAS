import assert from "node:assert/strict";
import {test} from "node:test";
import {randomBytes,randomUUID} from "node:crypto";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {Client,Pool} from "pg";
import {chromium,devices} from "playwright-core";
import {createAuthServer} from "../../apps/api/http.ts";
import {hashPassword} from "../../apps/api/identity-secrets.ts";
import {seedHistorical} from "../../packages/db/seed-historical.ts";
import {contentAudit} from "../../packages/db/content-audit.ts";
import {mkdir} from "node:fs/promises";
import {join} from "node:path";
const adminUrl=process.env.ATLAS_TEST_DATABASE_URL;
if(!adminUrl)throw new Error("ATLAS_TEST_DATABASE_URL required");
test("historical catalog independent review, official full links, mobile display and distinct rights counts",async()=>{
 const db="atlas_history_"+randomUUID().replaceAll("-",""),admin=new Client({connectionString:adminUrl}),connection=new URL(adminUrl);connection.pathname="/"+db;
 const url=new URL("http://127.0.0.1"),password="historical fixture password";
 const [editor,reviewer,student]=Array.from({length:3},()=>randomUUID());
 let pool:Pool|undefined,server:ReturnType<typeof createAuthServer>|undefined;
 await admin.connect();try{
  await admin.query("CREATE DATABASE "+db);
  await promisify(execFile)(process.execPath,[new URL("../../packages/db/migrate.ts",import.meta.url).pathname],{env:{...process.env,DATABASE_URL:connection.href}});
  pool=new Pool({connectionString:connection.href});
  await pool.query("INSERT INTO atlas_user(id,email,password_hash,verified_at,role) SELECT id,id::text||'@example.test',$1,now(),role FROM unnest($2::uuid[],$3::text[]) AS t(id,role)",[await hashPassword(password),[editor,reviewer,student],["editor","reviewer","student"]]);
  await seedHistorical(pool,editor+"@example.test");
  server=createAuthServer(pool,randomBytes(32),url,null);
  await new Promise<void>((resolve,reject)=>{server!.once("error",reject);server!.listen(0,"127.0.0.1",resolve);});const address=server.address();assert.ok(address&&typeof address!=="string");url.port=String(address.port);
  const browser=await chromium.launch({executablePath:process.env.ATLAS_BROWSER_EXECUTABLE});
  try{
   const [ec,rc,sc]=await Promise.all([editor,reviewer,student].map(async(id,i)=>{
    const ctx=await browser.newContext(i===2?devices["Pixel 7"]:{viewport:{width:1440,height:900}});
    assert.equal((await ctx.request.post(new URL("/api/v1/login",url).href,{headers:{origin:url.origin},form:{email:id+"@example.test",password}})).status(),204);return ctx;
   }));
   const ep="/api/v1/editorial/historical-exams",id=(await pool.query("SELECT id FROM historical_exam WHERE edition='2025'")).rows[0].id;
   const phone=await sc.newPage();const errors:string[]=[];phone.on("pageerror",e=>errors.push(e.message));await phone.goto(new URL("/provas-anteriores",url).href);
   await phone.getByText("Nenhuma prova histórica disponível.").waitFor();
   assert.equal((await sc.request.get(new URL(ep,url).href)).status(),403);
   assert.equal((await ec.request.post(new URL(ep,url).href,{headers:{origin:url.origin},form:{operation:"publish",id}})).status(),403);
   const staff=await rc.newPage();staff.on("pageerror",e=>errors.push(e.message));await staff.goto(new URL("/editorial/provas-anteriores",url).href);
   const item=staff.locator("article").filter({hasText:"ITA · 2025 · Primeira fase"});
   await item.getByRole("button",{name:"Publicar após revisão independente"}).click();
   await staff.getByText("Alteração registrada.").waitFor();
   await phone.reload();await phone.getByRole("heading",{name:"ITA · 2025 · Primeira fase"}).waitFor();
   assert.equal(await phone.getByRole("link",{name:"Caderno completo"}).getAttribute("href"),"https://www.vestibular.ita.br/provas/2025_fase1.pdf");
   assert.equal(await phone.getByRole("link",{name:"Gabarito oficial"}).getAttribute("href"),"https://www.vestibular.ita.br/provas/gabarito_2025.pdf");
   await phone.getByText("Somente link — não há autorização registrada para reprodução.").waitFor();
   assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
   const audit=await contentAudit(pool);assert.equal(audit.historicalLinked,1);assert.equal(audit.metrics.find(m=>m.metric==="authorized_historical_exams")?.actual,0);
   await assert.rejects(pool.query("UPDATE historical_exam SET rights_mode='licensed' WHERE id=$1",[id]),/immutable/);
   if(process.env.ATLAS_BROWSER_EVIDENCE){await mkdir(process.env.ATLAS_BROWSER_EVIDENCE,{recursive:true});await phone.screenshot({path:join(process.env.ATLAS_BROWSER_EVIDENCE,"historical-catalog-mobile.png"),fullPage:true});}
   await item.getByRole("button",{name:"Retirar versão"}).click();await item.getByText(/Retirado/).waitFor();
   await phone.reload();await phone.getByText("Nenhuma prova histórica disponível.").waitFor();
   assert.notEqual((await contentAudit(pool)).snapshotSha256,audit.snapshotSha256);
   console.log(JSON.stringify({event:"historical_catalog",fixtureDatabase:true,officialLink:true,linked:1,authorized:0,retired:true}));
  }finally{await browser.close();}
 }finally{if(server)await new Promise<void>(resolve=>{server!.close(()=>resolve());server!.closeAllConnections();});await pool?.end();await admin.query("DROP DATABASE IF EXISTS "+db);await admin.end();}
});
