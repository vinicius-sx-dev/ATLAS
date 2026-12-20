import {test} from "node:test";
import assert from "node:assert/strict";
import {institutionalPolicy,matchInstitutionalFormat,institutionalResult} from "./institutional-exam.ts";
test("official objective structures enforce edition, duration and exact section counts",()=>{
 const p=institutionalPolicy("ita-2027-phase1")!;
 assert.equal(institutionalPolicy("__proto__"),null);
 assert.ok(matchInstitutionalFormat("ita-2027-phase1",p,p.seconds,p.optionCount,p.sections));
 assert.ok(!matchInstitutionalFormat("ita-2027-phase1",{...p,edition:"2026"},p.seconds,p.optionCount,p.sections));
 assert.ok(!matchInstitutionalFormat("ita-2027-phase1",p,p.seconds,4,p.sections));
 assert.ok(!matchInstitutionalFormat("ita-2027-phase1",p,p.seconds,5,{...p.sections,Inglês:11}));
 const e=institutionalPolicy("enem-2026-day2")!;
 assert.ok(matchInstitutionalFormat("enem-2026-day2",e,e.seconds,5,e.sections));
 assert.ok(!matchInstitutionalFormat("enem-2026-day2",e,e.seconds,5,{Matemática:90}));
 const items=Object.entries(p.sections).flatMap(([subject,n])=>Array.from({length:n},(_,i)=>({subject,choice:subject==="Inglês"?0:i<6?0:null,correct_index:0})));
 const result=institutionalResult("ita-2027-phase1",items)!;
 assert.equal(result.itaIndicativeMean,5);assert.ok(result.complete);assert.equal(result.sections[3].correct,12);
 assert.equal(institutionalResult("ita-2027-phase1",items.slice(1))!.itaIndicativeMean,null);
});


test("historical CPNU afternoon structure is exact and never reports full contest score",()=>{
 const key="cpnu-2024-bloco8-afternoon",p=institutionalPolicy(key)!;
 assert.equal(p.seconds,10800);assert.equal(p.optionCount,5);
 assert.ok(matchInstitutionalFormat(key,p,10800,5,p.sections));
 assert.ok(!matchInstitutionalFormat(key,p,19800,5,p.sections));
 assert.ok(!matchInstitutionalFormat(key,p,10800,5,{...p.sections,"Língua Portuguesa":15}));
 const items=Object.entries(p.sections).flatMap(([subject,n])=>Array.from({length:n},(_,i)=>({subject,choice:i<10?0:i<12?1:null,correct_index:0})));
 const result=institutionalResult(key,items)!;
 assert.ok(result.complete);assert.equal(result.itaIndicativeMean,null);
 assert.equal(result.sections.reduce((n,s)=>n+s.correct,0),30);
 assert.equal(result.sections.reduce((n,s)=>n+s.blank,0),9);
 assert.match(result.scoring,/Não é a nota oficial/);
 assert.equal(institutionalResult(key,items.slice(1))!.complete,false);
});

test("FUVEST 2027 uses 80 items, not the historic 90, and labels its own allocation",()=>{
 const key="fuvest-2027-phase1-atlas",p=institutionalPolicy(key)!;
 assert.equal(Object.values(p.sections).reduce((n,s)=>n+s,0),80);
 assert.equal(p.seconds,18000);assert.equal(p.optionCount,5);
 assert.ok(matchInstitutionalFormat(key,p,18000,5,p.sections));
 assert.ok(!matchInstitutionalFormat(key,p,18000,5,{...p.sections,Matemática:22}));
 assert.ok(!matchInstitutionalFormat(key,p,14400,5,p.sections));
 assert.ok(!matchInstitutionalFormat(key,p,18000,4,p.sections));
 assert.ok(!matchInstitutionalFormat(key,{...p,edition:"2026"},18000,5,p.sections));
 const items=Object.entries(p.sections).flatMap(([subject,n])=>Array.from({length:n},()=>({subject,choice:null,correct_index:0})));
 const result=institutionalResult(key,items)!;
 assert.ok(result.complete);assert.equal(result.itaIndicativeMean,null);
 assert.equal(result.sections.reduce((n,s)=>n+s.blank,0),80);
 assert.match(result.scoring,/distribuição editorial Atlas, não quotas oficiais/);
 assert.equal(institutionalResult(key,items.slice(1))!.complete,false);
});
