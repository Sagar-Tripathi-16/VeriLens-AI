export const defaults = Object.freeze({ inputLength: 5000, claims: 5, rounds: 2, searchCalls: 15, llmCalls: 24, evidence: 8, concurrency: 2, timeoutMs: 120000 });
export function limitsFromEnv(env = process.env) {
    const keys = { inputLength: 'MAX_INPUT_LENGTH', claims: 'MAX_CLAIMS', rounds: 'MAX_RESEARCH_ROUNDS', searchCalls: 'MAX_SEARCH_CALLS', llmCalls: 'MAX_LLM_CALLS', evidence: 'MAX_EVIDENCE_PER_CLAIM', concurrency: 'MAX_CONCURRENT_CLAIMS', timeoutMs: 'RUN_TIMEOUT_MS' };
    return Object.fromEntries(Object.entries(keys).map(([k, v]) => { const n = env[v] === undefined ? defaults[k] : Number(env[v]); if (!Number.isSafeInteger(n) || n < (k === 'rounds' ? 0 : 1) || n > (k === "concurrency" ? 3 : defaults[k]))
        throw new Error(`Invalid ${v}`); return [k, k === "concurrency" ? Math.min(n, defaults.concurrency) : n]; }));
}
