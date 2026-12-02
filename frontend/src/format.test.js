import { test } from 'node:test';
import assert from 'node:assert/strict';
import { safeUrl, terminal, label } from './format.js';
test('unsafe links rejected', () => { for (const s of ['javascript:alert(1)', 'data:text/html,x', 'https://a:b@example.com', 'bad'])
    assert.equal(safeUrl(s), null); assert.equal(safeUrl('https://example.com'), 'https://example.com/'); });
test('terminal states', () => { assert.equal(terminal('partial'), true); assert.equal(terminal('running'), false); });
test('labels', () => assert.equal(label('insufficient_evidence'), 'insufficient evidence'));
test('legacy interrupted report is not presented as insufficient evidence',async()=>{const {verdictOf}=await import('./format.js');assert.equal(verdictOf({verdict:'insufficient_evidence',terminationReason:'provider_or_validation_failure'}),'interrupted')});

test('print selection represents both direct sides',async()=>{const {selectEvidence}=await import('./printReport.js');const evidence=['a','b','c','d'].map(evidenceId=>({evidenceId}));const assessments=evidence.map((e,i)=>({...e,stance:i===3?'contradicts':'supports'}));assert.ok(selectEvidence({evidence,assessments}).some(e=>e.evidenceId==='d'));});
