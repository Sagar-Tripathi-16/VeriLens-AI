# VeriLens AI — Part 8 refinement candidate

Cumulative Part 7 source, with reliability and UI refinements. React/Vite + Express + LangGraph + Gemini + Tavily + MongoDB. Single backend instance. No credentials included.

## Windows / VS Code quick start
Install Node.js 22 LTS (22.16 or later) and npm. Open the extracted VeriLens-Part8 folder in VS Code. Use PowerShell in two terminals.

Terminal 1:
```powershell
cd backend
npm install
Copy-Item .env.example .env
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```
Edit backend/.env: paste the generated JWT secret, MongoDB Atlas URI (use a dedicated development database), Gemini key and an available Gemini model ID, and Tavily key. Allow your current IP in Atlas network access. Do not commit .env. Keep FRONTEND_URL=http://localhost:5173. Then:
```powershell
npm test
npm run test:graph
npm start
```
Open http://localhost:5000/api/health; expect status ok if MongoDB is connected.

Terminal 2 (from project root):
```powershell
cd frontend
npm install
npm test
npm run build
npm run dev -- --strictPort
```
Open http://localhost:5173 (not 127.0.0.1). Vite proxies /api to port 5000. Sample demo is public and uses no provider calls. Register, submit a simple claim, inspect actual events and evidence, export JSON, revisit history. See docs/TESTING.md for the remaining gates.

## Configuration and deployment
All provider keys stay in backend/.env. Limits in the template are maximum supported defaults; lowering them is allowed. Daily counters use UTC. Provider model availability and quotas must be checked with your own account. Run npm audit in both directories after installation; review fixes rather than blindly using --force. Commit generated package-lock.json files after a successful install. Production needs a same-origin HTTPS API proxy that preserves cookies, Origin and streaming SSE without buffering. Verify before publishing; no production proxy is supplied in this checkpoint.

## API
Under /api: POST auth/register, auth/login, auth/logout; GET auth/me, health, usage. POST investigations {text}; GET investigations?page=1, investigations/:id, investigations/:id/events (SSE), investigations/:id/export (JSON); POST investigations/:id/cancel; DELETE investigations/:id. Auth uses HttpOnly cookies. Mutation Origin must match FRONTEND_URL. Responses use success/data or error envelopes, except health, export and SSE. SSE supports Last-Event-ID and terminal snapshot.

## Known limitations
Search excerpts are not full-page verification. Citation integrity does not establish truth or source independence. Static per-claim budget shares are not redistributed. Single-instance worker, cooperative cancellation, separate admission/quota writes, polling SSE, no password reset or email verification. History filtering is page-local. No verified package lockfiles or live provider results. Do not deploy publicly until runtime gates pass.

## Upgrading from Part 7
Stop both old servers. Extract Part 8 separately. Copy only your existing backend/.env into the new backend (do not overwrite with the template). Keep the working API model ID. Existing MongoDB data remains compatible. Use the same setup commands above, skipping creation of a new .env if copied. Save PDF opens a printable report; choose Print / Save as PDF in the new window. See docs/PART8-VERIFICATION.md for changelog, verification limits and acceptance gates.

## Part 8.1
See [corrective update and verification](docs/PART8.1.md).

## Final V0.9.0 update

Google DNS is enabled for local development before MongoDB connection; set `USE_GOOGLE_DNS=false` to opt out. Production uses the platform resolver. Copy your existing backend `.env`. Run `npm install`, `npm audit`, `npm test`, `npm run test:graph` and `npm start` in backend; in frontend run `npm install`, `npm audit`, `npm test`, `npm run build`, `npm run dev -- --strictPort`.

PDF export uses browser print; disable Headers and footers. See docs/FINAL-VERIFICATION.md for changes and acceptance criteria.

## V0.9.1 core update
See [core reliability changelog and verification](docs/CORE-0.9.1.md).
