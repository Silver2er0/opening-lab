/* The small built-in engine: alpha-beta search with quiescence and piece-square evaluation.
   It only runs when Stockfish cannot load. */
import type { EngineResult, EngineRow, Position } from './types';

const MATE = 100000,
  INF = 1000000;
const VAL = [0, 82, 337, 365, 477, 1025, 0];
const PST: number[][] = [
  [],
  [
    0, 0, 0, 0, 0, 0, 0, 0, 98, 134, 61, 95, 68, 126, 34, -11, -6, 7, 26, 31, 65, 56, 25, -20, -14, 13, 6, 21, 23, 12, 17, -23, -27, -2, -5,
    12, 17, 6, 10, -25, -26, -4, -4, -10, 3, 3, 33, -12, -35, -1, -20, -23, -15, 24, 38, -22, 0, 0, 0, 0, 0, 0, 0, 0,
  ],
  [
    -167, -89, -34, -49, 61, -97, -15, -107, -73, -41, 72, 36, 23, 62, 7, -17, -47, 60, 37, 65, 84, 129, 73, 44, -9, 17, 19, 53, 37, 69, 18,
    22, -13, 4, 16, 13, 28, 19, 21, -8, -23, -9, 12, 10, 19, 17, 25, -16, -29, -53, -12, -3, -1, 18, -14, -19, -105, -21, -58, -33, -17,
    -28, -19, -23,
  ],
  [
    -29, 4, -82, -37, -25, -42, 7, -8, -26, 16, -18, -13, 30, 59, 18, -47, -16, 37, 43, 40, 35, 50, 37, -2, -4, 5, 19, 50, 37, 37, 7, -2,
    -6, 13, 13, 26, 34, 12, 10, 4, 0, 15, 15, 15, 14, 27, 18, 10, 4, 15, 16, 0, 7, 21, 33, 1, -33, -3, -14, -21, -13, -12, -39, -21,
  ],
  [
    32, 42, 32, 51, 63, 9, 31, 43, 27, 32, 58, 62, 80, 67, 26, 44, -5, 19, 26, 36, 17, 45, 61, 16, -24, -11, 7, 26, 24, 35, -8, -20, -36,
    -26, -12, -1, 9, -7, 6, -23, -45, -25, -16, -17, 3, 0, -5, -33, -44, -16, -20, -9, -1, 11, -6, -71, -19, -13, 1, 17, 16, 7, -37, -26,
  ],
  [
    -28, 0, 29, 12, 59, 44, 43, 45, -24, -39, -5, 1, -16, 57, 28, 54, -13, -17, 7, 8, 29, 56, 47, 57, -27, -27, -16, -16, -1, 17, -2, 1, -9,
    -26, -9, -10, -2, -4, 3, -3, -14, 2, -11, -2, -5, 2, 14, 5, -35, -8, 11, 2, 8, 15, -3, 1, -1, -18, -9, 10, -15, -25, -31, -50,
  ],
  [
    -65, 23, 16, -15, -56, -34, 2, 13, 29, -1, -20, -7, -8, -4, -38, -29, -9, 24, 2, -16, -20, 6, 22, -22, -17, -20, -12, -27, -30, -25,
    -14, -36, -49, -1, -27, -39, -46, -44, -33, -51, -14, -14, -22, -46, -44, -30, -15, -27, 1, 7, -8, -64, -43, -16, 9, 8, -15, 36, 12,
    -54, 8, -28, 24, 14,
  ],
];
const KN: number[][] = [],
  KG: number[][] = [];
(() => {
  const kn = [
      [-2, -1],
      [-2, 1],
      [-1, -2],
      [-1, 2],
      [1, -2],
      [1, 2],
      [2, -1],
      [2, 1],
    ],
    kg = [
      [-1, -1],
      [-1, 0],
      [-1, 1],
      [0, -1],
      [0, 1],
      [1, -1],
      [1, 0],
      [1, 1],
    ];
  for (let s = 0; s < 64; s++) {
    KN[s] = [];
    KG[s] = [];
    const r = s >> 3,
      c = s & 7;
    kn.forEach(d => {
      const rr = r + d[0],
        cc = c + d[1];
      if (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) KN[s].push(rr * 8 + cc);
    });
    kg.forEach(d => {
      const rr = r + d[0],
        cc = c + d[1];
      if (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) KG[s].push(rr * 8 + cc);
    });
  }
})();
const DIAG = [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ],
  ORTH = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];

