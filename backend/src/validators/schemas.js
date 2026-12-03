import { z } from 'zod';
const str = (max = 500) => z.string().trim().min(1).max(max);
export const extraction = z.object({ claims: z.array(z.object({ originalText: str(5000), normalizedClaim: str(800), verifiable: z.boolean() })).max(20), truncated: z.boolean().optional() });
export const planning = z.object({ queries: z.array(str(300)).min(1).max(2) });
export const assessmentRow = z.object({ evidenceId: str(100), stance: z.enum(['supports', 'contradicts', 'partially_supports', 'neutral', 'irrelevant']), relevantQuote: str(1200), explanation: str(800), limitations: z.array(str()).max(5) });
export const evaluation = z.object({ assessments: z.array(z.unknown()).max(32) });
export const critique = z.object({ needsMoreResearch: z.boolean(), reason: str(800), suggestedQueries: z.array(str(300)).max(2), reassessEvidenceIds: z.array(str(100)).max(8).optional() });
