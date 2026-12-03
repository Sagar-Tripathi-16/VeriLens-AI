import { Investigation } from '../models/index.js';
import { investigate } from '../graph/engine.js';
import { createClients } from './clients.js';
import { reserveDaily, utcDay } from './daily.js';
export function createWorker(config, { engine = investigate, clientFactory = createClients } = {}) {
    const active = new Map();
    let pumping = false;
    async function execute(run, controller) {
        let writes = Promise.resolve(), seq = 0;
        const results = [];
        const event = e => { if (e.result)
            results.push(e.result); const { result, ...safe } = e; writes = writes.then(() => Investigation.updateOne({ _id: run.id, active: true }, { $push: { events: { ...safe, id: ++seq } }, ...(result ? { $set: { 'report.claims': [...results] } } : {}) })); writes.catch(() => controller.abort()); };
        let report, status, error;
        try {
            const clients = clientFactory({ ...config.provider, beforeRequest: async (kind) => reserveDaily('global', utcDay(), kind, config.daily[kind]), onRetry: event });
            report = await engine(run.inputText, { clients, limits: config.limits, signal: controller.signal, onEvent: event });
            status = report.status;
        }
        catch (e) {
            status = controller.signal.aborted ? 'cancelled' : 'failed';
            const code = typeof e.code === 'string' && /^(gemini|tavily)_[a-z0-9_]+$/.test(e.code) ? e.code : e.name === 'BudgetError' && e.message === 'Daily allowance exhausted' ? 'daily_allowance' : controller.signal.aborted || e.code === 'cancelled_or_timeout' || e.message === 'cancelled_or_timeout' ? 'cancelled_or_timeout' : 'execution_failure'; console.warn('VeriLens investigation failed:', code); error = 'Investigation interrupted or provider unavailable (' + code + ')';
            report = { status, claims: results };
        }
        try {
            await writes;
            await Investigation.updateOne({ _id: run.id, active: true }, { $set: { status, active: false, report, error } });
        }
        catch (e) {
            console.error('Run persistence failed', run.id);
            try {
                await Investigation.updateOne({ _id: run.id, active: true }, { $set: { status: 'partial', active: false, error: 'Progress persistence interrupted', report: { status: 'partial', claims: results } } });
            }
            catch {
                console.error('Recovery persistence failed', run.id);
            }
        }
    }
    async function pump() { if (pumping)
        return; pumping = true; try {
        while (active.size < config.concurrent) {
            const run = await Investigation.findOneAndUpdate({ status: 'queued', active: true }, { $set: { status: 'running' } }, { sort: { createdAt: 1 }, new: true });
            if (!run)
                break;
            const controller = new AbortController();
            active.set(run.id, controller);
            void execute(run, controller).finally(() => { active.delete(run.id); void pump().catch(console.error); });
        }
    }
    finally {
        pumping = false;
    } }
    async function cancel(id, userId) { const queued = await Investigation.findOneAndUpdate({ _id: id, userId, status: 'queued' }, { $set: { status: 'cancelled', active: false, report: { status: 'cancelled', claims: [] } } }, { new: true }); if (queued)
        return true; const run = await Investigation.findOne({ _id: id, userId, status: 'running' }); if (!run)
        return false; active.get(id)?.abort(); return active.has(id); }
    return { pump, cancel, async recover() { await Investigation.updateMany({ status: { $in: ['running', 'admitting'] }, active: true }, [{ $set: { status: 'partial', active: false, error: 'Server restarted during investigation', report: { $mergeObjects: [{ claims: [] }, '$report', { status: 'partial' }] } } }]); await pump(); } };
}