const B = new Int8Array(64);
let side = 1;
let castle = 0;
let ep = -1;
const kings = [0, 0];
const stack: number[][] = [];
let nodes = 0;
let deadline = 0;
let stop = false;
// Zobrist keys (two 32-bit halves) and a transposition table remembering positions already searched.
const rnd = (() => {
  let x = 0x9e3779b9 | 0;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return x | 0;
  };
})();
const ZP: number[] = [],
  ZP2: number[] = [],
  ZC: number[] = [],
  ZC2: number[] = [],
  ZE: number[] = [],
  ZE2: number[] = [],
  ZS = rnd(),
  ZS2 = rnd();
for (var zi = 0; zi < 13 * 64; zi++) {
  ZP.push(rnd());
  ZP2.push(rnd());
}
for (zi = 0; zi < 16; zi++) {
  ZC.push(rnd());
  ZC2.push(rnd());
}
for (zi = 0; zi < 64; zi++) {
  ZE.push(rnd());
  ZE2.push(rnd());
}
let h1 = 0,
  h2 = 0;
const TT_SIZE = 1 << 20,
  TT_MASK = TT_SIZE - 1;
const ttKey = new Int32Array(TT_SIZE),
  ttMove = new Int32Array(TT_SIZE),
  ttScore = new Int32Array(TT_SIZE),
  ttDepth = new Int8Array(TT_SIZE),
  ttFlag = new Int8Array(TT_SIZE);
const killers = new Int32Array(128 * 2);
function rehash() {
  h1 = 0;
  h2 = 0;
  for (let i = 0; i < 64; i++)
    if (B[i]) {
      h1 ^= ZP[(B[i] + 6) * 64 + i];
      h2 ^= ZP2[(B[i] + 6) * 64 + i];
    }
  h1 ^= ZC[castle];
  h2 ^= ZC2[castle];
  if (ep >= 0) {
    h1 ^= ZE[ep];
    h2 ^= ZE2[ep];
  }
  if (side === -1) {
    h1 ^= ZS;
    h2 ^= ZS2;
  }
}
function zx(p: number, sq: number) {
  h1 ^= ZP[(p + 6) * 64 + sq];
  h2 ^= ZP2[(p + 6) * 64 + sq];
}

function load(pos: Position) {
  const map: Record<string, number> = { p: 1, n: 2, b: 3, r: 4, q: 5, k: 6 };
  for (let i = 0; i < 64; i++) {
    const ch = pos.b[i];
    B[i] = ch === '.' ? 0 : (ch === ch.toUpperCase() ? 1 : -1) * map[ch.toLowerCase()];
    if (B[i] === 6) kings[0] = i;
    if (B[i] === -6) kings[1] = i;
  }
  side = pos.turn === 'w' ? 1 : -1;
  castle =
    (pos.castle.includes('K') ? 1 : 0) |
    (pos.castle.includes('Q') ? 2 : 0) |
    (pos.castle.includes('k') ? 4 : 0) |
    (pos.castle.includes('q') ? 8 : 0);
  ep = pos.ep;
  rehash();
}

function attacked(s: number, by: number) {
  const r = s >> 3;
  const c = s & 7;
  let i;
  let t;
  const pr = by === 1 ? r + 1 : r - 1;
  if (pr >= 0 && pr < 8) {
    if (c > 0 && B[pr * 8 + c - 1] === by) return true;
    if (c < 7 && B[pr * 8 + c + 1] === by) return true;
  }
  const kn = KN[s];
  for (i = 0; i < kn.length; i++) if (B[kn[i]] === 2 * by) return true;
  const kg = KG[s];
  for (i = 0; i < kg.length; i++) if (B[kg[i]] === 6 * by) return true;
  for (i = 0; i < 4; i++) {
    let d = DIAG[i],
      rr = r + d[0],
      cc = c + d[1];
    while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) {
      t = B[rr * 8 + cc];
      if (t) {
        if (t === 3 * by || t === 5 * by) return true;
        break;
      }
      rr += d[0];
      cc += d[1];
    }
    d = ORTH[i];
    rr = r + d[0];
    cc = c + d[1];
    while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) {
      t = B[rr * 8 + cc];
      if (t) {
        if (t === 4 * by || t === 5 * by) return true;
        break;
      }
      rr += d[0];
      cc += d[1];
    }
  }
  return false;
}
function inCheck(s: number) {
  return attacked(kings[s === 1 ? 0 : 1], -s);
}

