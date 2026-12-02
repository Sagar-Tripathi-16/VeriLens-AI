import { modelId } from '../services/clients.js';
import { limitsFromEnv } from './limits.js';
export function configFromEnv(e = process.env) { const required = k => { if (!e[k])
    throw Error(`Missing ${k}`); return e[k]; }; const num = (k, d, max) => { const n = Number(e[k] ?? d); if (!Number.isInteger(n) || n < 1 || n > max)
    throw Error(`Invalid ${k}`); return n; }; const secret = required('JWT_SECRET'); if (secret.length < 32)
    throw Error('JWT_SECRET must be at least 32 characters'); return { mongo: required('MONGODB_URI'), secret, origin: required('FRONTEND_URL'), production: e.NODE_ENV === 'production', port: num('PORT', 5000, 65535), limits: limitsFromEnv(e), concurrent: num('MAX_CONCURRENT_RUNS', 2, 2), daily: { runs: num('DAILY_USER_RUN_LIMIT', 3, 100), searchCalls: num('DAILY_GLOBAL_SEARCH_LIMIT', 100, 10000), llmCalls: num('DAILY_GLOBAL_LLM_LIMIT', 150, 10000) }, provider: { geminiKey: required('GEMINI_API_KEY'), model: modelId(required('GEMINI_MODEL')), tavilyKey: required('TAVILY_API_KEY') } }; }
