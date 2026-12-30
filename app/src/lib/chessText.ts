import * as C from '../core/chess';
import { levels, OPENINGS } from '../core/levels';
import { settings } from '../core/user';
import type { Level, Move, Opening, Position, Rating } from '../core/types';

/** "5. Nf3" for White, "5… Nf6" for Black. `ply` counts half moves from 0. */
export const label = (ply: number, san: string) => `${Math.floor(ply / 2) + 1}${ply % 2 ? '… ' : '. '}${san}`;
export const RATING: Record<Rating, string> = {
  best: 'Best move',
  good: 'Good',
  gambit: 'Gambit',
  dubious: 'Dubious',
  trap: 'Trap',
  blunder: 'Mistake',
  only: 'Only move',
};
export const PIECE_NAME: Record<string, string> = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };

export const userIndex = (op: Opening) => (op.userSide === 'white' ? 0 : 1);
export const sideName = (op: Opening) => (op.userSide === 'white' ? 'White' : 'Black');
export const otherSide = (op: Opening) => (op.userSide === 'white' ? 'Black' : 'White');
export const openingExists = (id: string) => OPENINGS.some(o => o.id === id);

export const positionAfter = (lvl: Level, k: number) => (k < lvl.steps.length ? lvl.steps[k].before : lvl.finalPos);
export const lastMoveOf = (lvl: Level, k: number): Move | null => (k > 0 ? { from: lvl.steps[k - 1].from, to: lvl.steps[k - 1].to } : null);
export const sansUpTo = (lvl: Level, k: number) => lvl.steps.slice(0, k).map(s => s.node.san);
/** How many of the first `n` moves are yours. */
export const ownMoves = (n: number, user: number) => Math.floor((n + 1 - user) / 2);

/** How long the computer waits before its move (Settings: how fast the opponent moves). */
export const pace = (ms: number) => Math.round(ms * { slow: 1.8, normal: 1, fast: 0.45 }[settings().speed]);

export const plainSan = (s: string) => s.replace(/[+#?!]/g, '');
export const sameMove = (a: Move, b: Move) => a.from === b.from && a.to === b.to;
export const keyOf = (pos: Position) => pos.b.join('') + pos.turn + pos.castle + pos.ep;
/** Bad moves are drawn in red and never counted as "also good". */
export const isBad = (r: Rating) => r === 'blunder' || r === 'dubious';

export function playSans(sans: string[], from: Position = C.start()): Position | null {
  let pos = from;
  for (const san of sans) {
    const m = findSan(pos, san);
    if (!m) return null;
    pos = C.apply(pos, m);
  }
  return pos;
}
export const findSan = (pos: Position, san: string) => C.legal(pos).find(x => plainSan(C.san(pos, x)) === plainSan(san));
export const splitSans = (s: string) => (s ? s.split(' ').filter(Boolean) : []);
export const lineText = (sans: string[]) => sans.map((s, j) => `${j % 2 ? '' : `${j / 2 + 1}.`}${s}`).join(' ');

/** Other levels that leave this line at the same point: one entry per different move. */
export function otherLines(opId: string, index: number, ply: number) {
  const list = levels(opId),
    here = list[index],
    seen = new Set<number>(),
    out: { san: string; i: number; name: string }[] = [];
  list.forEach((o, j) => {
    if (j === index || o.path.length <= ply) return;
    for (let q = 0; q < ply; q++) if (o.path[q] !== here.path[q]) return;
    const alt = o.path[ply];
    if (alt === here.path[ply] || seen.has(alt)) return;
    seen.add(alt);
    out.push({ san: o.steps[ply].node.san, i: j, name: o.name });
  });
  return out;
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const percent = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

const LAST = 'openingLab.lastOpening';
export const lastOpening = () => {
  try {
    return localStorage.getItem(LAST) || 'italian';
  } catch {
    return 'italian';
  }
};
export const rememberOpening = (id: string) => {
  try {
    localStorage.setItem(LAST, id);
  } catch {
    /* private mode */
  }
};
export const readJson = <T>(key: string, fallback: T): T => {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback;
  } catch {
    return fallback;
  }
};
export const writeJson = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode */
  }
};