// move = from | to << 6 | flag << 12 (1 promotion, 2 en passant, 3 castle)
function gen(caps: boolean) {
  const out = [];
  for (let s = 0; s < 64; s++) {
    const p = B[s];
    if (!p || (p > 0 ? 1 : -1) !== side) continue;
    const t = p * side;
    const r = s >> 3;
    const c = s & 7;
    let i;
    let to;
    if (t === 1) {
      const dir = side === 1 ? -8 : 8,
        last = side === 1 ? 0 : 7,
        home = side === 1 ? 6 : 1,
        nr = r + (side === 1 ? -1 : 1);
      to = s + dir;
      if (!B[to] && (!caps || nr === last)) {
        out.push(s | (to << 6) | ((nr === last ? 1 : 0) << 12));
        if (!caps && r === home && !B[to + dir]) out.push(s | ((to + dir) << 6));
      }
      for (let dc = -1; dc <= 1; dc += 2) {
        const cc = c + dc;
        if (cc < 0 || cc > 7) continue;
        to = nr * 8 + cc;
        if (B[to] && (B[to] > 0 ? 1 : -1) === -side) out.push(s | (to << 6) | ((nr === last ? 1 : 0) << 12));
        else if (to === ep) out.push(s | (to << 6) | (2 << 12));
      }
    } else if (t === 2 || t === 6) {
      const tg = t === 2 ? KN[s] : KG[s];
      for (i = 0; i < tg.length; i++) {
        to = tg[i];
        const q = B[to];
        if (q ? (q > 0 ? 1 : -1) === -side : !caps) out.push(s | (to << 6));
      }
      if (t === 6 && !caps) {
        const e = side === 1 ? 60 : 4,
          kb = side === 1 ? 1 : 4,
          qb = side === 1 ? 2 : 8;
        if (s === e && !attacked(e, -side)) {
          if (castle & kb && !B[e + 1] && !B[e + 2] && B[e + 3] === 4 * side && !attacked(e + 1, -side) && !attacked(e + 2, -side))
            out.push(e | ((e + 2) << 6) | (3 << 12));
          if (
            castle & qb &&
            !B[e - 1] &&
            !B[e - 2] &&
            !B[e - 3] &&
            B[e - 4] === 4 * side &&
            !attacked(e - 1, -side) &&
            !attacked(e - 2, -side)
          )
            out.push(e | ((e - 2) << 6) | (3 << 12));
        }
      }
    } else {
      const dirs = t === 3 ? DIAG : t === 4 ? ORTH : DIAG.concat(ORTH);
      for (i = 0; i < dirs.length; i++) {
        let rr = r + dirs[i][0],
          c2 = c + dirs[i][1];
        while (rr >= 0 && rr < 8 && c2 >= 0 && c2 < 8) {
          to = rr * 8 + c2;
          const x = B[to];
          if (x) {
            if ((x > 0 ? 1 : -1) === -side) out.push(s | (to << 6));
            break;
          }
          if (!caps) out.push(s | (to << 6));
          rr += dirs[i][0];
          c2 += dirs[i][1];
        }
      }
    }
  }
  return out;
}

