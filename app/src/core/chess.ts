import type { Color, Move, Position } from './types';

/* Minimal chess rules: legal moves, SAN, check/mate. Board index 0 = a8, 63 = h1.
 ponytail: promotions always become a queen — enough for opening lines; add a picker if lines ever promote. */
const FILES = 'abcdefgh';
export const sq = (n: string) => (8 - +n[1]) * 8 + FILES.indexOf(n[0]);
export const name = (i: number) => FILES[i & 7] + (8 - (i >> 3));
export const colorOf = (p: string): Color | null => (p === '.' ? null : p === p.toUpperCase() ? 'w' : 'b');
const KN = [
  [-2, -1],
  [-2, 1],
  [-1, -2],
  [-1, 2],
  [1, -2],
  [1, 2],
  [2, -1],
  [2, 1],
];
const DIAG = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];
const ORTH = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];
const ALL = DIAG.concat(ORTH);

export function start(): Position {
  return { b: `rnbqkbnrpppppppp${'.'.repeat(32)}PPPPPPPPRNBQKBNR`.split(''), turn: 'w', castle: 'KQkq', ep: -1 };
}

export function attacked(pos: Position, i: number, by: Color) {
  const b = pos.b;
  const r = i >> 3;
  const c = i & 7;
  let k;
  let rr;
  let cc;
  let p;
  const at = (rr: number, cc: number) => (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 ? b[rr * 8 + cc] : null);
  const up = by === 'w' ? 'PNBRQK' : 'pnbrqk';
  const pr = by === 'w' ? r + 1 : r - 1; // attacking pawn sits one row "behind" the square
  if (at(pr, c - 1) === up[0] || at(pr, c + 1) === up[0]) return true;
  for (k = 0; k < 8; k++) if (at(r + KN[k][0], c + KN[k][1]) === up[1]) return true;
  for (k = 0; k < 8; k++) if (at(r + ALL[k][0], c + ALL[k][1]) === up[5]) return true;
  for (k = 0; k < 8; k++) {
    const d = ALL[k],
      diag = k < 4;
    rr = r + d[0];
    cc = c + d[1];
    while ((p = at(rr, cc)) !== null) {
      if (p !== '.') {
        if (p === up[4] || p === (diag ? up[2] : up[3])) return true;
        break;
      }
      rr += d[0];
      cc += d[1];
    }
  }
  return false;
}

export function kingSq(pos: Position, color: Color) {
  return pos.b.indexOf(color === 'w' ? 'K' : 'k');
}
export function inCheck(pos: Position) {
  return attacked(pos, kingSq(pos, pos.turn), pos.turn === 'w' ? 'b' : 'w');
}

function pseudo(pos: Position) {
  const out: Move[] = [],
    b = pos.b,
    me = pos.turn,
    them = me === 'w' ? 'b' : 'w';
  const add = (f: number, t: number) => {
    out.push({ from: f, to: t });
  };
  for (let i = 0; i < 64; i++) {
    const p = b[i];
    if (colorOf(p) !== me) continue;
    const r = i >> 3;
    const c = i & 7;
    const t = p.toLowerCase();
    let k;
    if (t === 'p') {
      const dir = me === 'w' ? -1 : 1,
        r1 = r + dir;
      if (r1 >= 0 && r1 < 8 && b[r1 * 8 + c] === '.') {
        add(i, r1 * 8 + c);
        const home = me === 'w' ? 6 : 1;
        if (r === home && b[(r + 2 * dir) * 8 + c] === '.') add(i, (r + 2 * dir) * 8 + c);
      }
      [-1, 1].forEach(dc => {
        const cc = c + dc,
          to = r1 * 8 + cc;
        if (cc < 0 || cc > 7 || r1 < 0 || r1 > 7) return;
        if (colorOf(b[to]) === them || to === pos.ep) add(i, to);
      });
      continue;
    }
    const steps = t === 'n' ? KN : t === 'k' ? ALL : null;
    if (steps) {
      for (k = 0; k < 8; k++) {
        const rr = r + steps[k][0],
          cc = c + steps[k][1];
        if (rr < 0 || rr > 7 || cc < 0 || cc > 7) continue;
        if (colorOf(b[rr * 8 + cc]) !== me) add(i, rr * 8 + cc);
      }
    } else {
      const dirs = t === 'b' ? DIAG : t === 'r' ? ORTH : ALL;
      dirs.forEach(d => {
        let rr = r + d[0],
          cc = c + d[1];
        while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) {
          const q = b[rr * 8 + cc];
          if (colorOf(q) === me) break;
          add(i, rr * 8 + cc);
          if (q !== '.') break;
          rr += d[0];
          cc += d[1];
        }
      });
    }
    if (t === 'k') {
      const e = me === 'w' ? 60 : 4,
        K = me === 'w' ? 'K' : 'k',
        Q = me === 'w' ? 'Q' : 'q';
      if (i === e && !attacked(pos, e, them)) {
        if (pos.castle.includes(K) && b[e + 1] === '.' && b[e + 2] === '.' && !attacked(pos, e + 1, them) && !attacked(pos, e + 2, them))
          add(e, e + 2);
        if (
          pos.castle.includes(Q) &&
          b[e - 1] === '.' &&
          b[e - 2] === '.' &&
          b[e - 3] === '.' &&
          !attacked(pos, e - 1, them) &&
          !attacked(pos, e - 2, them)
        )
          add(e, e - 2);
      }
    }
  }
  return out;
}

