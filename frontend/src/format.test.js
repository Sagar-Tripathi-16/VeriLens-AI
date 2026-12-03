import { test } from 'node:test';
import assert from 'node:assert/strict';
import { safeUrl, terminal, label } from './format.js';
test('unsafe links rejected', () => { for (const s of ['javascript:alert(1)', 'data:text/html,x', 'https://a:b@example.com', 'bad'])
    assert.equal(safeUrl(s), null); assert.equal(safeUrl('https://example.com'), 'https://example.com/'); });
test('terminal states', () => { assert.equal(terminal('partial'), true); assert.equal(terminal('running'), false); });
test('labels', () => assert.equal(label('insufficient_evidence'), 'insufficient evidence'));
test('legacy interrupted report is not presented as insufficient evidence',async()=>{const {verdictOf}=await import('./format.js');assert.equal(verdictOf({verdict:'insufficient_evidence',terminationReason:'provider_or_validation_failure'}),'interrupted')});

test('print selection represents both direct sides',async()=>{const {selectEvidence}=await import('./printReport.js');const evidence=['a','b','c','d'].map(evidenceId=>({evidenceId}));const assessments=evidence.map((e,i)=>({...e,stance:i===3?'contradicts':'supports'}));assert.ok(selectEvidence({evidence,assessments}).some(e=>e.evidenceId==='d'));});

test('provider failures use friendly explanations and preserve interruption semantics', async () => {
    const { reasonMessage, verdictOf, limitationMessage, runErrorMessage } = await import('./format.js');
    assert.match(reasonMessage('gemini_http_503'), /temporarily unavailable/);
    assert.equal(verdictOf({ verdict: 'insufficient_evidence', terminationReason: 'gemini_http_503' }), 'interrupted');
    assert.equal(limitationMessage('gemini_http_503', 'gemini_http_503'), '');
    assert.equal(runErrorMessage('Investigation interrupted or provider unavailable (gemini_http_503)'), reasonMessage('gemini_http_503'));
});
test('evidence order prioritizes assessed relevant sources without mutation', async () => {
    const { orderedEvidence } = await import('./format.js');
    const evidence = ['a', 'b', 'c'].map(evidenceId => ({ evidenceId }));
    const assessments = [{ evidenceId: 'b', stance: 'neutral' }, { evidenceId: 'c', stance: 'contradicts' }];
    assert.deepEqual(orderedEvidence({ evidence, assessments }).map(e => e.evidenceId), ['c', 'b', 'a']);
    assert.deepEqual(evidence.map(e => e.evidenceId), ['a', 'b', 'c']);
});
test('local and literal source addresses are not clickable', () => {
    for (const url of ['http://127.0.0.1/', 'http://[::1]/', 'http://localhost./', 'http://test.internal/']) assert.equal(safeUrl(url), null);
});
test('claim status reflects finalized verdicts', async () => {
    const { claimStatus } = await import('./format.js');
    assert.equal(claimStatus([{ claimId: 'c1', type: 'claim.finalized', verdict: 'contradicted' }], 'c1'), 'contradicted');
    assert.equal(claimStatus([], 'c2'), 'Queued');
});
