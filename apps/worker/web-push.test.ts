import assert from "node:assert/strict";
import {test} from "node:test";
import {createECDH,createDecipheriv,hkdfSync,randomBytes} from "node:crypto";
import {mkdtemp,readFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {execFileSync} from "node:child_process";
import {createServer,Agent} from "node:https";
import {createWebPush} from "./web-push.ts";
import {Pool} from "pg";
import {calendarReviews} from "../api/review-notices.ts";
import {randomUUID} from "node:crypto";
import {queueReviewPush,sendReviewPush} from "./web-push.ts";
import {pushEndpoint} from "../../packages/domain/web-push.ts";

test("Web Push adapter sends VAPID-authenticated RFC8291 encrypted payload over verified TLS",async()=>{
 const folder=await mkdtemp(join(tmpdir(),"atlas-webpush-"));
 const serverKey=join(folder,"key.pem"),certFile=join(folder,"cert.pem");
 execFileSync("openssl",["req","-x509","-newkey","rsa:2048","-nodes","-keyout",serverKey,"-out",certFile,"-days","1","-subj","/CN=127.0.0.1","-addext","subjectAltName=IP:127.0.0.1"],{stdio:"ignore"});
 const cert=await readFile(certFile),device=createECDH("prime256v1"),vapid=createECDH("prime256v1");
 device.generateKeys();vapid.generateKeys();const auth=randomBytes(16),p256dh=device.getPublicKey();
 let received:Buffer|undefined,authorization:string|undefined,encoding:string|undefined;
 const server=createServer({key:await readFile(serverKey),cert},async(req,res)=>{
  const chunks:Buffer[]=[];for await(const chunk of req)chunks.push(chunk);
  received=Buffer.concat(chunks);authorization=req.headers.authorization;encoding=req.headers["content-encoding"];res.writeHead(201);res.end();
 });
 const agent=new Agent({ca:cert,rejectUnauthorized:true});
 try{
  await new Promise<void>((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve);});
  const address=server.address();assert.ok(address&&typeof address!=="string");
  const origin="https://127.0.0.1:"+address.port,endpoint=origin+"/push/fixture";
  const env={NODE_ENV:"test",ATLAS_PUSH_TEST_ORIGIN:origin,WEB_PUSH_ENABLED:"true",WEB_PUSH_PUBLIC_KEY:vapid.getPublicKey().toString("base64url"),WEB_PUSH_PRIVATE_KEY:vapid.getPrivateKey().toString("base64url").padStart(43,"A"),WEB_PUSH_SUBJECT:"mailto:atlas@example.test"};
  // Node's ECDH private key may omit leading zero bytes; pad the binary key.
  env.WEB_PUSH_PRIVATE_KEY=Buffer.concat([Buffer.alloc(32-vapid.getPrivateKey().length),vapid.getPrivateKey()]).toString("base64url");
  assert.throws(()=>pushEndpoint(endpoint,{NODE_ENV:"production"}));
  assert.throws(()=>pushEndpoint("https://fcm.googleapis.com.evil.test/send"));
  const adapter=createWebPush(env,agent)!;
  await adapter.deliver({endpoint,p256dh:p256dh.toString("base64url"),auth:auth.toString("base64url")},"fixture");
  assert.match(authorization!,/^vapid t=.+, k=.+$/);assert.equal(encoding,"aes128gcm");assert.ok(received);
  // Decode RFC8291 + RFC8188 independently from the sender implementation.
  const salt=received.subarray(0,16),keyLen=received[20],sender=received.subarray(21,21+keyLen),ciphertext=received.subarray(21+keyLen);
  const shared=device.computeSecret(sender),info=Buffer.concat([Buffer.from("WebPush: info\0"),p256dh,sender]);
  const ikm=Buffer.from(hkdfSync("sha256",shared,auth,info,32));
  const cek=Buffer.from(hkdfSync("sha256",ikm,salt,Buffer.from("Content-Encoding: aes128gcm\0"),16));
  const nonce=Buffer.from(hkdfSync("sha256",ikm,salt,Buffer.from("Content-Encoding: nonce\0"),12));
  const decrypt=createDecipheriv("aes-128-gcm",cek,nonce);decrypt.setAuthTag(ciphertext.subarray(-16));
  const plaintext=Buffer.concat([decrypt.update(ciphertext.subarray(0,-16)),decrypt.final()]);
  let end=plaintext.length-1;while(plaintext[end]===0)end--;assert.equal(plaintext[end],2);
  assert.deepEqual(JSON.parse(plaintext.subarray(0,end).toString()),{kind:"review",notice:"fixture"});
 }finally{
  agent.destroy();if(server.listening)await new Promise<void>(resolve=>server.close(()=>resolve()));await rm(folder,{recursive:true,force:true});
 }
});