export function apply(pos: Position, m: Move): Position {
  const b = pos.b.slice(),
    p = b[m.from],
    t = p.toLowerCase(),
    me = pos.turn;
  let captured = b[m.to];
  if (t === 'p' && m.to === pos.ep) {
    const cap = m.to + (me === 'w' ? 8 : -8);
    captured = b[cap];
    b[cap] = '.';
  }
  b[m.to] = p;
  b[m.from] = '.';
  if (t === 'p' && (m.to < 8 || m.to > 55)) b[m.to] = me === 'w' ? 'Q' : 'q';
  if (t === 'k' && Math.abs(m.to - m.from) === 2) {
    const rf = m.to > m.from ? m.from + 3 : m.from - 4,
      rt = m.to > m.from ? m.from + 1 : m.from - 1;
    b[rt] = b[rf];
    b[rf] = '.';
  }
  let castle = pos.castle;
  const strip = (chars: string) => {
    chars.split('').forEach((ch: string) => {
      castle = castle.replace(ch, '');
    });
  };
  if (p === 'K') strip('KQ');
  if (p === 'k') strip('kq');
  (
    [
      [63, 'K'],
      [56, 'Q'],
      [7, 'k'],
      [0, 'q'],
    ] as const
  ).forEach(x => {
    if (m.from === x[0] || m.to === x[0]) strip(x[1]);
  });
  const ep = t === 'p' && Math.abs(m.to - m.from) === 16 ? (m.from + m.to) / 2 : -1;
  return { b, turn: me === 'w' ? 'b' : 'w', castle, ep, captured: captured !== '.' ? captured : null };
}

export function legal(pos: Position) {
  return pseudo(pos).filter(m => {
    const n = apply(pos, m);
    return !attacked(n, kingSq(n, pos.turn), n.turn);
  });
}

export function san(pos: Position, m: Move) {
  const p = pos.b[m.from];
  const t = p.toLowerCase();
  let s;
  const capture = pos.b[m.to] !== '.' || (t === 'p' && m.to === pos.ep);
  if (t === 'k' && Math.abs(m.to - m.from) === 2) s = m.to > m.from ? 'O-O' : 'O-O-O';
  else if (t === 'p') s = (capture ? `${FILES[m.from & 7]}x` : '') + name(m.to) + (m.to < 8 || m.to > 55 ? '=Q' : '');
  else {
    const rivals = legal(pos).filter(o => o.to === m.to && o.from !== m.from && pos.b[o.from] === p);
    let dis = '';
    if (rivals.length) {
      const sameFile = rivals.some(o => (o.from & 7) === (m.from & 7));
      const sameRank = rivals.some(o => o.from >> 3 === m.from >> 3);
      dis = !sameFile ? FILES[m.from & 7] : !sameRank ? name(m.from)[1] : name(m.from);
    }
    s = t.toUpperCase() + dis + (capture ? 'x' : '') + name(m.to);
  }
  const n = apply(pos, m);
  if (inCheck(n)) s += legal(n).length ? '+' : '#';
  return s;
}

export function perft(pos: Position, d: number): number {
  if (!d) return 1;
  return legal(pos).reduce((sum, m) => sum + perft(apply(pos, m), d - 1), 0);
}
