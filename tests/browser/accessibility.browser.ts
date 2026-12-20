import assert from "node:assert/strict";
import {randomBytes,randomUUID} from "node:crypto";
import {test} from "node:test";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {Client,Pool} from "pg";
import {chromium,devices,type Page} from "playwright-core";
import axe from "axe-core";
import {createAuthServer} from "../../apps/api/http.ts";
import {hashPassword} from "../../apps/api/identity-secrets.ts";
import {saveEditorial,editorialAction} from "../../apps/api/editorial.ts";
const connectionString=process.env.ATLAS_TEST_DATABASE_URL;if(!connectionString)throw new Error("ATLAS_TEST_DATABASE_URL required");
test("WCAG automated checks of authenticated student/editorial routes at desktop and mobile widths",async()=>{
 const admin=new Client({connectionString}),db="atlas_a11y_"+randomUUID().replaceAll("-",""),connection=new URL(connectionString);connection.pathname="/"+db;
 let pool:Pool|undefined,server:ReturnType<typeof createAuthServer>|undefined;
 const url=new URL("http://127.0.0.1"),[editor,reviewer,user]=Array.from({length:3},()=>randomUUID()),skill=randomUUID(),source=randomUUID(),matrix=randomUUID(),password="accessibility fixture password";
 await admin.connect();
 try{
  await admin.query("CREATE DATABASE "+db);await promisify(execFile)(process.execPath,[new URL("../../packages/db/migrate.ts",import.meta.url).pathname],{env:{...process.env,DATABASE_URL:connection.href}});
  pool=new Pool({connectionString:connection.href});
  await pool.query("INSERT INTO atlas_user(id,email,password_hash,verified_at,role) SELECT id,id::text||'@example.test',$1,now(),role FROM unnest($2::uuid[],$3::text[]) t(id,role)",[await hashPassword(password),[editor,reviewer,user],["admin","reviewer","student"]]);
  await pool.query("INSERT INTO curriculum_source(id,url,title,publisher,consulted_on,edition_label,rights_note) VALUES($1,'https://example.test','Fixture','Fixture',current_date,'fixture','Fixture')",[source]);
  await pool.query("INSERT INTO curriculum_matrix(id,objective,edition,phase,version,source_id,published_at) VALUES($1,'Accessibility fixture','2030','Teste',1,$2,now())",[matrix,source]);
  await pool.query("INSERT INTO curriculum_skill(id,code,subject,title) VALUES($1,'FIXTURE','Matemática','Função afim')",[skill]);
  await pool.query("INSERT INTO curriculum_matrix_skill(matrix_id,skill_id,source_locator) VALUES($1,$2,'fixture')",[matrix,skill]);
  const goal=(await pool.query("INSERT INTO student_goal(user_id,matrix_id,target_date) VALUES($1,$2,'2031-01-01') RETURNING id",[user,matrix])).rows[0].id;
  await pool.query("INSERT INTO student_goal_skill(goal_id,matrix_id,skill_id) VALUES($1,$2,$3)",[goal,matrix,skill]);
  const question=await saveEditorial(pool,{id:editor,role:"admin"},{kind:"open_question",skill,title:"Questão fixture",family:"axe-fixture",blocks:[{kind:"prompt",body:"Justifique o resultado."},{kind:"rubric",body:"Critério fixture",points:100},{kind:"reference",body:"Fonte",url:"https://example.test",rights:"Fixture"}]});
  await editorialAction(pool,{id:editor,role:"admin"},question.id,question.revision,"submit");await editorialAction(pool,{id:reviewer,role:"reviewer"},question.id,question.revision,"publish");
  server=createAuthServer(pool,randomBytes(32),url,null,()=>new Date("2030-01-02T12:00:00Z"));
  await new Promise<void>((resolve,reject)=>{server!.once("error",reject);server!.listen(0,"127.0.0.1",resolve);});
  const addr=server.address();assert.ok(addr&&typeof addr!=="string");url.port=String(addr.port);
  const browser=await chromium.launch({executablePath:process.env.ATLAS_BROWSER_EXECUTABLE});
  const violations:unknown[]=[],overflows:unknown[]=[],errors:unknown[]=[];
  async function scan(page:Page,label:string){
   await page.evaluate(axe.source);
   const result=await page.evaluate(async()=>await (window as any).axe.run(document,{runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]}})) as axe.AxeResults;
   for(const v of result.violations)violations.push({label,id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))});
   const size=await page.evaluate(()=>({width:innerWidth,document:document.documentElement.scrollWidth}));if(size.document>size.width)overflows.push({label,...size});
  }
  try{
   for(const width of [1440,320]){
    const context=await browser.newContext(width===320?{...devices["Pixel 7"],viewport:{width,height:844}}:{viewport:{width,height:900}});
    const page=await context.newPage();page.on("pageerror",err=>errors.push({path:page.url(),message:err.message}));await page.goto(url.href);await page.getByRole("heading",{name:"Entre no Atlas"}).waitFor();await scan(page,"login "+width);
    for(const [role,id,routes] of [
     ["student",user,["/","/diagnostico","/trilha","/perfil","/planejamento","/avisos","/materiais","/simulados","/simulados/discursivos","/redacao","/assistente","/privacidade","/questao?id="+question.id]],
     ["admin",editor,["/editorial","/matrizes","/editorial/cartoes","/editorial/diagnostico","/editorial/simulados","/editorial/simulados-discursivos","/editorial/correcao-discursiva","/editorial/raciocinio","/correcoes"]]
    ] as const){
     assert.equal((await context.request.post(new URL("/api/v1/login",url).href,{headers:{origin:url.origin},form:{email:id+"@example.test",password}})).status(),204);
     for(const path of routes){
      await page.goto(new URL(path,url).href,{waitUntil:"networkidle"});
      await scan(page,role+" "+path.split("?")[0]+" "+width);
      if(path==="/editorial"){await page.getByRole("button",{name:"Novo material"}).click();await scan(page,"editorial dialog "+width);await page.getByRole("button",{name:"Fechar",exact:true}).click();}
      if(path==="/matrizes"){await page.locator("#new-matrix").click();await scan(page,"matriz dialog "+width);await page.getByRole("button",{name:"Fechar",exact:true}).click();}
     }
    }
    await context.close();
   }
  }finally{await browser.close();}
  if(violations.length||overflows.length||errors.length)console.log(JSON.stringify({violations,overflows,errors},null,2));
  assert.deepEqual(errors,[]);assert.deepEqual(overflows,[]);assert.deepEqual(violations,[]);
 }finally{if(server)await new Promise<void>(r=>server!.close(()=>r()));await pool?.end();await admin.query("DROP DATABASE IF EXISTS "+db);await admin.end();}
});
