import test from 'node:test';
import assert from 'node:assert/strict';
import { investigate } from '../src/graph/engine.js';
import { mockClients } from './fixtures/mock.js';
test('mock graph end to end', async () => { const report = await investigate('Python is statically typed.', { clients: mockClients }); assert.equal(report.status, 'completed'); assert.equal(report.claims[0].verdict, 'contradicted'); assert.equal(report.metrics.searchCalls, 1); });
test('three claims with isolated provider failure', async () => {
 const text='First claim. Second claim. Third claim.';
 const clients={...mockClients,async llm(args){if(args.instruction.startsWith('Extract')){args.budget.reserve('llmCalls');return args.schema.parse({claims:text.match(/[^.]+\./g).map(x=>({originalText:x.trim(),normalizedClaim:x.trim(),verifiable:true}))})}if(args.instruction.startsWith('Assess')&&args.data.claim==='Second claim.'){args.budget.reserve('llmCalls');const {ProviderError}=await import('../src/services/clients.js');throw new ProviderError('gemini_http_429')}return mockClients.llm(args)}};
 const report=await investigate(text,{clients});assert.equal(report.status,'partial');assert.deepEqual(report.claims.map(c=>c.verdict),['contradicted','interrupted','contradicted']);assert.ok(report.metrics.llmCalls<=24);
});
test('targeted repair requests only missing evidence', async()=>{let batches=[];const clients={...mockClients,async search(q,b){b.reserve('searchCalls');return [{url:'https://example.com/a',content:'Python is dynamically typed.'},{url:'https://example.com/b',content:'Python supports dynamic typing.'}]},async llm(args){if(!args.instruction.startsWith('Assess'))return mockClients.llm(args);args.budget.reserve('llmCalls');batches.push(args.data.evidence.length);return args.schema.parse({assessments:args.data.evidence.map((e,i)=>({evidenceId:e.evidenceId,stance:'contradicts',relevantQuote:batches.length===1&&i===1?'invented':e.excerpt,explanation:'Direct evidence',limitations:[]}))})}};const r=await investigate('Python is statically typed.',{clients});assert.deepEqual(batches,[2,1]);assert.equal(r.claims[0].verdict,'contradicted');assert.equal(r.claims[0].assessments.length,2)});
test('incomplete repair can reach critic with sufficient validated coverage',async()=>{const clients={...mockClients,async search(q,b){b.reserve('searchCalls');return Array.from({length:4},(_,i)=>({url:`https://source${i}.example/a`,content:`Python is dynamically typed. Source ${i}.`}))},async llm(args){if(!args.instruction.startsWith('Assess'))return mockClients.llm(args);args.budget.reserve('llmCalls');return args.schema.parse({assessments:args.data.evidence.map(e=>({evidenceId:e.evidenceId,stance:'contradicts',relevantQuote:e.domain==='source3.example'?'invented':e.excerpt,explanation:'Direct evidence',limitations:[]}))})}};const r=await investigate('Python is statically typed.',{clients});assert.equal(r.claims[0].verdict,'contradicted');assert.deepEqual(r.claims[0].assessmentCoverage,{validated:3,retrieved:4})});

test('critic repairs only flagged stance when budget permits', async () => {
    const batches = [], events = [];
    let reviews = 0;
    const clients = { ...mockClients,
        async search(q, budget) {
            budget.reserve('searchCalls');
            return [{ url: 'https://example.com/a', content: 'Python is dynamically typed.' }, { url: 'https://example.org/b', content: 'Python supports dynamic typing.' }];
        },
        async llm(args) {
            if (args.instruction.startsWith('Assess')) {
                args.budget.reserve('llmCalls');
                batches.push(args.data.evidence.length);
                if (batches.length === 2) assert.ok(args.data.repairContext.previous.length === 1);
                return args.schema.parse({ assessments: args.data.evidence.map((e,i) => ({ evidenceId: e.evidenceId, stance: batches.length === 1 && i === 0 ? 'partially_supports' : 'contradicts', relevantQuote: e.excerpt, explanation: 'Evidence contradicts the claim.', limitations: [] })) });
            }
            if (args.instruction.startsWith('Review')) {
                args.budget.reserve('llmCalls');
                reviews++;
                return args.schema.parse(reviews === 1 ? { needsMoreResearch: true, reason: 'Stance does not match explanation.', suggestedQueries: [], reassessEvidenceIds: [args.data.assessments[0].evidenceId] } : { needsMoreResearch: false, reason: 'Consistent evidence.', suggestedQueries: [], reassessEvidenceIds: [] });
            }
            return mockClients.llm(args);
        }
    };
    const r = await investigate('Python is statically typed.', { clients, onEvent: e => events.push(e) });
    assert.deepEqual(batches, [2, 1]);
    assert.equal(reviews, 2);
    assert.equal(r.claims[0].verdict, 'contradicted');
    assert.equal(r.metrics.searchCalls, 1);
    assert.equal(events.filter(e => e.type === 'assessment.repair.started').length, 1);
    assert.equal(events.filter(e => e.type === 'assessment.repair.completed').length, 1);
});

test('extraction over requested limit is truncated without rejecting the whole response', async () => {
    const { defaults } = await import('../src/config/limits.js');
    const text = 'A. B. C. D. E. F.';
    const clients = { ...mockClients, async llm(args) {
        if (!args.instruction.startsWith('Extract')) return mockClients.llm(args);
        args.budget.reserve('llmCalls');
        return args.schema.parse({ claims: text.match(/[^.]+\./g).map(x => ({ originalText: x.trim(), normalizedClaim: x.trim(), verifiable: true })) });
    } };
    const r = await investigate(text, { clients, limits: { ...defaults, claims: 3 } });
    assert.equal(r.claims.length, 3);
    assert.equal(r.extractionTruncated, true);
    assert.equal(r.status, 'partial');
});
