import assert from "node:assert/strict";
import { test } from "node:test";
import { identifyArtifact, rasterizeArtifact } from "./answer-artifacts.ts";
import { pdfFixture } from "../../tests/fixtures/answer-pdf.ts";
import { validateMarks } from "./open-attempts.ts";

test("partial rubric scores retain correct work and enforce anchor bounds", () => {
  const rubric = [{position:1,body:"Método",points:70},{position:2,body:"Resultado",points:30}];
  const answer = "Somei os termos. Resultado: 11.";
  const final = {criterion:2,score:0,rationale:"Resultado incorreto.",start:null,end:null};
  const method = {criterion:1,score:70,rationale:"Método correto.",start:0,end:16};
  assert.deepEqual(validateMarks({marks:[final,method]},rubric,answer).map(({score}) => score),[70,0]);
  for (const tampered of [{...method,score:71},{...method,end:1000},{...method,start:null,end:null},{...method,criterion:2}]) {
    assert.throws(() => validateMarks({marks:[final,tampered]},rubric,answer),RangeError);
  }
});

test("rasterizes both pages of a PDF fixture using Poppler", {skip:process.env.ATLAS_TEST_POPPLER !== "1"}, async () => {
  const file = pdfFixture();
  assert.equal(identifyArtifact(file),"application/pdf");
  const pages = await rasterizeArtifact("application/pdf",file);
  assert.equal(pages.length,2);
  assert.ok(pages.every(({bytes}) => identifyArtifact(bytes) === "image/jpeg"));
});
