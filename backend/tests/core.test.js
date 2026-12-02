import test from 'node:test';
import assert from 'node:assert/strict';
import { Budget, parallelMap } from '../src/services/budget.js';
import { defaults } from '../src/config/limits.js';
import { mergeEvidence, validateAssessments, finalize, canonicalUrl } from '../src/services/evidence.js';
import { route } from '../src/graph/router.js';
const evidence = mergeEvidence([], [{ url: 'https://example.com/a?utm_source=x', content: 'Python is dynamically typed.' }, { url: 'https://example.com/a', content: 'duplicate' }, { url: 'https://other.com', content: 'Python is dynamically typed.' }], 'c1', 'python', 8);
test('canonicalization and duplicate removal', () => { assert.equal(evidence.length, 1); assert.equal(canonicalUrl('javascript:alert(1)'), null); });
test('reject invented ID and quote', () => { for (const a of [{ evidenceId: 'fake', relevantQuote: 'Python' }, { evidenceId: evidence[0].evidenceId, relevantQuote: 'invented' }])
    assert.throws(() => validateAssessments([a], evidence)); });
test('accept exact quote', () => assert.equal(validateAssessments([{ evidenceId: evidence[0].evidenceId, stance: 'contradicts', relevantQuote: 'dynamically typed' }], evidence).length, 1));
test('budget reservation cannot overshoot', async () => { const b = new Budget({ ...defaults, searchCalls: 2 }, new AbortController().signal); const r = await Promise.allSettled(Array.from({ length: 10 }, async () => b.reserve('searchCalls'))); assert.equal(r.filter(x => x.status === 'fulfilled').length, 2); });
test('bounded parallelism', async () => { let active = 0, peak = 0; const r = await parallelMap([1, 2, 3, 4], 2, async (x) => { peak = Math.max(peak, ++active); await new Promise(r => setTimeout(r, 5)); active--; return x * 2; }); assert.equal(peak, 2); assert.deepEqual(r, [2, 4, 6, 8]); });
test('abstain when research incomplete', () => assert.equal(finalize({ assessments: [{ stance: 'supports', evidenceId: 'x' }] }, 'budget_exhausted').verdict, 'insufficient_evidence'));
test('round cap', () => { const b = new Budget(defaults, new AbortController().signal); assert.equal(route({ verifiable: true, researchRound: 3, assessments: [], criticReview: { needsMoreResearch: true } }, b, defaults), 'round_limit'); });
test('cancel prevents reservations', () => { const c = new AbortController(); const b = new Budget(defaults, c.signal); c.abort(); assert.throws(() => b.reserve('llmCalls')); });
test('partitioned budgets reserve capacity for later claims', async () => { const { partitionBudget } = await import('../src/services/budget.js'); const b = new Budget({ ...defaults, llmCalls: 24 }, new AbortController().signal); b.reserve('llmCalls'); const shares = partitionBudget(b, 5); assert.deepEqual(shares.map(s => s.remaining('llmCalls')), [5, 5, 5, 4, 4]); for (let i = 0; i < 5; i++)
    shares[0].reserve('llmCalls'); assert.throws(() => shares[0].reserve('llmCalls')); assert.equal(shares[4].remaining('llmCalls'), 4); });
test('partial support and opposition alone are inconclusive', () => assert.equal(finalize({ assessments: [{ stance: 'partially_supports', evidenceId: 'a' }, { stance: 'contradicts', evidenceId: 'b' }] }, 'sufficient_evidence').verdict, 'insufficient_evidence'));
test('reject local and credential-bearing source URLs', () => { for (const url of ['http://localhost/a', 'https://foo.local/a', 'https://user:pass@example.com'])
    assert.equal(canonicalUrl(url), null); });
