import * as C from './chess';
import { OPENINGS_BASE } from '../data/openings';
import { MORE_LINES } from '../data/lines';
import { MAIN_LINES } from '../data/mainlines';
import { WHY } from '../data/why';
import type { Level, LevelStatus, Line, LineMove, Opening, OpeningSource, Position, Step, TreeNode } from './types';

interface Saved {
  learned?: boolean;
  passed?: boolean;
  seen?: boolean;
  stars?: number;
  box?: number;
  due?: number;
  lastStars?: number;
}
type Store = Record<string, Record<string, Saved>>;
export interface PoolItem {
  i: number;
  lvl: Level;
  st: LevelStatus;
}

/* Levels (one per variation) and spaced-repetition progress, saved in localStorage. */
export const DAY = 86400000;
export const GAPS = [1, 3, 7, 16, 35]; // days until the next review, by box
const KEY = 'openingLab.progress.v1';

// Openings are written as lines of [san, rating, why]; merge them into one move tree.
// `after` names moves already given by an earlier line. Each leaf remembers the line that made it (its level name).
function buildTree(op: OpeningSource): TreeNode[] {
  const root: TreeNode[] = [];
  op.lines.forEach((line: Line) => {
    let kids = root,
      pos = C.start(),
      leaf: TreeNode | undefined;
    const fail: (msg: string) => never = msg => {
      throw new Error(`${op.name} / ${line.name}: ${msg}`);
    };
    (line.after ? line.after.split(/\s+/) : []).forEach((san: string) => {
      const n = kids.filter(x => x.san === san)[0];
      if (!n) return fail(`"${san}" in "after" is not in an earlier line`);
      pos = C.apply(pos, { from: C.sq(n.from), to: C.sq(n.to) });
      kids = n.replies;
    });
    line.moves.forEach((mv: LineMove) => {
      const san = mv[0],
        dest = san.indexOf('O-O') === 0 ? null : san.replace(/[+#]|=Q/g, '').slice(-2);
      const m = C.legal(pos).filter(x => (!dest || C.name(x.to) === dest) && C.san(pos, x) === san)[0];
      if (!m) return fail(`${san} is not a legal move here`);
      let n = kids.filter(x => x.san === san)[0];
      if (!n) {
        n = { san, from: C.name(m.from), to: C.name(m.to), rating: mv[1], why: mv[2], replies: [] };
        kids.push(n);
      }
      pos = C.apply(pos, m);
      kids = n.replies;
      leaf = n;
    });
    if (leaf) (leaf as TreeNode).line = line.name;
  });
  // full explanations (why.js) replace the short reasons, keyed by the moves from the start
  const full = WHY[op.id];
  if (full)
    (function walk(kids: TreeNode[], path: string) {
      kids.forEach(n => {
        const key = path ? `${path} ${n.san}` : n.san;
        if (full[key]) n.why = full[key];
        walk(n.replies, key);
      });
    })(root, '');
  return root;
}
export const OPENINGS: Opening[] = OPENINGS_BASE.map(op => {
  const lines = [
    ...op.lines,
    ...(MORE_LINES[op.id] || []),
    ...(MAIN_LINES[op.id] || []).map(([name, after, moves]) => ({ name, after, moves })),
  ];
  const full = { ...op, lines };
  return { ...full, tree: buildTree(full) };
});

// A position-tagged line: each node gets the position before it and its from/to indexes.
function buildLevels(op: Opening): Level[] {
  const out: Level[] = [];
  (function walk(kids: TreeNode[], path: number[], nodes: Step[], pos: Position) {
    kids.forEach((n: TreeNode, j: number) => {
      const m = { from: C.sq(n.from), to: C.sq(n.to) };
      const step = { node: n, before: pos, from: m.from, to: m.to, siblings: kids, index: j };
      const p = path.concat([j]),
        ns = nodes.concat([step]),
        next = C.apply(pos, m);
      if (n.replies.length) return walk(n.replies, p, ns, next);
      if (ns.length < 3) return; // a 1–2 move stub just points to another opening
      const nm = n.line || op.name;
      const user = op.userSide === 'white' ? 0 : 1;
      const watch = ns.some((s, i) => i % 2 === user && s.node.rating === 'blunder');
      out.push({ key: p.join('.'), path: p, steps: ns, name: nm, watch, finalPos: next });
    });
  })(op.tree, [], [], C.start());
  return out;
}

const cache: Record<string, Level[]> = {};
export function levels(opId: string) {
  if (!cache[opId]) cache[opId] = buildLevels(opening(opId));
  return cache[opId];
}
export function opening(opId: string) {
  return OPENINGS.filter(o => o.id === opId)[0] || OPENINGS[0];
}

let store: Store | null = null;
function load(): Store {
  if (store) return store;
  try {
    store = JSON.parse(localStorage.getItem(KEY) || 'null') || {};
  } catch {
    store = {};
  }
  return store as Store;
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    /* private mode: progress lasts for this visit */
  }
}
// a line that got longer keeps the progress of its shorter version (the same path, then the first move each time)
function get(opId: string, key: string): Saved {
  const s = load()[opId];
  if (!s) return {};
  if (s[key]) return s[key];
  for (let k = key; k.endsWith('.0');) {
    k = k.slice(0, -2);
    if (s[k]) return s[k];
  }
  return {};
}
function set(opId: string, key: string, patch: Saved) {
  const s = load();
  s[opId] = s[opId] || {};
  s[opId][key] = Object.assign({}, s[opId][key] || {}, patch);
  save();
  return s[opId][key];
}
export function reset() {
  store = {};
  save();
}

export function markLearned(opId: string, lvl: Level) {
  return set(opId, lvl.key, lvl.watch ? { learned: true, passed: true, seen: true } : { learned: true });
}

// mistakes → stars: 0 → 3, 1 → 2, 2 → 1, 3+ → fail
export function starsFor(mistakes: number) {
  return Math.max(0, 3 - mistakes);
}

export function record(opId: string, lvl: Level, mistakes: number, now?: number) {
  now = now || Date.now();
  const p = get(opId, lvl.key),
    stars = starsFor(mistakes),
    pass = stars > 0;
  const box = pass ? (p.passed ? Math.min((p.box || 0) + 1, GAPS.length - 1) : 0) : 0;
  return set(opId, lvl.key, {
    learned: true,
    passed: p.passed || pass,
    stars: Math.max(p.stars || 0, stars),
    box,
    due: pass ? now + GAPS[box] * DAY : now,
    lastStars: stars,
  });
}

export function status(opId: string, i: number, now?: number): LevelStatus {
  now = now || Date.now();
  const list = levels(opId),
    lvl = list[i],
    p = get(opId, lvl.key);
  return {
    learned: !!p.learned,
    passed: !!p.passed,
    seen: !!p.seen,
    stars: p.stars || 0,
    // every level is open: you study the lines you meet; the ladder only suggests an order
    locked: false,
    due: !!p.passed && !lvl.watch && (p.due || 0) <= now,
    dueAt: p.due || 0,
  };
}

// Passed, quizzable levels sorted most-overdue first.
export function reviewPool(opId: string, exceptIndex: number, now?: number) {
  now = now || Date.now();
  return levels(opId)
    .map((l: Level, i: number) => ({
      i,
      lvl: l,
      st: status(opId, i, now),
    }))
    .filter((x: { st: LevelStatus; i: number; lvl: Level }) => x.i !== exceptIndex && x.st.passed && !x.lvl.watch)
    .sort((a: PoolItem, b: PoolItem) => a.st.dueAt - b.st.dueAt);
}
export function dueCount(opId: string, now?: number) {
  return reviewPool(opId, -1, now).filter((x: { st: LevelStatus; i: number; lvl: Level }) => x.st.due).length;
}

export function _setStore(s: Store) {
  store = s;
}
