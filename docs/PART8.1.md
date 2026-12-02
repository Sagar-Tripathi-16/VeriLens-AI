# Part 8.1 corrective update
Copy the working backend .env from Part 8. Install dependencies in both folders, run npm test in each, npm run test:graph in backend and npm run build in frontend. Start backend and frontend as before.

Changes: individual citation validation, one targeted repair pass within the existing claim budget, sanitized reason codes, preservation of validated rows on failure, clearer partial-run UI, compact print report (up to three evidence items per claim; full data in JSON). Citation checks remain mandatory. If any rows remain unvalidated the claim stays interrupted, conservatively. Browser print headers can be disabled in the print dialog. No new dependencies.

Verification: 17 backend unit tests and 4 frontend helper tests passed. Graph and print JavaScript syntax checked. Graph regression added but dependency unavailable locally; live APIs, browser rendering and build remain pending. Original exact invalid model response is unavailable. Test the same three claims and inspect diagnostics if interrupted.
