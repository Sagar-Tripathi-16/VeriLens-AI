export const mockClients = { async llm({ instruction, data, schema, budget }) { budget.reserve('llmCalls'); let result; if (instruction.startsWith('Extract'))
        result = { claims: [{ originalText: data.text, normalizedClaim: data.text, verifiable: true }] };
    else if (instruction.startsWith('Generate'))
        result = { queries: ['Python typing documentation'] };
    else if (instruction.startsWith('Assess'))
        result = { assessments: [{ evidenceId: data.evidence[0].evidenceId, stance: 'contradicts', relevantQuote: 'Python is dynamically typed.', explanation: 'Opposes static typing claim.', limitations: [] }] };
    else
        result = { needsMoreResearch: false, reason: 'Direct evidence', suggestedQueries: [] }; return schema.parse(result); }, async search(query, budget) { budget.reserve('searchCalls'); return [{ url: 'https://example.com/mock', title: 'Synthetic fixture', content: 'Python is dynamically typed.' }]; } };
