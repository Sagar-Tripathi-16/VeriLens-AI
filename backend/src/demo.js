import { investigate } from './graph/engine.js';
import { createClients } from './services/clients.js';
import { limitsFromEnv } from './config/limits.js';
const text = process.argv.slice(2).join(' ');
const clients = createClients({ geminiKey: process.env.GEMINI_API_KEY, model: process.env.GEMINI_MODEL, tavilyKey: process.env.TAVILY_API_KEY });
try { console.log(JSON.stringify(await investigate(text, { clients, limits: limitsFromEnv(), onEvent: e => console.error(JSON.stringify(e)) }), null, 2)); } catch(e) { console.error("Investigation failed:", e.code ?? e.name); process.exitCode=1; }
