import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { z } from 'zod';
import { User, Investigation, UsageBudget } from './models/index.js';
import { reserveDaily, utcDay } from './services/daily.js';
const fail = (status, code, message) => Object.assign(new Error(message), { status, code });
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const ok = (res, data, status = 200) => res.status(status).json({ success: true, data });
const cookieName = 'verilens_session';
export function createApp(config, worker) {
    const app = express();
    app.disable('x-powered-by');
    if (config.production)
        app.set('trust proxy', 1);
    app.use(helmet());
    app.use('/api', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
    app.use(express.json({ limit: '32kb' }));
    app.use((req, res, next) => { const origin = req.get('origin'); if (origin === config.origin) {
        res.set('Access-Control-Allow-Origin', origin);
        res.set('Access-Control-Allow-Credentials', 'true');
        res.set('Access-Control-Allow-Headers', 'Content-Type');
        res.set('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
        res.vary('Origin');
    } if (req.method === 'OPTIONS')
        return res.sendStatus(origin === config.origin ? 204 : 403); if (!['GET', 'HEAD'].includes(req.method) && origin !== config.origin)
        return next(fail(403, 'ORIGIN_DENIED', 'Invalid request origin')); next(); });
    const cookie = { httpOnly: true, secure: config.production, sameSite: 'lax', path: '/api', maxAge: 3600000 };
    const session = (res, user) => { res.cookie(cookieName, jwt.sign({ sub: user.id }, config.secret, { expiresIn: '1h', algorithm: 'HS256' }), cookie); return { id: user.id, name: user.name, email: user.email }; };
    const auth = wrap(async (req, res, next) => { try {
        const raw = (req.headers.cookie ?? '').split(';').map(s => s.trim()).find(s => s.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
        const payload = jwt.verify(raw, config.secret, { algorithms: ['HS256'] });
        if (!mongoose.isValidObjectId(payload.sub))
            throw Error();
        req.userId = payload.sub;
    }
    catch {
        return next(fail(401, 'UNAUTHORIZED', 'Sign in required'));
    } next(); });
    const limiter = rateLimit({ windowMs: 60000, limit: 10, standardHeaders: true, legacyHeaders: false, message: { success: false, error: { code: 'RATE_LIMIT', message: 'Try again later' } } });
    const credentials = z.object({ email: z.string().email().max(254).transform(s => s.toLowerCase()), password: z.string().min(8).max(72).refine(s => Buffer.byteLength(s) <= 72) });
    app.post('/api/auth/register', limiter, wrap(async (req, res) => { const data = credentials.extend({ name: z.string().trim().min(1).max(80) }).parse(req.body); const user = await User.create({ email: data.email, name: data.name, passwordHash: await bcrypt.hash(data.password, 12) }); ok(res, session(res, user), 201); }));
    app.post('/api/auth/login', limiter, wrap(async (req, res) => { const data = credentials.parse(req.body); const user = await User.findOne({ email: data.email }).select('+passwordHash'); if (!user || !await bcrypt.compare(data.password, user.passwordHash))
        throw fail(401, 'INVALID_CREDENTIALS', 'Invalid credentials'); ok(res, session(res, user)); }));
    app.post('/api/auth/logout', (req, res) => { res.clearCookie(cookieName, { ...cookie, maxAge: undefined }); ok(res, null); });
    app.get('/api/auth/me', auth, wrap(async (req, res) => { const u = await User.findById(req.userId); if (!u)
        throw fail(401, 'UNAUTHORIZED', 'Sign in required'); ok(res, { id: u.id, name: u.name, email: u.email }); }));
    app.get('/api/health', (req, res) => res.status(mongoose.connection.readyState === 1 ? 200 : 503).json({ status: mongoose.connection.readyState === 1 ? 'ok' : 'unavailable' }));
    app.use('/api/investigations', auth);
    app.get('/api/usage', auth, wrap(async (req, res) => { const date = utcDay(); const u = await UsageBudget.findOne({ scope: req.userId, date }); ok(res, { remainingRuns: Math.max(0, config.daily.runs - (u?.runs ?? 0)), dailyRunLimit: config.daily.runs, maxClaims: config.limits.claims, maxInputLength: config.limits.inputLength, resetsAt: new Date(Date.parse(date + "T00:00:00Z") + 86400000).toISOString() }); }));
    app.post('/api/investigations', limiter, wrap(async (req, res) => { const { text } = z.object({ text: z.string().trim().min(1).max(config.limits.inputLength) }).parse(req.body); const run = await Investigation.create({ userId: req.userId, inputText: text, status: 'admitting', active: true }); try {
        await reserveDaily(req.userId, utcDay(), 'runs', config.daily.runs);
    }
    catch (e) {
        await Investigation.deleteOne({ _id: run.id });
        throw e;
    } await Investigation.updateOne({ _id: run.id }, { $set: { status: 'queued' } }); ok(res, { investigationId: run.id, status: 'queued' }, 202); void worker.pump().catch(console.error); }));
    app.get('/api/investigations', wrap(async (req, res) => { const page = z.coerce.number().int().min(1).max(1000).parse(req.query.page ?? 1); const items = await Investigation.find({ userId: req.userId }).select('-events -report').sort({ createdAt: -1 }).skip((page - 1) * 20).limit(20).lean(); ok(res, { items, page }); }));
    const owned = async (req) => { if (!mongoose.isValidObjectId(req.params.id))
        throw fail(404, 'NOT_FOUND', 'Investigation not found'); const run = await Investigation.findOne({ _id: req.params.id, userId: req.userId }); if (!run)
        throw fail(404, 'NOT_FOUND', 'Investigation not found'); return run; };
    app.get('/api/investigations/:id', wrap(async (req, res) => ok(res, await owned(req))));
    app.post('/api/investigations/:id/cancel', wrap(async (req, res) => { await owned(req); if (!await worker.cancel(req.params.id, req.userId))
        throw fail(409, 'NOT_ACTIVE', 'Investigation is not active'); ok(res, { requested: true }, 202); }));
    app.delete('/api/investigations/:id', wrap(async (req, res) => { await owned(req); const result = await Investigation.deleteOne({ _id: req.params.id, userId: req.userId, active: false }); if (!result.deletedCount)
        throw fail(409, 'ACTIVE_RUN', 'Cancel the investigation first'); ok(res, null); }));
    app.get('/api/investigations/:id/export', wrap(async (req, res) => { const run = await owned(req); if (run.active)
        throw fail(409, 'ACTIVE_RUN', 'Investigation is still running'); res.attachment(`verilens-${run.id}.json`).json({ inputText: run.inputText, status: run.status, report: run.report, error: run.error ?? null }); }));
    app.get('/api/investigations/:id/events', wrap(async (req, res) => { let run = await owned(req); let cursor = Number(req.get('Last-Event-ID') ?? req.query.after ?? 0); if (!Number.isSafeInteger(cursor) || cursor < 0)
        throw fail(400, 'INVALID_CURSOR', 'Invalid event cursor'); res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store, no-transform', 'X-Accel-Buffering': 'no' }); res.flushHeaders(); let closed = false; const streamDeadline = Date.now() + 60000; res.on('close', () => { closed = true; }); while (!closed && Date.now() < streamDeadline) {
        for (const e of run.events) {
            if (e.id > cursor) {
                res.write(`id: ${e.id}\nevent: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`);
                cursor = e.id;
            }
        }
        if (!run.active) {
            res.write(`event: snapshot\ndata: ${JSON.stringify({ status: run.status, report: run.report, error: run.error })}\n\n`);
            return res.end();
        }
        res.write(': heartbeat\n\n');
        await new Promise(r => setTimeout(r, 1000));
        if (closed)
            return;
        run = await Investigation.findOne({ _id: run.id, userId: req.userId });
        if (!run)
            return res.end();
    } return res.end(); }));
    app.use((req, res, next) => next(fail(404, 'NOT_FOUND', 'Endpoint not found')));
    app.use((e, req, res, next) => { if (res.headersSent)
        return res.end(); const status = e instanceof z.ZodError ? 400 : e.code === 11000 ? 409 : e.name === 'BudgetError' ? 429 : (Number.isInteger(e.status) && e.status >= 400 && e.status <= 599 ? e.status : 500); res.status(status).json({ success: false, error: { code: e instanceof z.ZodError ? 'INVALID_INPUT' : e.code === 11000 ? 'CONFLICT' : e.name === 'BudgetError' ? 'BUDGET_EXCEEDED' : typeof e.code === 'string' ? e.code : 'REQUEST_FAILED', message: status >= 500 ? 'Internal server error' : e instanceof z.ZodError ? 'Invalid input' : e.code === 11000 ? 'Account or active investigation already exists' : e.message } }); });
    return app;
}
