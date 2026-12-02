import { UsageBudget } from '../models/index.js';
export async function reserveDaily(scope, date, kind, cap) {
    if (!['runs', 'llmCalls', 'searchCalls'].includes(kind))
        throw Error('Invalid budget kind');
    try {
        await UsageBudget.updateOne({ scope, date }, { $setOnInsert: { scope, date } }, { upsert: true });
    }
    catch (e) {
        if (e.code !== 11000)
            throw e;
    }
    const result = await UsageBudget.updateOne({ scope, date, [kind]: { $lt: cap } }, { $inc: { [kind]: 1 } });
    if (!result.modifiedCount) {
        const e = new Error('Daily allowance exhausted');
        e.name = 'BudgetError';
        throw e;
    }
}
export const utcDay = () => new Date().toISOString().slice(0, 10);
