import {test} from "node:test";
import assert from "node:assert/strict";
import {itaWrittenFormat,resolveItaWritten,resolveItaEssay,itaSecondPhaseResult} from "./ita-written-format.ts";
test("ITA 2027 second phase has four separate four-hour sessions with exact format counts",()=>{
 assert.equal(itaWrittenFormat.sessions.length,4);
 assert.ok(itaWrittenFormat.sessions.every(s=>s.seconds===4*3600));
 assert.deepEqual(itaWrittenFormat.sessions.map(s=>[s.subject,s.written,s.objective,s.essay]),[["Matemática",10,0,0],["Química",10,0,0],["Física",10,0,0],["Português",0,15,1]]);
});
test("written discrepancy at boundary, mandatory third and independent reviewer checks",()=>{
 const g=(reviewer:string,score:number)=>({reviewer,score});
 assert.deepEqual(resolveItaWritten([g("a",7)]),{state:"pending",score:null});
 assert.deepEqual(resolveItaWritten([g("a",7),g("b",9)]),{state:"resolved",score:8});
 assert.deepEqual(resolveItaWritten([g("a",6),g("b",9)]),{state:"third_required",score:null});
 assert.deepEqual(resolveItaWritten([g("a",6),g("b",9),g("c",8)]),{state:"resolved",score:8.5});
 assert.throws(()=>resolveItaWritten([g("a",2),g("a",9)]),/INDEPENDENT/);
 assert.throws(()=>resolveItaWritten([g("a",11)]),/INVALID_WRITTEN_SCORE/);
 assert.throws(()=>resolveItaWritten([g("a",8),g("b",9),g("c",9)]),/UNNECESSARY/);
});
test("essay criterion-level disagreement and panel escalation even when totals alone mislead",()=>{
 const g=(reviewer:string,criteria:number[])=>({reviewer,criteria});
 const a=g("a",[2,1,1,1,1]),b=g("b",[1,2,1,1,1]);
 assert.deepEqual(resolveItaEssay([a,b]),{state:"third_required",score:null});
 assert.deepEqual(resolveItaEssay([a,b,g("c",[2,2,1,1,1])]),{state:"resolved",score:6.5});
 assert.deepEqual(resolveItaEssay([g("a",[2,2,2,2,2]),g("b",[0,0,0,0,0]),g("c",[1,1,1,1,1])]),{state:"panel_required",score:null});
 assert.deepEqual(resolveItaEssay([g("a",[1,1,1,1,1]),g("b",[1.5,1.5,1,1,1])]),{state:"resolved",score:5.5});
 assert.throws(()=>resolveItaEssay([g("a",[2,2,2,2,3])]),/INVALID_ESSAY/);
});
test("section score preserves pending corrections and uses exact separate Portuguese portions",()=>{
 const f=(n:number|null)=>Array(10).fill(n);
 const written={"Matemática":f(8),"Física":f(7),"Química":f(6)};
 const input={written,portugueseCorrect:9,essayScore:8,firstPhaseMean:7};
 const result=itaSecondPhaseResult(input);assert.equal(result.sections["Português"],7);assert.equal(result.indicativeOverall,7);
 assert.equal(itaSecondPhaseResult({...input,essayScore:null}).indicativeOverall,null);
 assert.equal(itaSecondPhaseResult({...input,firstPhaseMean:null}).indicativeOverall,null);
 assert.equal(itaSecondPhaseResult({...input,portugueseCorrect:5}).portugueseThreshold,false);
 assert.equal(itaSecondPhaseResult({...input,written:{...written,"Química":f(3)}}).belowSectionMinimum,true);
 assert.equal(itaSecondPhaseResult({...input,written:{...written,"Química":[null,...Array(9).fill(9)]}}).sections["Química"],null);
 assert.throws(()=>itaSecondPhaseResult({...input,written:{...written,"Química":[1]}}),/INVALID_WRITTEN_SECTION/);
});