const CR = new Int8Array(64).fill(15);
CR[63] = 15 & ~1;
CR[56] = 15 & ~2;
CR[60] = 15 & ~3;
CR[7] = 15 & ~4;
CR[0] = 15 & ~8;
CR[4] = 15 & ~12;
function make(m: number) {
  const f = m & 63,
    t = (m >> 6) & 63,
    fl = m >> 12,
    p = B[f],
    cap = B[t];
  stack.push([m, cap, castle, ep, kings[0], kings[1], h1, h2]);
  zx(p, f);
  if (cap) zx(cap, t);
  const np = fl === 1 ? 5 * side : p;
  B[t] = np;
  B[f] = 0;
  zx(np, t);
  if (fl === 2) {
    const es = t + 8 * side;
    zx(B[es], es);
    B[es] = 0;
    stack[stack.length - 1][1] = -side;
  }
  if (fl === 3) {
    const rf = t > f ? f + 3 : f - 4,
      rt = t > f ? f + 1 : f - 1;
    zx(B[rf], rf);
    zx(B[rf], rt);
    B[rt] = B[rf];
    B[rf] = 0;
  }
  if (p === 6) kings[0] = t;
  else if (p === -6) kings[1] = t;
  h1 ^= ZC[castle];
  h2 ^= ZC2[castle];
  castle &= CR[f] & CR[t];
  h1 ^= ZC[castle];
  h2 ^= ZC2[castle];
  if (ep >= 0) {
    h1 ^= ZE[ep];
    h2 ^= ZE2[ep];
  }
  ep = (p === 1 || p === -1) && Math.abs(t - f) === 16 ? (f + t) >> 1 : -1;
  if (ep >= 0) {
    h1 ^= ZE[ep];
    h2 ^= ZE2[ep];
  }
  side = -side;
  h1 ^= ZS;
  h2 ^= ZS2;
}
function unmake() {
  const u = stack.pop()!,
    m = u[0],
    f = m & 63,
    t = (m >> 6) & 63,
    fl = m >> 12;
  side = -side;
  B[f] = fl === 1 ? side : B[t];
  if (fl === 2) {
    B[t] = 0;
    B[t + 8 * side] = -side;
  } else B[t] = u[1];
  if (fl === 3) {
    if (t > f) {
      B[f + 3] = B[f + 1];
      B[f + 1] = 0;
    } else {
      B[f - 4] = B[f - 1];
      B[f - 1] = 0;
    }
  }
  castle = u[2];
  ep = u[3];
  kings[0] = u[4];
  kings[1] = u[5];
  h1 = u[6];
  h2 = u[7];
}

function evaluate() {
  let s = 0;
  for (let i = 0; i < 64; i++) {
    const p = B[i];
    if (!p) continue;
    if (p > 0) s += VAL[p] + PST[p][i];
    else s -= VAL[-p] + PST[-p][i ^ 56];
  }
  return s * side;
}

function order(ms: ArrayLike<number> & number[], hashMove: number, ply: number) {
  const n = ms.length,
    sc = new Int32Array(n),
    k1 = ply >= 0 ? killers[ply * 2] : 0,
    k2 = ply >= 0 ? killers[ply * 2 + 1] : 0;
  for (var i = 0; i < n; i++) {
    const m = ms[i],
      cap = B[(m >> 6) & 63],
      fl = m >> 12;
    sc[i] =
      m === hashMove
        ? 1000000
        : cap
          ? 100000 + VAL[cap < 0 ? -cap : cap] * 10 - (VAL[Math.abs(B[m & 63])] >> 4)
          : fl === 2
            ? 100000
            : fl === 1
              ? 90000
              : m === k1
                ? 80000
                : m === k2
                  ? 79000
                  : 0;
  }
  for (i = 1; i < n; i++) {
    const v = sc[i];
    const mv = ms[i];
    let j = i - 1;
    while (j >= 0 && sc[j] < v) {
      sc[j + 1] = sc[j];
      ms[j + 1] = ms[j];
      j--;
    }
    sc[j + 1] = v;
    ms[j + 1] = mv;
  }
  return ms;
}

function quiesce(alpha: number, beta: number, qd: number) {
  nodes++;
  const stand = evaluate();
  if (stand >= beta) return beta;
  if (stand > alpha) alpha = stand;
  if (qd > 6) return alpha;
  const ms = order(gen(true), 0, -1);
  for (let i = 0; i < ms.length; i++) {
    make(ms[i]);
    if (inCheck(-side)) {
      unmake();
      continue;
    }
    const sc = -quiesce(-beta, -alpha, qd + 1);
    unmake();
    if (sc >= beta) return beta;
    if (sc > alpha) alpha = sc;
  }
  return alpha;
}

