import {test} from 'node:test';
import assert from 'node:assert/strict';
import {diagnosticProfile,selectDiagnostic} from './diagnostic.ts';
test('diagnostic: missing skills remain unassessed and divergent observations select different difficulty',()=>{
  const candidates=[1,2,3].map(difficulty=>({id:String(difficulty),skill_id:'skill',family:String(difficulty),difficulty,expected_seconds:60,impact:0}));
  assert.equal(diagnosticProfile([]).size,0);
  assert.equal(selectDiagnostic(candidates,[],60)?.candidate.difficulty,2);
  assert.equal(selectDiagnostic(candidates,[{skill_id:'skill',correct:true}],60)?.candidate.difficulty,3);
  assert.equal(selectDiagnostic(candidates,[{skill_id:'skill',correct:false}],60)?.candidate.difficulty,1);
  assert.equal(selectDiagnostic(candidates,[],59),null);
});
