import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { User, Investigation, UsageBudget } from '../src/models/index.js';
import { defaults } from '../src/config/limits.js';
import { reserveDaily } from '../src/services/daily.js';
test('HTTP integration with isolated MongoDB', { skip: !process.env.TEST_MONGODB_URI }, async () => { await mongoose.connect(process.env.TEST_MONGODB_URI, { dbName: `verilens_test_${Date.now()}` }); let server; try {
    await Promise.all([User.init(), Investigation.init(), UsageBudget.init()]);
    const origin = 'http://localhost:5173';
    const config = { origin, secret: 'test-secret-at-least-thirty-two-characters', limits: defaults, daily: { runs: 1 } };
    server = createApp(config, { pump: async () => { }, cancel: async () => false }).listen(0);
    await new Promise(r => server.once('listening', r));
    const base = `http://127.0.0.1:${server.address().port}/api`;
    let cookie = '';
    const call = (path, method = 'GET', body) => fetch(base + path, { method, headers: { origin, cookie, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    let r = await call('/auth/register', 'POST', { name: 'Tester', email: 'test@example.com', password: 'password123' });
    assert.equal(r.status, 201);
    cookie = r.headers.get('set-cookie').split(';')[0];
    const usage = (await (await call('/usage')).json()).data;
    assert.equal(usage.remainingRuns, 1);
    assert.equal(usage.dailyRunLimit, 1);
    assert.equal(usage.maxClaims, defaults.claims);
    assert.equal(usage.maxInputLength, defaults.inputLength);
    assert.ok(Date.parse(usage.resetsAt) > Date.now());
    r = await call('/investigations', 'POST', { text: 'Python is dynamically typed.' });
    assert.equal(r.status, 202);
    const id = (await r.json()).data.investigationId;
    assert.equal((await call('/investigations/' + id)).status, 200);
    assert.equal((await call('/investigations', 'POST', { text: 'Another claim' })).status, 409);
    await Investigation.updateOne({ _id: id }, { $set: { active: false, status: 'completed', report: { claims: [] } } });
    assert.equal((await call('/investigations/' + id + '/export')).status, 200);
    assert.match(await (await call('/investigations/' + id + '/events')).text(), /event: snapshot/);
    assert.equal((await call('/investigations', 'POST', { text: 'Another claim' })).status, 429);
    cookie = '';
    assert.equal((await call('/investigations/' + id)).status, 401);
    const reservations = await Promise.allSettled(Array.from({ length: 5 }, () => reserveDaily('global', 'test', 'searchCalls', 2)));
    assert.equal(reservations.filter(x => x.status === 'fulfilled').length, 2);
}
finally {
    if (server)
        await new Promise(r => server.close(r));
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
} });
