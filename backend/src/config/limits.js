export const defaults = Object.freeze({ inputLength: 5000, claims: 5, rounds: 2, searchCalls: 15, llmCalls: 24, evidence: 8, concurrency: 3, timeoutMs: 120000 });
export function limitsFromEnv(env = process.env) {
    const keys = { inputLength: 'MAX_INPUT_LENGTH', claims: 'MAX_CLAIMS', rounds: 'MAX_RESEARCH_ROUNDS', searchCalls: 'MAX_SEARCH_CALLS', llmCalls: 'MAX_LLM_CALLS', evidence: 'MAX_EVIDENCE_PER_CLAIM', concurrency: 'MAX_CONCURRENT_CLAIMS', timeoutMs: 'RUN_TIMEOUT_MS' };
    return Object.fromEntries(Object.entries(keys).map(([k, v]) => { const n = env[v] === undefined ? defaults[k] : Number(env[v]); if (!Number.isSafeInteger(n) || n < (k === 'rounds' ? 0 : 1) || n > defaults[k])
        throw new Error(`Invalid ${v}`); return [k, n]; }));
}
