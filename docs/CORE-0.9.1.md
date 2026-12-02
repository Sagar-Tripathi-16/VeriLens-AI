# V0.9.1 — Core reliability candidate

Frontend and PDF source unchanged from V0.9.0. No dependencies or API limits added. Local Google DNS workaround retained.

- Evaluation envelope accepts malformed individual rows, then validates each row independently using the original Zod row schema and exact normalized quotation checks. Invalid and duplicate IDs remain excluded.
- Targeted repair preserves validated rows across rounds. If repair is incomplete, the critic can review validated evidence. A conclusive verdict with incomplete coverage requires at least 75% coverage, two distinct agreeing hostnames, no opposite direct stance or partial support, and critic approval. Hostname diversity is a heuristic, not independent provenance. Missing evidence can still contain counterevidence.
- Atomic extraction prompt requests splitting independent propositions and reporting truncation. Report includes extractionTruncated and extractionOmissions; truncation is model-reported and cannot guarantee completeness. Five-claim cap unchanged. Compound claims still may occur; mixed partial support and contradiction remains inconclusive rather than forcing a verdict.
- Search failure preserves evidence from earlier successful queries. Known HTML/PDF and Real Python video/lesson URL variants collapse; this is not comprehensive semantic deduplication.
- Safe provider diagnostics at investigation level; CLI catches errors and exits nonzero. HTTP 503 cannot be eliminated by local code. Existing bounded retries retained.
- JSON and existing report limitations include assessment coverage. No UI redesign.

## Verification
23 backend unit tests and 5 frontend helper tests passed in Node 22.16.0. Backend JS syntax checks passed. Frontend directory compared unchanged. Full graph suite blocked by missing @langchain/langgraph in this environment; new graph regression added but not executed. No live provider calls, database integration, dependency audit, browser or production build verified here.

## Local acceptance
Copy your existing backend .env (do not share keys). Run npm install, npm audit, npm test, npm run test:graph, npm start in backend. Run npm install, npm test, npm run build, npm run dev -- --strictPort in frontend. Test five independent claims, then a compound HTTPS claim separately if allowance permits. Inspect verdicts and coverage; do not treat a partial result as a successful complete verification. Do not deploy if graph regressions fail.
