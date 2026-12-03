// Incomplete coverage requires at least 75% of retrieved items and two direct,
// independently hosted assessments agreeing in direction. This is a heuristic,
// not proof of source independence. The critic must still approve sufficiency.
export function coverageAllowsVerdict(s) {
 const evidence=s.evidence ?? [], assessments=s.assessments ?? [];
 if (assessments.length >= evidence.length) return true;
 if (assessments.length < Math.ceil(evidence.length * 0.75)) return false;
 const direct=assessments.filter(a=>['supports','contradicts'].includes(a.stance));
 if (!direct.length || new Set(direct.map(a=>a.stance)).size !== 1 || assessments.some(a=>a.stance==='partially_supports')) return false;
 return new Set(direct.map(a=>evidence.find(e=>e.evidenceId===a.evidenceId)?.domain?.replace(/^www\./,'' )).filter(Boolean)).size >= 2;
}
export function route(s, budget, limits) { if (budget.signal.aborted)
    return 'cancelled_or_timeout'; if (s.failure)
    return s.failure; if (!s.verifiable)
    return 'not_verifiable'; const stances = new Set((s.assessments ?? []).map(a => a.stance)); const unresolvedMixture = stances.has('contradicts') && stances.has('partially_supports') && !stances.has('supports'); if (!unresolvedMixture && coverageAllowsVerdict(s) && s.criticReview?.needsMoreResearch === false && s.assessments.some(a => ['supports', 'contradicts', 'partially_supports'].includes(a.stance)))
    return 'sufficient_evidence'; if (s.researchRound >= 1 + limits.rounds)
    return coverageAllowsVerdict(s) ? 'round_limit' : 'assessment_validation_incomplete'; if (!s.criticReview) return 'assessment_validation_incomplete'; if (!s.criticReview.suggestedQueries?.length) return coverageAllowsVerdict(s) ? 'insufficient_evidence' : 'assessment_validation_incomplete'; if (budget.remaining('searchCalls') < 1 || budget.remaining('llmCalls') < 2)
    return coverageAllowsVerdict(s) ? 'budget_exhausted' : 'assessment_validation_incomplete'; return 'refine'; }
