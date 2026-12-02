export const label = s => String(s ?? 'unknown').replaceAll('_', ' ').replaceAll('.', ' ');
export function safeUrl(s) { try {
    const u = new URL(s);
    return ['https:', 'http:'].includes(u.protocol) && !u.username && !u.password ? u.href : null;
}
catch {
    return null;
} }
export const terminal = s => ['completed', 'partial', 'failed', 'cancelled'].includes(s);
export const eventTypes = ['investigation.started', 'claims.extracted', 'claim.started', 'search.started', 'search.completed', 'evaluation.completed', 'research.refined', 'claim.interrupted', 'claim.finalized', 'investigation.completed', 'investigation.partial', 'investigation.failed', 'investigation.cancelled'];

export const verdictOf = c => /^(provider_or_validation_failure|execution_failure|cancelled_or_timeout|gemini_|tavily_|assessment_validation|daily_allowance|llmCalls_exhausted|searchCalls_exhausted)/.test(c.terminationReason ?? '') ? 'interrupted' : c.verdict;
export const conclusion = c => verdictOf(c) === 'interrupted' ? 'Assessment interrupted. Retrieved sources are not a completed verification.' : ({supported:'Retrieved evidence supports this claim.',contradicted:'Retrieved evidence contradicts this claim.',partially_supported:'Retrieved evidence supports only part of this claim.',conflicting_evidence:'Retrieved evidence contains conflicting findings.',not_verifiable:'This statement was classified as not objectively testable.',insufficient_evidence:'The assessed evidence does not establish a conclusive verdict.'}[c.verdict] ?? 'No conclusion available.');
