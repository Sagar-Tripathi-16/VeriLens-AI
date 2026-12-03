export const label = s => String(s ?? 'unknown').replaceAll('_', ' ').replaceAll('.', ' ');
export function safeUrl(s) { try {
    const u = new URL(s);
    const host = u.hostname.toLowerCase().replace(/\.$/, '');
    const publicHost = host.includes('.') && !host.startsWith('[') && !/^\d+\.\d+\.\d+\.\d+$/.test(host) && !/\.(local|localhost|internal|lan|home)$/.test(host);
    return ['https:', 'http:'].includes(u.protocol) && !u.username && !u.password && publicHost ? u.href : null;
}
catch {
    return null;
} }
export const terminal = s => ['completed', 'partial', 'failed', 'cancelled'].includes(s);
export const eventTypes = ['investigation.started', 'claims.extracted', 'claim.started', 'search.started', 'search.completed', 'evaluation.completed', 'research.refined', 'provider.retry', 'assessment.repair.started', 'assessment.repair.completed', 'claim.interrupted', 'claim.finalized', 'investigation.completed', 'investigation.partial', 'investigation.failed', 'investigation.cancelled'];

export const verdictOf = c => /^(provider_or_validation_failure|execution_failure|search_failure|cancelled_or_timeout|gemini_|tavily_|assessment_validation|daily_allowance|llmCalls_exhausted|searchCalls_exhausted)/.test(c.terminationReason ?? '') ? 'interrupted' : c.verdict;
export const conclusion = c => verdictOf(c) === 'interrupted' ? 'Assessment interrupted. Retrieved sources are not a completed verification.' : ({supported:'Retrieved evidence supports this claim.',contradicted:'Retrieved evidence contradicts this claim.',partially_supported:'Retrieved evidence supports only part of this claim.',conflicting_evidence:'Retrieved evidence contains conflicting findings.',not_verifiable:'This statement was classified as not objectively testable.',insufficient_evidence:'The assessed evidence does not establish a conclusive verdict.'}[c.verdict] ?? 'No conclusion available.');

const reasons = {
    gemini_http_503: 'The AI provider is temporarily unavailable. Please try again later.',
    gemini_http_429: 'The AI provider rate limit was reached. Please try again later.',
    tavily_http_429: 'The search provider rate limit was reached. Please try again later.',
    cancelled_or_timeout: 'The investigation was cancelled or reached its time limit.',
    budget_exhausted: 'The allocated research budget was reached.',
    daily_allowance: 'The shared daily API allowance was exhausted.',
    assessment_validation_incomplete: 'Some evidence assessments could not be validated.',
    no_new_queries: 'No additional research queries were identified.',
    round_limit: 'The maximum research rounds were reached.',
    insufficient_evidence: 'The available evidence was insufficient.',
    search_failure: 'Evidence retrieval could not be completed.',
    execution_failure: 'An unexpected execution error interrupted this assessment.',
    provider_or_validation_failure: 'A provider or response validation error interrupted this assessment.'
};
export function reasonMessage(code) {
    if (!code || ['sufficient_evidence', 'not_verifiable'].includes(code)) return '';
    if (Object.hasOwn(reasons, code)) return reasons[code];
    if (/^(gemini|tavily)_http_5\d\d$/.test(code)) return 'An external provider is temporarily unavailable.';
    if (/^(gemini|tavily)_network_failure$/.test(code)) return 'Unable to communicate with an external provider.';
    if (/^(gemini|tavily)_timeout$/.test(code)) return 'An external provider request timed out.';
    if (/^(gemini|tavily)_/.test(code)) return 'An external provider request or response could not be processed.';
    if (/^assessment_validation/.test(code)) return 'The evidence assessment could not be fully validated.';
    if (/^(llmCalls|searchCalls)_exhausted$/.test(code)) return reasons.budget_exhausted;
    return 'The investigation stopped before reaching a conclusive result.';
}
export function limitationMessage(value, reason) {
    if (value === reason) return '';
    if (/^(gemini_|tavily_|assessment_validation|provider_or_validation_failure|execution_failure|cancelled_or_timeout|daily_allowance|search_failure|llmCalls_exhausted|searchCalls_exhausted)/.test(value ?? '')) return reasonMessage(value);
    return String(value ?? '');
}
export function orderedEvidence(c) {
    const rank = {supports: 0, contradicts: 0, partially_supports: 1, neutral: 2, irrelevant: 3};
    const byId = new Map((c.assessments ?? []).map(a => [a.evidenceId, a.stance]));
    return [...(c.evidence ?? [])].sort((a,b) => (rank[byId.get(a.evidenceId)] ?? 4) - (rank[byId.get(b.evidenceId)] ?? 4));
}

export function runErrorMessage(value) {
    const raw = String(value ?? '');
    const code = raw.match(/\((gemini_[a-z0-9_]+|tavily_[a-z0-9_]+|execution_failure|daily_allowance|cancelled_or_timeout)\)$/)?.[1];
    return code ? reasonMessage(code) : raw;
}
export function claimStatus(events, claimId, reportClaim) {
    if (reportClaim) return label(verdictOf(reportClaim));
    const latest = events.filter(e => e.claimId === claimId).at(-1);
    if (!latest) return 'Queued';
    return ({ 'claim.started': 'Planning research', 'search.started': 'Retrieving evidence', 'search.completed': 'Evidence retrieved', 'evaluation.completed': 'Reviewing assessment', 'research.refined': 'Refining research', 'assessment.repair.started': 'Rechecking assessment', 'assessment.repair.completed': 'Reviewing assessment', 'claim.interrupted': 'Assessment interrupted', 'claim.finalized': label(latest.verdict) })[latest.type] ?? label(latest.type);
}
