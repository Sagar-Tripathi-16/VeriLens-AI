# Local acceptance gates

1. Install both dependency trees; retain lockfiles. Run npm audit in each. Run backend npm test and npm run test:graph; frontend npm test and npm run build.
2. In backend PowerShell set `$env:TEST_MONGODB_URI="your dedicated test MongoDB URI"` and run `npm run test:integration`. The test creates and drops a uniquely named database. Never use production credentials.
3. Start both servers. Test public sample, register, logout, login, refresh protected route, wrong password, invalid input, history, JSON export, cancellation and reconnect after temporarily disconnecting network. Test another account cannot access the first account's run ID.
4. Run the evaluation fixtures individually over multiple days or adjust local daily limits responsibly. Record verdict, actual source URLs, exact excerpts, whether evidence supports the verdict, latency and request counts. Expected categories are review guidance, not guaranteed live outcomes. Do not report accuracy without manual review.
5. Check narrow mobile viewport, keyboard navigation, loading/error states, expired sessions, provider failure and backend restart. Check no secrets in Git or frontend bundle.
6. Before deployment, verify HTTPS proxy cookie and SSE behavior, real provider quotas and security audit. A passing unit suite alone is insufficient.

## Part 7 changes
Cleaned frontend imports, formatted JS/JSX using TypeScript printer, guarded stale initial authentication responses, required explicit critic sufficiency decision, disabled SSE caching, constrained error status values, expanded environment template and added evaluation fixtures. No new product features.
