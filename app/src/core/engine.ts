import * as C from './chess';
import FallbackWorker from './fallback.worker?worker&inline';
import type { EngineResult, EngineRow, Move, Position } from './types';

export type OnUpdate = (result: EngineResult, done: boolean) => void;
type Tier = 'lite' | 'full';
interface PvLine {
  depth: number;
  score: number;
  pv: string[];
}
interface Job {
  pos: Position;
  ms: number;
  onUpdate: OnUpdate;
  opts?: { multipv?: number };
}
interface Search {
  pos: Position;
  legal: Move[];
  n: number;
  depth: number;
  onUpdate: OnUpdate;
  stale: boolean;
}
export interface Engine {
  analyse(pos: Position, ms: number, onUpdate: OnUpdate, opts?: { multipv?: number }): void;
  cancel(): void;
  terminate(): void;
  run(pos: Position, ms: number, opts?: { multipv?: number }): Promise<EngineResult>;
}

// FEN for a position object (no move counters needed by the engines, so they are fixed).
export function fen(pos: Position) {
  const rows = [];
  for (let r = 0; r < 8; r++) {
    let s = '',
      e = 0;
    for (let c = 0; c < 8; c++) {
      const p = pos.b[r * 8 + c];
      if (p === '.') e++;
      else {
        if (e) s += e;
        e = 0;
        s += p;
      }
    }
    rows.push(s + (e ? e : ''));
  }
  return `${rows.join('/')} ${pos.turn} ${pos.castle || '-'} ${pos.ep >= 0 ? C.name(pos.ep) : '-'} 0 1`;
}

// Stockfish 19 (GPLv3, github.com/nmrugg/stockfish.js), single-threaded WASM builds, served next to the page.
// The lite build (1.8 MB) starts at once and answers first. The full build (99 MB, the full-strength network) follows
// when the page has been quiet for a moment: it downloads part by part, starts up next to the lite build, and takes over
// between two searches, so nobody waits for it.
const SF_URL = 'stockfish-19-lite-single.js';
const SF_FULL_JS = 'stockfish-19-single.js';
const SF_FULL_PARTS = ['sf19-full-0.bin', 'sf19-full-1.bin', 'sf19-full-2.bin', 'sf19-full-3.bin', 'sf19-full-4.bin'];
const SF_FULL_SIZE = 99169054;
export const sf = { status: '', blobUrl: '', broken: false, name: '' };
let sfFull: Promise<string | null> | null = null;
/** The page has opened and drawn: a few seconds later, when the browser has nothing better to do. */
const quiet = () =>
  new Promise<void>(go =>
    setTimeout(() => (typeof requestIdleCallback === 'function' ? requestIdleCallback(() => go(), { timeout: 4000 }) : go()), 4000),
  );
