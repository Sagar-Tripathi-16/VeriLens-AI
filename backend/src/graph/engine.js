import { Annotation, StateGraph, START, END } from '@langchain/langgraph';
import { agents } from '../agents/index.js';
import { Budget, parallelMap, partitionBudget } from '../services/budget.js';
import { mergeEvidence, inspectAssessments, finalize, normalize } from '../services/evidence.js';
import { route } from './router.js';
import { ProviderError } from '../services/clients.js';
import { defaults } from '../config/limits.js';
const State = Annotation.Root({ data: Annotation() });
export async function investigate(text, { clients, limits = { ...defaults }, signal, onEvent = () => { } }) {
    if (typeof text !== 'string' || !text.trim() || text.length > limits.inputLength)
        throw new Error('Invalid input');
    const started = Date.now();
    const timer = AbortSignal.timeout(limits.timeoutMs);
    const budget = new Budget(limits, signal ? AbortSignal.any([signal, timer]) : timer);
    const ai = agents(clients, budget);
    let seq = 0;
    const emit = (type, data = {}) => { try {
        onEvent({ id: ++seq, type, at: new Date().toISOString(), ...data });
    }
    catch { /* observers cannot break engine */ } };
    const node = (fn) => async ({ data }) => ({ data: await fn(data) });
    const guarded = (fn, scope = budget) => node(async (s) => { try {
        scope.check();
        return await fn(s);
    }
    catch (e) {
        const code = e instanceof ProviderError ? e.code : e.name === 'BudgetError' ? (e.message === 'Daily allowance exhausted' ? 'daily_allowance' : e.message) : 'assessment_validation';
        console.warn('VeriLens stage interrupted:', code);
        emit('claim.interrupted', { claimId: s.claimId, code });
        return { ...s, failure: code }; 
    } });
    const guardedNode = guarded, plainNode = node;
    const buildClaimGraph = (budget, remember) => {
        const track = fn => async (state) => { remember(state.data); const result = await fn(state); remember(result.data); return result; };
        const guarded = (fn) => track(guardedNode(fn, budget));
        const node = fn => track(plainNode(fn));
        const ai = agents(clients, budget);
        return new StateGraph(State)
            .addNode('plan', guarded(async (s) => { if (!s.verifiable)
            return s; const p = await ai.plan(s); return { ...s, pendingQueries: p.queries }; }))
            .addNode('search', guarded(async (s) => { let evidence = s.evidence; const executedQueries = [...s.executedQueries]; const queries = [...new Map(s.pendingQueries.map(q => [normalize(q).toLowerCase(), normalize(q)])).values()].filter(q => !executedQueries.some(x => x.toLowerCase() === q.toLowerCase())); if (!queries.length)
            return { ...s, failure: 'no_new_queries' }; for (const q of queries) {
            if (!budget.remaining('searchCalls'))
                break;
            emit('search.started', { claimId: s.claimId, query: q });
            let results; try { results = await clients.search(q, budget); } catch(e) { const code=e instanceof ProviderError ? e.code : e.name === "BudgetError" ? (e.message === 'Daily allowance exhausted' ? 'daily_allowance' : e.message) : "search_failure"; emit("claim.interrupted",{claimId:s.claimId,code}); return {...s,evidence,assessments:s.assessments.filter(a=>evidence.some(e=>e.evidenceId===a.evidenceId)),executedQueries,failure:code}; }
            executedQueries.push(q);
            evidence = mergeEvidence(evidence, results, s.claimId, q, limits.evidence);
            emit('search.completed', { claimId: s.claimId, sourcesFound: evidence.length });
        } return { ...s, evidence, assessments: s.assessments.filter(a => evidence.some(e => e.evidenceId === a.evidenceId)), executedQueries, researchRound: s.researchRound + 1 }; }))
            .addNode('evaluate', guarded(async (s) => { if (!s.evidence.length)
            return { ...s, assessments: [] }; let valid = [...s.assessments], missing = s.evidence.filter(e=>!valid.some(a=>a.evidenceId===e.evidenceId));
            for (let i = 0; i < 2 && missing.length; i++) {
                if (budget.remaining('llmCalls') <= 1) break;
                try {
                    const result = inspectAssessments((await ai.evaluate({...s, evidence: missing})).assessments, missing);
                    valid.push(...result.valid); missing = result.missing;
                    if (result.issues.length) console.warn('VeriLens assessment diagnostics:', result.issues.join(','), 'remaining:', missing.length);
                } catch (e) {
                    const code = e instanceof ProviderError ? e.code : e.name === 'BudgetError' ? (e.message === 'Daily allowance exhausted' ? 'daily_allowance' : e.message === 'cancelled_or_timeout' ? e.message : 'assessment_budget') : 'assessment_validation';
                    console.warn('VeriLens assessment interrupted:', code);
                    emit('claim.interrupted', {claimId:s.claimId, code});
                    if (valid.length && code !== "cancelled_or_timeout" && !budget.signal.aborted && budget.remaining("llmCalls") > 0) break;
                    return {...s, assessments:valid, failure:code === 'assessment_budget' ? 'assessment_validation_budget' : code};
                }
            }
            if (missing.length) {
                console.warn('VeriLens incomplete coverage:', valid.length, '/', s.evidence.length);
                if (!valid.length) { emit('claim.interrupted', {claimId:s.claimId, code:'assessment_validation_incomplete'}); return {...s, assessments:valid, failure:'assessment_validation_incomplete'}; }
            }
            emit('evaluation.completed', {claimId:s.claimId}); return {...s, assessments:valid}; }))
            .addNode('critic', guarded(async (s) => { let review = await ai.critique(s);
                let next = s;
                const flagged = s.evidence.filter(e => review.reassessEvidenceIds?.includes(e.evidenceId) && s.assessments.some(a => a.evidenceId === e.evidenceId));
                if (flagged.length && !s.stanceRepairAttempted && budget.remaining('llmCalls') >= 2) {
                    emit('assessment.repair.started', { claimId: s.claimId });
                    const repaired = inspectAssessments((await ai.evaluate({ ...s, evidence: flagged, repairContext: { reason: review.reason, previous: s.assessments.filter(a => flagged.some(e => e.evidenceId === a.evidenceId)) } })).assessments, flagged);
                    const repairedIds = new Set(repaired.valid.map(a => a.evidenceId));
                    next = { ...s, stanceRepairAttempted: true, assessments: [...s.assessments.filter(a => !repairedIds.has(a.evidenceId)), ...repaired.valid] };
                    review = await ai.critique(next);
                    if (repaired.missing.length) review = { ...review, needsMoreResearch: true, reason: 'Some flagged evidence assessments could not be repaired.' };
                    emit('assessment.repair.completed', { claimId: s.claimId });
                }
                if (review.reassessEvidenceIds?.some(id => next.assessments.some(a => a.evidenceId === id))) review = { ...review, needsMoreResearch: true };
                return { ...next, criticReview: review, unresolvedQuestions: review.needsMoreResearch ? [review.reason] : [] }; }))
            .addNode('refine', node(async (s) => { emit('research.refined', { claimId: s.claimId }); return { ...s, pendingQueries: s.criticReview.suggestedQueries }; }))
            .addNode('finish', node(async (s) => { const reason=route(s,budget,limits); if(reason==='assessment_validation_incomplete') emit('claim.interrupted',{claimId:s.claimId,code:reason}); const result = finalize(s, reason); emit('claim.finalized', { claimId: s.claimId, verdict: result.verdict, result }); return { ...s, result }; }))
            .addEdge(START, 'plan')
            .addConditionalEdges('plan', ({ data: s }) => s.failure || !s.verifiable ? 'finish' : 'search', ['finish', 'search'])
            .addConditionalEdges('search', ({ data: s }) => s.failure ? 'finish' : 'evaluate', ['finish', 'evaluate'])
            .addConditionalEdges('evaluate', ({ data: s }) => s.failure ? 'finish' : 'critic', ['finish', 'critic'])
            .addConditionalEdges('critic', ({ data: s }) => route(s, budget, limits) === 'refine' ? 'refine' : 'finish', ['refine', 'finish'])
            .addEdge('refine', 'search').addEdge('finish', END).compile();
    };
    const parent = new StateGraph(State).addNode('extract', node(async (s) => { const extracted = await ai.extract(text); const grounded = extracted.claims.filter(c => normalize(text).includes(normalize(c.originalText))); const unique = [...new Map(grounded.map(c=>[normalize(c.normalizedClaim).toLowerCase(),c])).values()]; const truncated=extracted.truncated===true || unique.length>limits.claims; const claims = unique.slice(0, limits.claims).map((c, i) => ({ ...c, claimId: `c${i + 1}` })); emit('claims.extracted', { count: claims.length, claims, truncated }); return { ...s, claims, truncated, extractionOmissions: extracted.claims.length-grounded.length }; }))
        .addNode('dispatch', node(async (s) => { const shares = partitionBudget(budget, s.claims.length); return { ...s, results: await parallelMap(s.claims, Math.min(limits.concurrency, 2), async (c, i) => { emit('claim.started', { claimId: c.claimId }); const initial = { ...c, evidence: [], assessments: [], executedQueries: [], pendingQueries: [], unresolvedQuestions: [], researchRound: 0 }; let last = initial; try {
            return (await buildClaimGraph(shares[i], state => { last = state; }).invoke({ data: initial }, { recursionLimit: 40 })).data.result;
        }
        catch {
            const result = finalize(last, 'execution_failure');
            emit('claim.finalized', { claimId: c.claimId, verdict: result.verdict, result });
            return result;
        } }) }; }))
        .addEdge(START, 'extract').addEdge('extract', 'dispatch').addEdge('dispatch', END).compile();
    emit('investigation.started');
    try {
        const { data } = await parent.invoke({ data: {} }, { recursionLimit: 10 });
        const partial = data.truncated || data.extractionOmissions || !data.claims.length || data.results.some(r => !['sufficient_evidence', 'not_verifiable'].includes(r.terminationReason));
        const status = signal?.aborted ? 'cancelled' : partial || timer.aborted ? 'partial' : 'completed';
        const report = { status, claims: data.results, extractionTruncated: data.truncated, extractionOmissions: data.extractionOmissions, metrics: { ...budget.counts, durationMs: Date.now() - started } };
        emit(`investigation.${status}`);
        return report;
    }
    catch (e) {
        emit('investigation.failed', {code:e instanceof ProviderError ? e.code : e.name==='BudgetError' ? e.message : 'execution_failure'});
        throw e;
    }
}
