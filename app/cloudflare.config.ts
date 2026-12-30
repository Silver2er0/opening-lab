import { bindings, defineConfig } from 'cf/config';
import * as entrypoint from './src/worker/index.ts' with { type: 'cf-worker' };

export default defineConfig({
  worker: {
    name: 'tempo',
    compatibilityDate: '2026-12-29',
    entrypoint,
    workersDev: true, // the address <name>.ahmadallahham251.workers.dev
    // the website: every file is free to serve, only /api runs code
    assets: { notFoundHandling: 'single-page-application', runWorkerFirst: ['/api/*'] },
    env: {
      AI: bindings.ai(),
      LIMIT: bindings.rateLimit({ namespace: '1002', simple: { limit: 20, period: 60 } }),
    },
    observability: { logs: { enabled: true }, traces: { enabled: true } },
  },
});
