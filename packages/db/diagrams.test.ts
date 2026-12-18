import assert from "node:assert/strict";
import {test} from "node:test";
import {createHash} from "node:crypto";
import {readFile,readdir} from "node:fs/promises";
import manifest from "../../docs/diagramas/manifesto.json" with {type:"json"};
import {originalDiagrams} from "./seeds/diagramas-autorais.ts";
test("the 18 distinct authored diagrams are present with reproducible hashes and assigned skills",async()=>{
 const root=new URL("../../docs/diagramas/",import.meta.url);
 assert.equal(manifest.length,18);
 assert.equal(new Set(manifest.map(m=>m.sha256)).size,18);
 assert.equal((await readdir(root)).filter(s=>s.endsWith(".svg")).length,18);
 assert.equal(originalDiagrams.length,18);
 for(const [index,m] of manifest.entries()){
  const data=await readFile(new URL(m.file,root));
  assert.equal(createHash("sha256").update(data).digest("hex"),m.sha256);
  assert.match(data.toString(),/^<svg[^>]+role="img"/);
  assert.match(data.toString(),/<title id="title">[^<]+<\/title>/);
  assert.match(data.toString(),/<desc id="desc">[^<]+<\/desc>/);
  assert.doesNotMatch(data.toString(),/<script|javascript:|<foreignObject|onload=/i);
  assert.equal(originalDiagrams[index]?.blocks.find(b=>b.kind==="media_license")?.body,"ORIGINAL");
  assert.match(originalDiagrams[index]?.blocks.find(b=>b.kind==="media_locator")?.body??"",new RegExp(m.sha256));
 }
});
