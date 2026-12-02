# V0.9.0 final development candidate

- Exact-proposition evaluator and critic instructions; partial support no longer counts as direct support or creates a conflict by itself. Mixed partial support and opposition abstains unless clarified. Direct support and opposition still conflict.
- Duplicate article URL handling across scheme and www variants, with specific Business Insider regional redirect parameter handling. Not a general source-independence guarantee.
- Local Google DNS override before MongoDB connection, opt-out USE_GOOGLE_DNS=false; production retains platform DNS.
- Print report: A4 layout, metric tiles, color-coded verdicts, compact linked source domains, selected evidence covering both sides, common limitations near beginning. Browser print headers must be disabled manually. Raw JSON unchanged as export mechanism; new reports separate partial support IDs.
- 20 backend core tests and 5 frontend helper tests passed. Graph suite could not start because LangGraph is not installed in this environment. Browser rendering, PDF pagination, live providers, dependency audit and production build remain unverified.
- The original JSON demonstrated four contradicting, three partially supporting and one neutral assessment for the typing claim. The updated aggregation alone abstains on these old classifications; a new live evaluation is needed to demonstrate corrected stance classification. No test-specific verdict override.

## Acceptance
Run backend and frontend commands in README. Repeat the three-claim regression if quota permits, then test five distinct factual claims. Inspect all verdicts and citations, report export, history, demo and mobile layout. Do not deploy until build and integration tests pass. A completed investigation is not a guarantee of factual accuracy.
