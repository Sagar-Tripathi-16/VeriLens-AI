import { createHash } from 'node:crypto';
const hash = s => createHash('sha256').update(s).digest('hex');
export const normalize = s => String(s ?? '').normalize('NFKC').replace(/\s+/g, ' ').trim();
// Reject local/internal hostnames and literal IPs in user-facing source links.
// This is a URL hygiene check, not a DNS or SSRF security boundary.
function isPublicSourceHost(hostname) {
    const host = hostname.toLowerCase().replace(/\.$/, '');
    return host.includes('.') && !host.startsWith('[') && !/^\d+\.\d+\.\d+\.\d+$/.test(host)
        && !/\.(local|localhost|internal|lan|home)$/.test(host);
}
export function canonicalUrl(raw) { try {
    const u = new URL(raw);
    if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password || !isPublicSourceHost(u.hostname))
        return null;
    u.hash = '';
    for (const k of [...u.searchParams.keys()])
        if (/^utm_|^(fbclid|gclid)$/i.test(k) || (/^(www\.)?businessinsider\.com$/i.test(u.hostname) && /^(ir|r)$/i.test(k)))
            u.searchParams.delete(k);
    u.searchParams.sort();
    return u.href;
}
catch {
    return null;
} }
export function sourceHint(url) { const u = new URL(url); return /(^|\.)gov(\.[a-z]{2})?$/.test(u.hostname) || /^(docs|developer|peps|typing|standards)\./.test(u.hostname) ? 'primary_candidate' : 'unknown'; }
function documentKey(url) { const u = new URL(url); let path = u.pathname.replace(/\/$/, '').replace(/\.pdf$/i, ''); if (u.hostname.replace(/^www\./,'') === 'realpython.com') path = path.replace(/^\/(videos|lessons)\//, '/media/'); return u.hostname.replace(/^www\./,'') + path + u.search; }
function rank(e) { return (e.retrievalScore ?? 0) + (e.sourceType === 'primary_candidate' ? 0.25 : 0); }
export function mergeEvidence(existing, results, claimId, query, cap) { const out = [...existing]; for (const r of results) {
    
    const url = canonicalUrl(r.url);
    const excerpt = normalize(r.content).slice(0, 1100);
    if (!url || !excerpt)
        continue;
    const contentHash = hash(excerpt.toLowerCase());
    if (out.some(e => e.url === url || e.contentHash === contentHash || documentKey(e.url) === documentKey(url) || (new URL(e.url).hostname.replace(/^www\./, '') === new URL(url).hostname.replace(/^www\./, '') && new URL(e.url).pathname.replace(/\/$/, '') === new URL(url).pathname.replace(/\/$/, '') && new URL(e.url).search === new URL(url).search)))
        continue;
    out.push({ evidenceId: `${claimId}-ev-${hash(url).slice(0, 16)}`, claimId, url, title: normalize(r.title).slice(0, 300), domain: new URL(url).hostname, excerpt, contentHash, retrievalQuery: query, retrievedAt: new Date().toISOString(), publishedAt: null, sourceType: sourceHint(url), retrievalScore: Number.isFinite(r.score) ? r.score : 0 });
} return out.sort((a,b) => rank(b) - rank(a)).slice(0, cap); }
// Preserve only independently valid rows; ambiguous duplicate IDs are rejected.
export function inspectAssessments(items, evidence) {
    const counts = new Map();
    for (const a of items) counts.set(a?.evidenceId, (counts.get(a?.evidenceId) ?? 0) + 1);
    const valid = [], issues = [];
    for (const a of items) {
        if (!a || typeof a !== "object") { issues.push("invalid_row"); continue; }
        const e = evidence.find(x => x.evidenceId === a?.evidenceId);
        const code = !e ? 'unknown_id' : counts.get(a.evidenceId) > 1 ? 'duplicate_id' : !['supports','contradicts','partially_supports','neutral','irrelevant'].includes(a.stance) ? 'invalid_stance' : typeof a.relevantQuote !== "string" || !normalize(a.relevantQuote) || !normalize(e.excerpt).includes(normalize(a.relevantQuote)) ? 'quote_mismatch' : null;
        if (code) issues.push(code); else valid.push(a);
    }
    const missing = evidence.filter(e => !valid.some(a => a.evidenceId === e.evidenceId));
    if (missing.length) issues.push('missing_assessment');
    return {valid, missing, issues};
}
export function validateAssessments(items, evidence) { const seen = new Set(); for (const a of items) {
    const e = evidence.find(x => x.evidenceId === a.evidenceId);
    if (!['supports', 'contradicts', 'partially_supports', 'neutral', 'irrelevant'].includes(a.stance) || !e || seen.has(a.evidenceId) || typeof a.relevantQuote !== "string" || !normalize(a.relevantQuote) || !normalize(e.excerpt).includes(normalize(a.relevantQuote)))
        throw new Error('Invalid evidence reference or quotation');
    seen.add(a.evidenceId);
} if (seen.size !== evidence.length) throw new Error("Incomplete evidence assessment"); return items; }
export function finalize(state, reason) { const a = state.assessments ?? []; const support = a.filter(x => x.stance === 'supports').map(x => x.evidenceId); const oppose = a.filter(x => x.stance === 'contradicts').map(x => x.evidenceId); const partial = a.filter(x => x.stance === 'partially_supports').map(x => x.evidenceId); let verdict = 'insufficient_evidence'; if (isInterrupted(reason)) verdict = 'interrupted'; else if (state.verifiable === false)
    verdict = 'not_verifiable';
else if (support.length && oppose.length)
    verdict = 'conflicting_evidence';
else if (reason === 'sufficient_evidence') {
    if (support.length)
        verdict = 'supported';
    else if (oppose.length && !partial.length)
        verdict = 'contradicted';
    else if (partial.length && !oppose.length)
        verdict = 'partially_supported';
} return { claimId: state.claimId, claim: state.normalizedClaim, originalText: state.originalText, verdict, supportingEvidenceIds: support, partiallySupportingEvidenceIds: partial, contradictingEvidenceIds: oppose, evidence: state.evidence ?? [], assessments: a, limitations: [...(state.unresolvedQuestions ?? []), ...((state.evidence?.length ?? 0) > a.length ? [`Validated ${a.length} of ${state.evidence.length} retrieved evidence items; unvalidated items excluded from verdict.`] : []), ...(reason === 'sufficient_evidence' ? [] : [reason]), 'Assessment uses retrieved excerpts; source independence and accuracy are not guaranteed.'], assessmentCoverage: { validated: a.length, retrieved: state.evidence?.length ?? 0 }, researchRounds: state.researchRound ?? 0, terminationReason: reason }; }

export const isInterrupted = reason => /^(provider_or_validation_failure|execution_failure|search_failure|cancelled_or_timeout|gemini_|tavily_|assessment_validation|daily_allowance|llmCalls_exhausted|searchCalls_exhausted)/.test(reason ?? '');