const connectionString=process.env.ATLAS_TEST_DATABASE_URL;
test("review push outbox uses real TLS provider, retry, dedupe and subscription revocation",{skip:!connectionString},async()=>{
 const pool=new Pool({connectionString}),user=randomUUID(),source=randomUUID(),matrix=randomUUID();
 const folder=await mkdtemp(join(tmpdir(),"atlas-push-queue-")),keyfile=join(folder,"tls.key"),certFile=join(folder,"tls.pem");
 execFileSync("openssl",["req","-x509","-newkey","rsa:2048","-nodes","-keyout",keyfile,"-out",certFile,"-days","1","-subj","/CN=127.0.0.1","-addext","subjectAltName=IP:127.0.0.1"],{stdio:"ignore"});
 const cert=await readFile(certFile),agent=new Agent({ca:cert,rejectUnauthorized:true});
 const vapid=createECDH("prime256v1"),device=createECDH("prime256v1");vapid.generateKeys();device.generateKeys();
 let requests=0;
 const server=createServer({key:await readFile(keyfile),cert},async(req,res)=>{for await(const _ of req){}requests++;res.writeHead(requests===1?503:201);res.end();});
 try{
  await new Promise<void>((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve);});
  const address=server.address();assert.ok(address&&typeof address!=="string");const origin="https://127.0.0.1:"+address.port;
  const adapter=createWebPush({NODE_ENV:"test",ATLAS_PUSH_TEST_ORIGIN:origin,WEB_PUSH_ENABLED:"true",WEB_PUSH_PUBLIC_KEY:vapid.getPublicKey().toString("base64url"),WEB_PUSH_PRIVATE_KEY:Buffer.concat([Buffer.alloc(32-vapid.getPrivateKey().length),vapid.getPrivateKey()]).toString("base64url"),WEB_PUSH_SUBJECT:"mailto:atlas@example.test"},agent)!;
  await pool.query("INSERT INTO atlas_user(id,email,password_hash,verified_at,role) VALUES($1,$1::uuid::text||'@example.test','fixture',now(),'student')",[user]);
  await pool.query("INSERT INTO curriculum_source(id,url,title,publisher,consulted_on,edition_label,rights_note) VALUES($1,'https://example.test','Fixture','Fixture',current_date,$1::uuid::text,'Fixture')",[source]);
  await pool.query("INSERT INTO curriculum_matrix(id,objective,edition,phase,version,source_id,published_at) VALUES($1,'Push fixture',$1::uuid::text,'test',1,$2,now())",[matrix,source]);
  const goal=(await pool.query("INSERT INTO student_goal(user_id,matrix_id,target_date) VALUES($1,$2,'2031-01-01') RETURNING id",[user,matrix])).rows[0].id;
  const proficiency=(await pool.query("INSERT INTO learning_assessment(goal_id,kind,policy,status,created_at,deadline_at,completed_at) VALUES($1,'proficiency','fixture','passed',now()-interval '1 hour',now(),now()) RETURNING id",[goal])).rows[0].id;
  const subscription=(await pool.query("INSERT INTO review_push_subscription(user_id,endpoint,p256dh,auth,created_at) VALUES($1,$2,$3,$4,now()-interval '1 minute') RETURNING id",[user,origin+"/push",device.getPublicKey().toString("base64url"),randomBytes(16).toString("base64url")])).rows[0].id;
  const now=new Date();
  for(const cadence of [7,30]){
   const task=(await pool.query("INSERT INTO learning_maintenance(goal_id,proficiency_id,cadence_days,due_at,status) VALUES($1,$2,$3,$4,'accepted') RETURNING id",[goal,proficiency,cadence,now])).rows[0].id;
   if(cadence===7)await pool.query("INSERT INTO review_notice(maintenance_id,due_at,created_at) VALUES($1,$2,$2)",[task,now]);
  }
  const day=now.toISOString().slice(0,10);
  const markers=await calendarReviews(pool,user,day,day,"UTC",now);
  assert.equal(markers.length,2);assert.ok(markers.every(m=>m.goal_id===goal&&m.label==="Disponível"));
  assert.equal((await calendarReviews(pool,randomUUID(),day,day,"UTC",now)).length,0);
  assert.equal((await Promise.all([queueReviewPush(pool,now),queueReviewPush(pool,now)])).reduce((a,b)=>a+b,0),1);
  assert.equal(await sendReviewPush(pool,adapter,now),"retry");
  assert.equal(await sendReviewPush(pool,adapter,now),"idle");
  const future=new Date(now.getTime()+61000);
  assert.deepEqual((await Promise.all([sendReviewPush(pool,adapter,future),sendReviewPush(pool,adapter,future)])).sort(),["accepted","idle"]);
  assert.equal(requests,2);
  await pool.query("INSERT INTO review_notice(maintenance_id,due_at,created_at) SELECT id,due_at,$2 FROM learning_maintenance WHERE goal_id=$1 AND cadence_days=30",[goal,future]);
  assert.equal(await queueReviewPush(pool,future),1);
  await pool.query("DELETE FROM review_push_subscription WHERE id=$1",[subscription]);
  assert.equal(await sendReviewPush(pool,adapter,future),"idle");assert.equal(requests,2);
 }finally{
  agent.destroy();if(server.listening)await new Promise<void>(resolve=>server.close(()=>resolve()));await rm(folder,{recursive:true,force:true});
  await pool.query("DELETE FROM atlas_user WHERE id=$1",[user]);await pool.query("DELETE FROM curriculum_matrix WHERE id=$1",[matrix]);await pool.query("DELETE FROM curriculum_source WHERE id=$1",[source]);await pool.end();
 }
});
