import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { chromium } from "playwright-core";
import { Pool } from "pg";
import { createAiProvider } from "../../apps/api/ai/provider.ts";
import { editorialAction, saveEditorial } from "../../apps/api/editorial.ts";
import { createAuthServer } from "../../apps/api/http.ts";
import { hashPassword } from "../../apps/api/identity-secrets.ts";

const connectionString=process.env.ATLAS_TEST_DATABASE_URL;
if(!connectionString) throw new Error("ATLAS_TEST_DATABASE_URL required");
const sha=(bytes:Buffer)=>createHash("sha256").update(bytes).digest("hex");

test("real licensed notebook photographs: bytes preserved, uncertainty confirmation and evidence",async()=>{
  const files=await Promise.all([
    {name:"notebook-legible.jpg",text:"∂f/∂y(0,0)=0",uncertainPages:[],regions:[]},
    {name:"notebook-occluded.jpg",text:"d. x ≈ 10",uncertainPages:[1],regions:[{page:1,x:0,y:280,width:500,height:400}]},
  ].map(async fixture=>({...fixture,bytes:await readFile(new URL("../fixtures/photos/"+fixture.name,import.meta.url))})));
  const manifest=await readFile(new URL("../fixtures/photos/SHA256SUMS.txt",import.meta.url),"utf8");
  for(const f of files) assert.ok(manifest.includes(sha(f.bytes)+"  "+f.name));
  const seen:string[]=[];
  let grades=0;
  const pool=new Pool({connectionString});
  const ids=Array.from({length:4},()=>randomUUID());
  const emails=ids.map(id=>id+"@example.test");
  const password="real-photo local fixture password";
  const skill=randomUUID();
  const upstream=createServer(async(req,res)=>{
    try{
      const chunks:Buffer[]=[];
      for await(const chunk of req)chunks.push(chunk);
      const body=JSON.parse(Buffer.concat(chunks).toString());
      let result;
      if(body.model==="vision-realphoto"){
        const images=body.input[0].content.filter((part:{type:string})=>part.type==="input_image");
        assert.equal(images.length,1);
        assert.match(images[0].image_url,/^data:image\/jpeg;base64,/);
        const hash=sha(Buffer.from(images[0].image_url.split(",")[1],"base64"));
        const f=files.find(f=>sha(f.bytes)===hash);
        assert.ok(f,"Unrecognized image payload");
        seen.push(hash);
        result={text:f.text,uncertainPages:f.uncertainPages,regions:f.regions};
      }else{
        grades++;
        result={marks:[{criterion:1,score:100,rationale:"Expressão legível conferida.",start:0,end:1}]};
      }
      res.setHeader("content-type","application/json");
      res.end(JSON.stringify({status:"completed",output:[{type:"message",content:[{type:"output_text",text:JSON.stringify(result)}]}]}));
    }catch(error){res.statusCode=500;res.end(String(error));}
  });
  let server:ReturnType<typeof createAuthServer>|undefined;
  try{
    await new Promise<void>(r=>upstream.listen(0,"127.0.0.1",r));
    const address=upstream.address();assert.ok(address&&typeof address!=="string");
    const provider=createAiProvider({NODE_ENV:"test",AI_ENABLED:"true",AI_PROVIDER:"openai-compatible",AI_BASE_URL:`http://127.0.0.1:${address.port}/v1`,AI_API_KEY:"local",AI_CHAT_MODEL:"chat-realphoto",AI_VISION_MODEL:"vision-realphoto",AI_EMBEDDING_MODEL:"embed-realphoto"});
    assert.ok(provider);
    await pool.query("INSERT INTO atlas_user(id,email,password_hash,verified_at,role) SELECT id,email,$1,now(),role FROM unnest($2::uuid[],$3::text[],$4::text[]) value(id,email,role)",[await hashPassword(password),ids,emails,["editor","reviewer","student","student"]]);
    await pool.query("INSERT INTO curriculum_skill(id,code,subject,title) VALUES ($1,$1::uuid::text,'Matemática','Leitura de expressão')",[skill]);
    const author={id:ids[0],role:"editor"};
    const q=await saveEditorial(pool,author,{kind:"open_question",skill,family:"real-photo-"+skill,title:"Leitura de notação manuscrita",blocks:[
      {kind:"prompt",body:"Transcreva uma expressão legível e não invente trechos encobertos."},
      {kind:"rubric",body:"Expressão observável",points:100},
      {kind:"reference",body:"Fotografias de cadernos Wikimedia Commons",url:"https://commons.wikimedia.org/wiki/File:Mathnote894462.jpg",rights:"CC BY-SA 3.0"}]});
    await editorialAction(pool,author,q.id,1,"submit");
    await editorialAction(pool,{id:ids[1],role:"reviewer"},q.id,1,"publish");
    const url=new URL("http://127.0.0.1");
    server=createAuthServer(pool,randomBytes(32),url,provider);
    await new Promise<void>(r=>server!.listen(0,"127.0.0.1",r));
    const addr=server.address();assert.ok(addr&&typeof addr!=="string");url.port=String(addr.port);
    const browser=await chromium.launch({executablePath:process.env.ATLAS_BROWSER_EXECUTABLE});
    try{
      for(const [i,f] of files.entries()){
        const ctx=await browser.newContext({viewport:i?{width:390,height:844}:{width:1440,height:900},hasTouch:!!i});
        try{
          assert.equal((await ctx.request.post(new URL("/api/v1/login",url).href,{headers:{origin:url.origin},form:{email:emails[i+2],password}})).status(),204);
          const page=await ctx.newPage();page.setDefaultTimeout(10000);
          await page.goto(new URL("/questao?id="+q.id,url).href);
          await page.getByLabel("Foto ou PDF").setInputFiles({name:f.name,mimeType:"image/jpeg",buffer:f.bytes});
          await page.getByRole("button",{name:"Registrar resposta"}).click();
          await page.getByRole("button",{name:"Transcrever anexo"}).click();
          await page.getByLabel("Transcrição conferida").waitFor();
          await page.waitForFunction(expected=>document.querySelector<HTMLTextAreaElement>("#attempt-details textarea")?.value===expected,f.text);
          assert.equal(await page.getByLabel("Transcrição conferida").inputValue(),f.text);
          assert.equal(await page.getByText(/Confira os trechos ilegíveis/).count(),i);
          assert.equal(await page.getByRole("button",{name:"Solicitar feedback por critério"}).count(),0);
          const {rows:[row]}=await pool.query("SELECT a.id,a.state,p.payload FROM open_attempt a JOIN private_answer_artifact p ON p.id=a.artifact_id WHERE a.owner_id=$1",[ids[i+2]]);
          assert.equal(row.state,"confirm_transcription");assert.equal(sha(row.payload),sha(f.bytes));
          assert.equal((await pool.query("SELECT 1 FROM open_attempt_evidence WHERE attempt_id=$1",[row.id])).rowCount,0);
          assert.equal(grades,i);
          await page.getByRole("button",{name:"Confirmar transcrição"}).click();
          await page.getByRole("button",{name:"Solicitar feedback por critério"}).click();
          await page.getByText("Avaliação formativa: 100/100").waitFor();
          assert.equal((await pool.query("SELECT 1 FROM open_attempt_evidence WHERE attempt_id=$1",[row.id])).rowCount,1);
          console.log(JSON.stringify({event:"real_notebook_photo",name:f.name,sha:sha(f.bytes),viewport:i?"mobile":"desktop",uncertain:i===1,confirmed:true,evidence:true}));
        }finally{await ctx.close();}
      }
      assert.deepEqual(seen,files.map(f=>sha(f.bytes)));assert.equal(grades,2);
    }finally{await browser.close();}
  }finally{
    if(server)await new Promise<void>(r=>server!.close(()=>r()));
    await new Promise<void>(r=>upstream.close(()=>r()));
    await pool.end();
  }
});