function search(depth: number, alpha: number, beta: number, ply: number) {
  if ((++nodes & 1023) === 0 && Date.now() > deadline) stop = true;
  if (stop) return 0;
  const check = inCheck(side);
  if (check) depth++;
  if (depth <= 0) return quiesce(alpha, beta, 0);
  const slot = h1 & TT_MASK;
  let hashMove = 0;
  if (ttKey[slot] === h2) {
    hashMove = ttMove[slot];
    if (ttDepth[slot] >= depth) {
      const ts = ttScore[slot],
        tf = ttFlag[slot];
      if (tf === 0 || (tf === 1 && ts >= beta) || (tf === 2 && ts <= alpha)) return ts;
    }
  }
  const ms = order(gen(false), hashMove, ply);
  let legal = 0;
  const a0 = alpha;
  let bestM = 0;
  for (let i = 0; i < ms.length; i++) {
    make(ms[i]);
    if (inCheck(-side)) {
      unmake();
      continue;
    }
    legal++;
    const sc = -search(depth - 1, -beta, -alpha, ply + 1);
    unmake();
    if (stop) return 0;
    if (sc > alpha) {
      alpha = sc;
      bestM = ms[i];
    }
    if (sc >= beta) {
      if (!B[(ms[i] >> 6) & 63] && killers[ply * 2] !== ms[i]) {
        killers[ply * 2 + 1] = killers[ply * 2];
        killers[ply * 2] = ms[i];
      }
      store(slot, depth, beta, 1, ms[i]);
      return beta;
    }
  }
  if (!legal) return check ? -MATE + ply : 0;
  store(slot, depth, alpha, alpha > a0 ? 0 : 2, bestM);
  return alpha;
}
function store(slot: number, depth: number, score: number, flag: number, m: number) {
  if (score > MATE - 1000 || score < -MATE + 1000) return; // mate scores depend on the path; don't cache
  ttKey[slot] = h2;
  ttDepth[slot] = depth;
  ttScore[slot] = score;
  ttFlag[slot] = flag;
  ttMove[slot] = m;
}

// Best move at the current node (used for the reply to each root move).
function best(depth: number, ply: number) {
  const slot = h1 & TT_MASK,
    hm = ttKey[slot] === h2 ? ttMove[slot] : 0;
  const ms = order(gen(false), hm, ply);
  let bestM = 0;
  let alpha = -INF;
  let legal = 0;
  for (let i = 0; i < ms.length; i++) {
    make(ms[i]);
    if (inCheck(-side)) {
      unmake();
      continue;
    }
    legal++;
    const sc = -search(depth - 1, -INF, -alpha, ply + 1);
    unmake();
    if (stop) break;
    if (sc > alpha || !bestM) {
      alpha = sc;
      bestM = ms[i];
    }
  }
  if (!legal) return { move: 0, score: inCheck(side) ? -MATE + ply : 0 };
  if (!stop) store(slot, depth, alpha, 0, bestM);
  return { move: bestM, score: alpha };
}

function rootMoves() {
  return gen(false).filter(m => {
    make(m);
    const ok = !inCheck(-side);
    unmake();
    return ok;
  });
}

// Score every legal move for the side to move (from its own point of view), with the best reply to each.
export function analyse(pos: Position, ms: number, onDepth?: (r: EngineResult) => void, maxDepth?: number) {
  load(pos);
  deadline = Date.now() + ms;
  stop = false;
  nodes = 0;
  let root = order(rootMoves(), 0, -1),
    result: EngineResult | null = null;
  if (!root.length) return { depth: 0, moves: [] };
  killers.fill(0);
  for (let d = 1; d <= (maxDepth || 64); d++) {
    const rows: EngineRow[] = [];
    for (let i = 0; i < root.length; i++) {
      make(root[i]);
      const r = d > 1 ? best(d - 1, 1) : { move: 0, score: -quiesce(-INF, INF, 0) };
      if (d === 1) r.score = -r.score; // quiesce returned the opponent's view negated twice
      unmake();
      if (stop) break;
      rows.push({
        from: root[i] & 63,
        to: (root[i] >> 6) & 63,
        score: -r.score,
        reply: r.move ? { from: r.move & 63, to: (r.move >> 6) & 63 } : null,
      });
    }
    if (stop && result) break;
    if (rows.length === root.length) {
      rows.sort((a, b) => b.score - a.score);
      result = { depth: d, moves: rows };
      if (onDepth) onDepth(result);
      root = rows.map(x => root.filter((m: number) => (m & 63) === x.from && ((m >> 6) & 63) === x.to)[0]);
      if (Math.abs(rows[0].score) > MATE - 100) break;
    }
    if (stop || Date.now() > deadline) break;
  }
  return result || { depth: 0, moves: [] };
}
