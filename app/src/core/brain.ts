import { hc } from 'hono/client';
import type { CoachRequest } from '../shared/coach';
import type { Api } from '../worker';

/** True in the copy that runs inside Claude: there the coach can use the viewer's own plan. */
export const inClaude = typeof window !== 'undefined' && 'claude' in window;

/* The coach's AI. It runs on our own server (src/worker), so there is nothing to download. The types come from the server:
   if the two stop fitting together, the build fails. If the server is busy, offline or not there, the coach answers from
   the lesson notes and Stockfish alone. */
const api = hc<Api>('/');
let rest = 0; // after a failure: leave the server alone until then
export const ready = () => !inClaude && navigator.onLine !== false && Date.now() > rest;

export async function run(request: CoachRequest) {
  try {
    const r = await api.api.coach.$post({ json: request }, { init: { signal: AbortSignal.timeout(25_000) } });
    if (!r.ok) throw new Error(`server ${r.status}`);
    return (await r.json()).text;
  } catch (e) {
    rest = Date.now() + 60_000;
    throw e;
  }
}
