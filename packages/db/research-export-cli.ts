import {Pool} from "pg";
import {writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {researchCorpus} from "./research-export.ts";
const {DATABASE_URL,ATLAS_RESEARCH_HMAC_KEY,ATLAS_RESEARCH_AUTHORIZATION,ATLAS_RESEARCH_OUTPUT}=process.env;
if(!DATABASE_URL||!ATLAS_RESEARCH_HMAC_KEY||!/^[a-f0-9]{64}$/i.test(ATLAS_RESEARCH_HMAC_KEY)||!ATLAS_RESEARCH_AUTHORIZATION||!ATLAS_RESEARCH_OUTPUT)throw new Error("Configure authorized research export via environment");
const pool=new Pool({connectionString:DATABASE_URL});
try{
 const {corpus,omittedLearners}=await researchCorpus(pool,Buffer.from(ATLAS_RESEARCH_HMAC_KEY,"hex"),ATLAS_RESEARCH_AUTHORIZATION,process.env.NODE_ENV==="test");
 if(!corpus.events.length)throw new Error("No eligible observations; no corpus written");
 const json=JSON.stringify(corpus)+"\n";
 await writeFile(ATLAS_RESEARCH_OUTPUT,json,{mode:0o600,flag:"wx"});
 console.log(JSON.stringify({events:corpus.events.length,omittedLearners,sha256:createHash("sha256").update(json).digest("hex")}));
}finally{await pool.end();}
