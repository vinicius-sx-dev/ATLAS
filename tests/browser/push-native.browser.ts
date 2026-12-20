import assert from "node:assert/strict";
import {test} from "node:test";
import {createECDH,randomBytes,randomUUID} from "node:crypto";
import {createServer as httpServer} from "node:http";
import {createServer as httpsServer,Agent} from "node:https";
import {execFile,execFileSync} from "node:child_process";
import {promisify} from "node:util";
import {mkdtemp,readFile,rm,mkdir} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {Client,Pool} from "pg";
import {firefox} from "playwright-core";
import {WebSocketServer,type WebSocket} from "ws";
import {createAuthServer} from "../../apps/api/http.ts";
import {hashPassword} from "../../apps/api/identity-secrets.ts";
import {scheduleReviewNotices} from "../../apps/worker/review-notices.ts";
import {createWebPush,queueReviewPush,sendReviewPush} from "../../apps/worker/web-push.ts";
const adminUrl=process.env.ATLAS_TEST_DATABASE_URL;
if(!adminUrl)throw new Error("ATLAS_TEST_DATABASE_URL required");
const bind=async(server:ReturnType<typeof httpServer>|ReturnType<typeof httpsServer>)=>{
 await new Promise<void>((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve);});
 const addr=server.address();assert.ok(addr&&typeof addr!=="string");return addr.port;
};
const close=async(server:ReturnType<typeof httpServer>|ReturnType<typeof httpsServer>)=>{if(server.listening)await new Promise<void>(r=>server.close(()=>r()));};
test("native Firefox PushManager opt-in, encrypted Web Push through loopback protocol, notification and revocation",{skip:process.env.ATLAS_NATIVE_PUSH_FIREFOX!=="1",timeout:90_000},async()=>{
 const folder=await mkdtemp(join(tmpdir(),"atlas-native-push-")),keyfile=join(folder,"key.pem"),certfile=join(folder,"cert.pem");
 execFileSync("openssl",["req","-x509","-newkey","rsa:2048","-nodes","-keyout",keyfile,"-out",certfile,"-days","1","-subj","/CN=127.0.0.1","-addext","subjectAltName=IP:127.0.0.1"],{stdio:"ignore"});
 const cert=await readFile(certfile),agent=new Agent({ca:cert,rejectUnauthorized:true}),vapid=createECDH("prime256v1");vapid.generateKeys();
 const publicKey=vapid.getPublicKey().toString("base64url"),privateKey=Buffer.concat([Buffer.alloc(32-vapid.getPrivateKey().length),vapid.getPrivateKey()]).toString("base64url");
 const socketServer=httpServer(),wss=new WebSocketServer({server:socketServer,handleProtocols:p=>p.has("push-notification")?"push-notification":false}),channels=new Map<string,WebSocket>(),uaid=randomUUID(),ack:Array<{channelID:string;code:number;version:string}>=[];
 let origin="",registeredKey="",requests=0,unsubscribed=0;
 const protocolTrace:string[]=[];
 // Test-only broker implements the Firefox Push WebSocket transport. It never
 // synthesizes a PushSubscription, decrypts payloads, or dispatches a browser event.
 wss.on("connection",socket=>{
  protocolTrace.push("connected");
  socket.on("message",bytes=>{
   const m=JSON.parse(bytes.toString());protocolTrace.push(m.messageType??"ping");
   if(m.messageType==="hello")socket.send(JSON.stringify({messageType:"hello",uaid,status:200,use_webpush:true,broadcasts:{}}));
   else if(m.messageType==="register"){
    registeredKey=Buffer.from(m.key,"base64url").toString("base64url");channels.set(m.channelID,socket);
    socket.send(JSON.stringify({messageType:"register",channelID:m.channelID,status:200,pushEndpoint:origin+"/wpush/"+m.channelID}));
   }else if(m.messageType==="unregister"){channels.delete(m.channelID);unsubscribed++;socket.send(JSON.stringify({messageType:"unregister",channelID:m.channelID,status:200}));}
   else if(m.messageType==="ack")ack.push(...m.updates);
   else if(!m.messageType)socket.send("{}");
  });
 });
 const endpoint=httpsServer({key:await readFile(keyfile),cert},async(req,res)=>{
  const channel=req.url?.split("/").at(-1)??"",socket=channels.get(channel);
  if(req.method!=="POST"||!socket){res.writeHead(404);res.end();return;}
  const chunks:Buffer[]=[];for await(const chunk of req)chunks.push(chunk);
  if(req.headers["content-encoding"]!=="aes128gcm"||!req.headers.authorization?.startsWith("vapid t=")){res.writeHead(400);res.end();return;}
  requests++;
  socket.send(JSON.stringify({messageType:"notification",channelID:channel,version:randomUUID(),headers:{encoding:"aes128gcm"},data:Buffer.concat(chunks).toString("base64url")}));
  res.writeHead(201);res.end();
 });
 const db="atlas_push_native_"+randomUUID().replaceAll("-",""),admin=new Client({connectionString:adminUrl}),connection=new URL(adminUrl);connection.pathname="/"+db;
 let pool:Pool|undefined,server:ReturnType<typeof createAuthServer>|undefined,browser:Awaited<ReturnType<typeof firefox.launch>>|undefined;
 const oldEnv={...process.env};
 try{
  const socketPort=await bind(socketServer);origin="https://127.0.0.1:"+await bind(endpoint);
  Object.assign(process.env,{NODE_ENV:"test",ATLAS_PUSH_TEST_ORIGIN:origin,WEB_PUSH_ENABLED:"true",WEB_PUSH_PUBLIC_KEY:publicKey,WEB_PUSH_PRIVATE_KEY:privateKey,WEB_PUSH_SUBJECT:"mailto:atlas@example.test"});
  await admin.connect();await admin.query("CREATE DATABASE "+db);
  await promisify(execFile)(process.execPath,[new URL("../../packages/db/migrate.ts",import.meta.url).pathname],{env:{...process.env,DATABASE_URL:connection.href}});
  pool=new Pool({connectionString:connection.href});const user=randomUUID(),source=randomUUID(),matrix=randomUUID(),password="native push fixture password";
  await pool.query("INSERT INTO atlas_user(id,email,password_hash,verified_at,role) VALUES($1,$1::uuid::text||'@example.test',$2,now(),'student')",[user,await hashPassword(password)]);
  await pool.query("INSERT INTO curriculum_source(id,url,title,publisher,consulted_on,edition_label,rights_note) VALUES($1,'https://example.test','Fixture','Fixture',current_date,'fixture','Fixture')",[source]);
  await pool.query("INSERT INTO curriculum_matrix(id,objective,edition,phase,version,source_id,published_at) VALUES($1,'Push fixture','2030','Teste',1,$2,now())",[matrix,source]);
  const goal=(await pool.query("INSERT INTO student_goal(user_id,matrix_id,target_date) VALUES($1,$2,'2031-01-01') RETURNING id",[user,matrix])).rows[0].id;
  const proficiency=(await pool.query("INSERT INTO learning_assessment(goal_id,kind,policy,status,created_at,deadline_at,completed_at) VALUES($1,'proficiency','fixture','passed',now()-interval '1 hour',now(),now()) RETURNING id",[goal])).rows[0].id;
  const publicUrl=new URL("http://127.0.0.1");server=createAuthServer(pool,randomBytes(32),publicUrl);publicUrl.port=String(await bind(server));
  browser=await firefox.launch({firefoxUserPrefs:{"dom.push.enabled":true,"dom.push.userAgentID":uaid,"dom.push.connection.enabled":true,"dom.push.serverURL":"ws://127.0.0.1:"+socketPort,"dom.push.testing.allowInsecureServerURL":true,"permissions.default.desktop-notification":1,"dom.webnotifications.enabled":true}});
  const context=await browser.newContext({viewport:{width:390,height:844}});
  assert.equal((await context.request.post(new URL("/api/v1/login",publicUrl).href,{headers:{origin:publicUrl.origin},form:{email:user+"@example.test",password}})).status(),204);
  const page=await context.newPage();page.setDefaultTimeout(30000);await page.goto(new URL("/avisos",publicUrl).href);
  assert.equal(await page.evaluate(()=>isSecureContext),true);
  await page.getByRole("button",{name:"Ativar neste navegador",exact:true}).click();
  await page.getByText("Inscrição salva para este navegador.").waitFor().catch(async e=>{console.error(await page.locator("main").innerText(),{channels:channels.size,protocolTrace,browserState:await page.evaluate(async()=>({permission:Notification.permission,registration:!!await navigator.serviceWorker.getRegistration(),active:(await navigator.serviceWorker.getRegistration())?.active?.state,installing:(await navigator.serviceWorker.getRegistration())?.installing?.state,controller:!!navigator.serviceWorker.controller}))});throw e;});
  assert.equal(registeredKey,publicKey);assert.equal(channels.size,1);
  const sub=await page.evaluate(async()=>{const r=await navigator.serviceWorker.ready;return (await r.pushManager.getSubscription())?.toJSON();});assert.ok(sub);assert.ok(sub.endpoint&&sub.endpoint.startsWith(origin));
  const stored=(await pool.query("SELECT endpoint,p256dh,auth FROM review_push_subscription WHERE user_id=$1",[user])).rows[0];
  assert.deepEqual(stored,{endpoint:sub.endpoint,p256dh:sub.keys?.p256dh,auth:sub.keys?.auth});
  const now=new Date(Date.now()+1000);
  await pool.query("INSERT INTO learning_maintenance(goal_id,proficiency_id,cadence_days,due_at,status) VALUES($1,$2,7,$3,'accepted')",[goal,proficiency,now]);
  assert.equal((await scheduleReviewNotices(pool,randomBytes(32),now)).notices,1);
  const notice=(await pool.query("SELECT id FROM review_notice")).rows[0].id;
  const adapter=createWebPush(process.env,agent)!;
  assert.equal(await queueReviewPush(pool,now),1);assert.equal(await queueReviewPush(pool,now),0);
  assert.equal(await sendReviewPush(pool,adapter,now),"accepted");assert.equal(requests,1);
  await page.waitForFunction(async tag=>{const r=await navigator.serviceWorker.ready;return (await r.getNotifications({tag})).some(n=>n.title==="Revisão opcional disponível no Atlas"&&n.data.path==="/avisos");},"atlas-review-"+notice,{timeout:15000});
  const delivered=()=>ack.some(a=>a.channelID===sub.endpoint!.split("/").at(-1)&&a.code===100);
  for(let i=0;!delivered()&&i<50;i++)await new Promise(r=>setTimeout(r,100));
  assert.ok(delivered());
  await page.reload();await page.getByRole("link",{name:"Ver no calendário"}).waitFor();
  if(process.env.ATLAS_BROWSER_EVIDENCE){await mkdir(process.env.ATLAS_BROWSER_EVIDENCE,{recursive:true});await page.screenshot({path:join(process.env.ATLAS_BROWSER_EVIDENCE,"push-native-firefox.png"),fullPage:true});}
  await page.getByRole("button",{name:"Desativar neste navegador",exact:true}).click();
  await page.getByText("Inscrição revogada neste navegador.").waitFor();
  assert.equal((await pool.query("SELECT count(*)::int n FROM review_push_subscription WHERE user_id=$1",[user])).rows[0].n,0);
  assert.equal(await page.evaluate(async()=>!!await (await navigator.serviceWorker.ready).pushManager.getSubscription()),false);
  assert.equal(unsubscribed,1);assert.equal(channels.size,0);
  const later=new Date(now.getTime()+30*86400000);
  await pool.query("INSERT INTO learning_maintenance(goal_id,proficiency_id,cadence_days,due_at,status) VALUES($1,$2,30,$3,'accepted')",[goal,proficiency,later]);
  assert.equal((await scheduleReviewNotices(pool,randomBytes(32),later)).notices,1);
  assert.equal(await queueReviewPush(pool,later),0);assert.equal(await sendReviewPush(pool,adapter,later),"idle");assert.equal(requests,1);
  console.log(JSON.stringify({event:"native_web_push",engine:browser.version(),registration:true,encryptedPost:requests,ack:100,notification:true,unsubscribed:true}));
 }finally{
  await browser?.close();if(server)await close(server);await pool?.end();
  try{await admin.query("DROP DATABASE IF EXISTS "+db);}finally{await admin.end();}
  for(const client of wss.clients)client.terminate();await new Promise<void>(r=>wss.close(()=>r()));await close(socketServer);await close(endpoint);agent.destroy();
  for(const key of Object.keys(process.env))if(!(key in oldEnv))delete process.env[key];Object.assign(process.env,oldEnv);
  await rm(folder,{recursive:true,force:true});
 }
});