export function loadFullStockfish() {
  if (sfFull) return sfFull;
  const conn = typeof navigator !== 'undefined' && (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (conn && conn.saveData) {
    sf.status = 'Data saver is on, so the lite build is used';
    return (sfFull = Promise.resolve(null));
  }
  sfFull = quiet()
    .then(async () => {
      const parts: Blob[] = [];
      let got = 0;
      // one part at a time and with low priority, so pictures and the coach's answers go first
      for (const u of SF_FULL_PARTS) {
        sf.status = `Downloading full Stockfish: ${Math.round((100 * got) / SF_FULL_SIZE)}%`;
        const r = await fetch(u, { priority: 'low' });
        if (!r.ok) throw new Error(`${u} ${r.status}`);
        const part = await r.blob();
        got += part.size;
        parts.push(part);
      }
      const blob = new Blob(parts, { type: 'application/wasm' });
      if (blob.size !== SF_FULL_SIZE) throw new Error('size');
      sf.status = '';
      return (sf.blobUrl = URL.createObjectURL(blob));
    })
    .catch(() => {
      sf.status = 'The full build could not load, so the lite build is used';
      return null;
    });
  return sfFull;
}

// An engine instance: analyse(pos, ms, onUpdate(result, done), opts) and cancel().
// It runs Stockfish in a worker when the page can load it, and the small built-in engine otherwise.
// result = { depth, moves: [{ from, to, score, reply: {from, to} | null, pv: ['e2e4', ...] }] }, best move first,
// scores in centipawns for the side to move, mate as +-(100000 - moves to mate).
// opts.multipv: how many moves to score (default: every legal move, which the views need).
// own.light: stay on the 1.8 MB build (the evaluation bar and the coach's quick checks need no more).
export function makeEngine(own?: { light?: boolean }): Engine {
  const light = !!(own && own.light);
  const MATE = 100000;
  let worker: Worker | null = null,
    state = 'new',
    job: Job | null = null,
    cur: Search | null = null,
    lines: Record<number, PvLine> = {},
    bootTimer: ReturnType<typeof setTimeout> | undefined,
    tier: Tier = 'lite',
    spare: Worker | null = null,
    spareReady = false;
  let inner: Worker | null = null,
    innerCur: { id: number; onUpdate: OnUpdate } | null = null,
    seq = 0;

  // ---------- built-in engine (backup) ----------
  function innerAnalyse(pos: Position, ms: number, onUpdate: OnUpdate) {
    if (innerCur && inner) {
      inner.terminate();
      inner = null;
    }
    if (!inner) {
      inner = new FallbackWorker();
      inner.onmessage = e => {
        const m = e.data,
          c = innerCur;
        if (!c || m.id !== c.id) return;
        if (m.done) innerCur = null;
        if (c.onUpdate) c.onUpdate(m.result, !!m.done);
      };
    }
    innerCur = { id: ++seq, onUpdate };
    inner.postMessage({ id: innerCur.id, pos: { b: pos.b, turn: pos.turn, castle: pos.castle, ep: pos.ep }, ms });
  }
  function innerCancel() {
    if (innerCur && inner) {
      inner.terminate();
      inner = null;
    }
    innerCur = null;
  }

  // ---------- Stockfish ----------
  function fail(): void {
    clearTimeout(bootTimer);
    try {
      if (worker) worker.terminate();
    } catch {
      /* storage or the engine is not there: carry on */
    }
    worker = null;
    cur = null;
    if (tier === 'full') {
      sf.broken = true;
      return boot('lite');
    }
    state = 'failed';
    sf.name = 'built-in';
    const j = job;
    job = null;
    if (j) innerAnalyse(j.pos, j.ms, j.onUpdate);
  }
  function boot(kind?: Tier): void {
    state = 'loading';
    tier = kind || 'lite';
    if (tier === 'lite' && !sf.broken && !light) void loadFullStockfish().then(warmUp);
    try {
      worker = new Worker(tier === 'full' ? `${SF_FULL_JS}#${encodeURIComponent(sf.blobUrl)}` : SF_URL);
    } catch {
      return fail();
    }
    listen(worker);
    bootTimer = setTimeout(
      () => {
        if (state === 'loading') fail();
      },
      tier === 'full' ? 45000 : 15000,
    );
    worker?.postMessage('uci');
  }
  // start the full build next to the lite one; it takes over between two searches, when it is ready
  function warmUp() {
    if (light || tier !== 'lite' || spare || !sf.blobUrl || sf.broken || state !== 'ready') return;
    let w: Worker;
    try {
      w = new Worker(`${SF_FULL_JS}#${encodeURIComponent(sf.blobUrl)}`);
    } catch {
      sf.broken = true;
      return;
    }
    spare = w;
    const giveUp = () => {
      w.terminate();
      if (spare !== w) return;
      spare = null;
      sf.broken = true;
    };
    const late = setTimeout(giveUp, 45000);
    w.onerror = () => {
      clearTimeout(late);
      giveUp();
    };
    w.onmessage = e => {
      const t = typeof e.data === 'string' ? e.data : '';
      if (t.includes('uciok')) {
        w.postMessage('setoption name Hash value 32');
        w.postMessage('isready');
      } else if (t.includes('readyok')) {
        clearTimeout(late);
        spareReady = true;
        upgrade();
      }
    };
    w.postMessage('uci');
  }
  function upgrade() {
    if (!spare || !spareReady || cur || state !== 'ready') return;
    worker?.terminate();
    worker = spare;
    spare = null;
    spareReady = false;
    tier = 'full';
    sf.name = 'Stockfish 19';
    listen(worker);
  }
  function listen(w: Worker) {
    w.onerror = () => {
      if (state !== 'ready') fail();
    };
    w.onmessage = e => {
      const t = typeof e.data === 'string' ? e.data : '';
      t.split('\n').forEach(l => {
        if (l) line(l.trim());
      });
    };
  }
  function toRow(pos: Position, legal: Move[], L: PvLine) {
    const mv = L.pv[0],
      from = C.sq(mv.slice(0, 2)),
      to = C.sq(mv.slice(2, 4));
    if (!legal.some((m: Move) => m.from === from && m.to === to)) return null;
    const r2 = L.pv[1];
    return { from, to, score: L.score, reply: r2 ? { from: C.sq(r2.slice(0, 2)), to: C.sq(r2.slice(2, 4)) } : null, pv: L.pv.slice() };
  }
  function result(depth: number, c?: Search | null) {
    const s = (c || cur) as Search;
    const seen: Record<string, number> = {},
      rows: EngineRow[] = [];
    Object.keys(lines)
      .map(Number)
      .sort((a, b) => a - b)
      .forEach(k => {
        const r = toRow(s.pos, s.legal, lines[k]);
        if (r && !seen[`${r.from}-${r.to}`]) {
          seen[`${r.from}-${r.to}`] = 1;
          rows.push(r);
        }
      });
    rows.sort((a, b) => b.score - a.score);
    return { depth, engine: tier === 'full' ? 'Stockfish 19' : 'Stockfish 19 lite', moves: rows };
  }
  function line(l: string) {
    if (state === 'loading') {
      if (l === 'uciok') {
        worker?.postMessage(`setoption name Hash value ${tier === 'full' ? 32 : 16}`);
        worker?.postMessage('isready');
      } else if (l === 'readyok') {
        clearTimeout(bootTimer);
        state = 'ready';
        if (!(light && sf.name === 'Stockfish 19')) sf.name = tier === 'full' ? 'Stockfish 19' : 'Stockfish 19 lite';
        next();
      }
      return;
    }
    if (!cur) return;
    if (l.indexOf('info ') === 0 && l.indexOf(' pv ') > 0 && !cur.stale) {
      const t = l.split(' '),
        d = +t[t.indexOf('depth') + 1],
        k = t.indexOf('multipv') > 0 ? +t[t.indexOf('multipv') + 1] : 1;
      const si = t.indexOf('score'),
        kind = t[si + 1],
        v = +t[si + 2];
      if (t.indexOf('lowerbound') > 0 || t.indexOf('upperbound') > 0) return;
      const score = kind === 'mate' ? (v > 0 ? MATE - v : -MATE - v) : v;
      lines[k] = { depth: d, score, pv: t.slice(t.indexOf('pv') + 1) };
      // a depth is complete when its last line arrives: report it
      if (k === cur.n && d > cur.depth) {
        cur.depth = d;
        cur.onUpdate(result(d), false);
      }
      return;
    }
    if (l.indexOf('bestmove') === 0) {
      const c = cur;
      cur = null;
      if (!c.stale && Object.keys(lines).length) c.onUpdate(result(c.depth, c), true);
      else if (!c.stale) c.onUpdate({ depth: 0, moves: [] }, true);
      next();
    }
  }
  function next() {
    if (state !== 'ready' || cur || !job) return;
    upgrade();
    warmUp();
    const j = job;
    job = null;
    const legal = C.legal(j.pos);
    if (!legal.length) {
      j.onUpdate({ depth: 0, moves: [] }, true);
      return next();
    }
    const n = Math.min(legal.length, (j.opts && j.opts.multipv) || legal.length);
    cur = { pos: j.pos, legal, n, depth: 0, onUpdate: j.onUpdate, stale: false };
    lines = {};
    worker?.postMessage(`setoption name MultiPV value ${n}`);
    worker?.postMessage(`position fen ${fen(j.pos)}`);
    worker?.postMessage(`go movetime ${Math.max(100, j.ms | 0)}`);
  }

  return {
    // A new request replaces the one before it, as with the old engine.
    analyse(pos: Position, ms: number, onUpdate: OnUpdate, opts?: { multipv?: number }) {
      if (state === 'failed' || typeof Worker === 'undefined') return innerAnalyse(pos, ms, onUpdate);
      job = { pos, ms, onUpdate, opts };
      if (state === 'new') return boot(sf.blobUrl && !sf.broken && !light ? 'full' : 'lite');
      if (cur && !cur.stale) {
        cur.stale = true;
        worker?.postMessage('stop');
      }
      next();
    },
    cancel() {
      job = null;
      if (cur && !cur.stale) {
        cur.stale = true;
        worker?.postMessage('stop');
      }
      innerCancel();
    },
    // Shut the engine down for good (frees its memory).
    terminate() {
      job = null;
      cur = null;
      state = 'failed';
      try {
        if (worker) worker.terminate();
      } catch {
        /* storage or the engine is not there: carry on */
      }
      worker = null;
      spare?.terminate();
      spare = null;
      innerCancel();
    },
    // Promise form: resolves with the final result. Calls are queued, never dropped.
    run: (() => {
      let chain: Promise<unknown> = Promise.resolve();
      return function (this: Engine, pos: Position, ms: number, opts?: { multipv?: number }) {
        const p = chain.then(
          () =>
            new Promise<EngineResult>(res => {
              this.analyse(
                pos,
                ms,
                (r: EngineResult, done: boolean) => {
                  if (done) res(r);
                },
                opts,
              );
            }),
        );
        chain = p.catch(() => {});
        return p;
      };
    })(),
  };
}
