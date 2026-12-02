export class BudgetError extends Error {
    constructor(message) { super(message); this.name = 'BudgetError'; }
}
export class Budget {
    constructor(limits, signal) { this.limits = limits; this.signal = signal; this.counts = { llmCalls: 0, searchCalls: 0, inputTokens: 0, outputTokens: 0 }; }
    check() { if (this.signal.aborted)
        throw new BudgetError('cancelled_or_timeout'); }
    reserve(kind) { this.check(); if (this.counts[kind] >= this.limits[kind])
        throw new BudgetError(`${kind}_exhausted`); this.counts[kind]++; }
    remaining(kind) { return this.limits[kind] - this.counts[kind]; }
}
export async function parallelMap(items, limit, fn) { const results = new Array(items.length); let next = 0; await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => { while (next < items.length) {
    const i = next++;
    results[i] = await fn(items[i], i);
} })); return results; }
// Partition remaining capacity before dispatch, so early claims cannot starve later ones.
export function partitionBudget(parent, count) {
    if (!count)
        return [];
    return Array.from({ length: count }, (_, i) => {
        const caps = Object.fromEntries(['llmCalls', 'searchCalls'].map(k => [k, Math.floor(parent.remaining(k) / count) + (i < parent.remaining(k) % count ? 1 : 0)]));
        const local = new Budget(caps, parent.signal);
        return { signal: parent.signal, counts: parent.counts, check: () => parent.check(), remaining: k => Math.min(local.remaining(k), parent.remaining(k)), reserve(k) { local.reserve(k); parent.reserve(k); } };
    });
}
