import {test} from 'node:test';
import assert from 'node:assert/strict';
import {diagnosticProfile,selectDiagnostic,expectedBktInformation} from './diagnostic.ts';
test('diagnostic: missing skills remain unassessed and divergent observations select different difficulty',()=>{
  const candidates=[1,2,3].map(difficulty=>({id:String(difficulty),skill_id:'skill',family:String(difficulty),difficulty,expected_seconds:60,impact:0}));
  assert.equal(diagnosticProfile([]).size,0);
  assert.equal(selectDiagnostic(candidates,[],60)?.candidate.difficulty,2);
  assert.equal(selectDiagnostic(candidates,[{skill_id:'skill',correct:true}],60)?.candidate.difficulty,3);
  assert.equal(selectDiagnostic(candidates,[{skill_id:'skill',correct:false}],60)?.candidate.difficulty,1);
  assert.equal(selectDiagnostic(candidates,[],59),null);
});

test("BKT information is nonnegative and balances fields under equal candidate utility",()=>{
 assert.equal(expectedBktInformation(0),0);assert.equal(expectedBktInformation(1),0);assert.ok(expectedBktInformation(.5)>.2);
 const base={family:"new",difficulty:2,expected_seconds:60,impact:0};
 const candidates=[{...base,id:"a",skill_id:"newA",subject:"A"},{...base,id:"b",skill_id:"newB",subject:"B"}];
 assert.equal(selectDiagnostic(candidates,[{skill_id:"oldA",subject:"A",correct:true}],60)?.candidate.id,"b");
});
