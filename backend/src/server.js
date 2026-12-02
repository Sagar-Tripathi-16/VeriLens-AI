import dns from 'node:dns';
import mongoose from 'mongoose';
import { configFromEnv } from './config/server.js';
import { createApp } from './app.js';
import { createWorker } from './services/worker.js';
import { User, Investigation, UsageBudget } from './models/index.js';
if (process.env.NODE_ENV !== 'production' && process.env.USE_GOOGLE_DNS !== 'false') dns.setServers(['8.8.8.8', '8.8.4.4']);
const config = configFromEnv();
await mongoose.connect(config.mongo);
await Promise.all([User.init(), Investigation.init(), UsageBudget.init()]);
const worker = createWorker(config);
await worker.recover();
const server = createApp(config, worker).listen(config.port, () => console.log(`VeriLens API listening on ${config.port}`));
const timer = setInterval(() => worker.pump().catch(console.error), 5000);
timer.unref();
for (const sig of ['SIGTERM', 'SIGINT'])
    process.once(sig, () => { clearInterval(timer); server.close(() => mongoose.disconnect().finally(() => process.exit(0))); setTimeout(() => process.exit(1), 10000).unref(); });