test('missing critic decision cannot finalize as sufficient', () => { const b = new Budget(defaults, new AbortController().signal); assert.equal(route({ verifiable: true, researchRound: 1, assessments: [{ stance: 'supports' }] }, b, defaults), 'refine'); });
test('interrupted is not insufficient evidence',()=>assert.equal(finalize({verifiable:true,assessments:[]},'gemini_http_429').verdict,'interrupted'));
test('late primary candidate can replace lower-ranked evidence',()=>{const first=mergeEvidence([],[{url:'https://example.com/a',content:'first'}],'c','q',1);const next=mergeEvidence(first,[{url:'https://docs.example.com/a',content:'second'}],'c','q2',1);assert.equal(next[0].sourceType,'primary_candidate');assert.notEqual(first[0].evidenceId,next[0].evidenceId)});
test('model ID validation',async()=>{const {modelId}=await import('../src/services/clients.js');assert.equal(modelId('models/gemini-2.5-flash'),'gemini-2.5-flash');assert.throws(()=>modelId('Gemini 3.5 Flash'))});
test('provider error exposes status without secret body and does not retry 400',async()=>{const {createClients}=await import('../src/services/clients.js');let calls=0;const c=createClients({geminiKey:'secret',model:'gemini-test',tavilyKey:'secret',fetchImpl:async()=>{calls++;return new Response('secret',{status:400})}});const budget=new Budget(defaults,new AbortController().signal);await assert.rejects(c.llm({instruction:'test',data:{},schema:{parse:x=>x},budget}),/gemini_http_400/);assert.equal(calls,1)});
test('individual validation preserves valid rows and rejects invented quotes', async()=>{const {inspectAssessments}=await import('../src/services/evidence.js');const es=mergeEvidence(evidence,[{url:'https://example.org/b',content:'Other evidence'}],'c1','q',8);const good={evidenceId:es[0].evidenceId,stance:'contradicts',relevantQuote:es[0].excerpt};const bad={evidenceId:es[1].evidenceId,stance:'supports',relevantQuote:'invented'};const r=inspectAssessments([good,bad],es);assert.deepEqual(r.valid,[good]);assert.equal(r.missing.length,1);assert.ok(r.issues.includes('quote_mismatch'));assert.equal(inspectAssessments([good,good],es).valid.length,0)});

test('direct opposition and direct support remain conflicting',()=>assert.equal(finalize({assessments:[{stance:'supports',evidenceId:'a'},{stance:'contradicts',evidenceId:'b'}]},'sufficient_evidence').verdict,'conflicting_evidence'));
test('direct support with partial support remains supported',()=>assert.equal(finalize({assessments:[{stance:'supports',evidenceId:'a'},{stance:'partially_supports',evidenceId:'b'}]},'sufficient_evidence').verdict,'supported'));
test('regional duplicate article URLs collapse',()=>assert.equal(mergeEvidence([],[{url:'http://www.businessinsider.com/a',content:'one'},{url:'https://www.businessinsider.com/a?IR=T&r=US',content:'two'}],'c','q',8).length,1));

test('incomplete coverage requires decisive diverse evidence and critic approval', async()=>{
 const {coverageAllowsVerdict}=await import('../src/graph/router.js');
 const es=Array.from({length:8},(_,i)=>({evidenceId:String(i),domain:`source${i}.example`}));
 const assessments=es.slice(0,6).map(e=>({evidenceId:e.evidenceId,stance:'contradicts'}));
 const s={evidence:es,assessments,verifiable:true,researchRound:1,criticReview:{needsMoreResearch:false}};
 const b=new Budget(defaults,new AbortController().signal);
 assert.equal(coverageAllowsVerdict(s),true);assert.equal(route(s,b,defaults),'sufficient_evidence');
 assert.equal(finalize(s,'sufficient_evidence').verdict,'contradicted');assert.equal(finalize(s,'sufficient_evidence').assessmentCoverage.validated,6);
 assert.equal(coverageAllowsVerdict({...s,assessments:assessments.slice(0,5)}),false);
 assert.equal(coverageAllowsVerdict({...s,assessments:[...assessments.slice(0,5),{...assessments[5],stance:'supports'}]}),false);
 assert.equal(coverageAllowsVerdict({...s,evidence:es.map(e=>({...e,domain:'same.example'}))}),false);
 assert.notEqual(route({...s,criticReview:{needsMoreResearch:true}},b,defaults),'sufficient_evidence');
});
test('malformed row cannot erase valid evidence or bypass quote validation',async()=>{const {inspectAssessments}=await import('../src/services/evidence.js');const good={evidenceId:evidence[0].evidenceId,stance:'contradicts',relevantQuote:'dynamically typed'};assert.equal(inspectAssessments([null,good],evidence).valid.length,1);assert.equal(inspectAssessments([{...good,relevantQuote:123}],evidence).valid.length,0);assert.equal(inspectAssessments([good,{evidenceId:good.evidenceId}],evidence).valid.length,0)});
test('known alternate document formats collapse',()=>{assert.equal(mergeEvidence([],[{url:'https://www.rfc-editor.org/rfc/rfc9110.pdf',content:'one'},{url:'https://rfc-editor.org/rfc/rfc9110',content:'two'}],'c','q',8).length,1);assert.equal(mergeEvidence([],[{url:'https://realpython.com/videos/dynamic-vs-static',content:'one'},{url:'https://realpython.com/lessons/dynamic-vs-static',content:'two'}],'c','q',8).length,1)});
