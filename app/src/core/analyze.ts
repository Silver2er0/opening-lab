import * as C from './chess';
import { OPENINGS } from './levels';
import { isFav } from './user';
import { makeEngine } from './engine';
import type { ChessComGame, ChessComStats, ChessComUser, LichessGame, LichessUser } from './gameSites';
import type { EngineResult, Move, Position, TreeNode } from './types';

export type Site = 'lichess' | 'chesscom' | 'file';
export type HabitKey = 'hang' | 'fast' | 'slip' | 'free' | 'mate' | 'missedmate' | 'book' | 'kingCentre' | 'time' | 'other';
export type Result = 'win' | 'draw' | 'loss';
export interface ParsedPgn {
  headers: Record<string, string>;
  sans: string[];
  clocks: number[] | null;
}
/** A game as it was downloaded or read from a file. */
export interface Game {
  site: Site;
  url: string;
  date: number | null;
  speed: string;
  color: 'white' | 'black';
  result: Result;
  opp: string;
  oppR: number | null;
  myR: number | null;
  sans: string[];
  clocks: number[] | null;
  initial: number | null;
  inc: number;
  evals: (number | null)[] | null;
  lichessBest?: (string | null)[] | null;
  opening: string;
  termination: string;
}
export interface FoundMistake {
  ply: number;
  sans: string;
  played: string;
  best: string | null;
  goods: string[];
  reply?: string | null;
  cat: HabitKey;
  lost?: string | null;
  by?: string | null;
  before?: number;
  after?: number;
  drop?: number;
  spent?: number | null;
  left?: number | null;
  fast?: boolean;
  tt?: boolean;
  slip?: boolean;
  phase?: Phase;
  move: number;
  g?: number;
  why?: string;
}
type Phase = 'opening' | 'middlegame' | 'endgame';
export interface BookInfo {
  op: string;
  depth: number;
  left: boolean;
  right?: string;
  why?: string;
  played?: string;
  oppLeft: boolean;
  oppMove?: string;
  sans: string;
}
/** A checked game, as it is kept in a report. */
export interface GameRow {
  url: string;
  date: number | null;
  speed: string;
  color: 'white' | 'black';
  result: Result;
  opp: string;
  oppR: number | null;
  myR: number | null;
  opening: string;
  plies: number;
  hasClock: boolean;
  lostOnTime: boolean;
  clock20: number | null;
  peak: number | null;
  slipped: boolean;
  kingCentre: boolean;
  book: BookInfo | null;
  decided: number;
  checked: number;
}
type CheckedGame = GameRow & { mistakes: FoundMistake[] };
export interface ReportMeta {
  id: string;
  site: Site;
  user: string;
  since: number;
  until?: number;
  speeds: string[];
  color: string;
}
export interface Report extends ReportMeta {
  v: number;
  at: number;
  until: number;
  deep: boolean;
  partial: boolean;
  games: GameRow[];
  mistakes: FoundMistake[];
}
export interface HabitItem {
  i: number;
  m: FoundMistake;
  g: GameRow;
  key: string;
}
export interface Habit {
  title: string;
  short: string;
  drill: boolean;
  tone: string;
  slow?: boolean;
  fix?: string[];
  prompt?: string;
}
export interface FetchRange {
  since: number;
  until?: number;
}
interface PoolQuestion extends Move {
  ply: number;
  pos: Position;
}
interface PoolAnswer {
  ply: number;
  depth: number;
  best: { from: number; to: number; score: number; reply: Move | null } | null;
  played: { score: number; reply: Move | null } | null;
  goods: Move[];
}
interface EnginePool {
  size: number;
  run(list: PoolQuestion[], ms: number): Promise<PoolAnswer[]>;
  stop(): void;
}
interface BookMatch {
  op: string | null;
  depth: number;
  left?: boolean;
  right?: string;
  why?: string;
  played?: string;
  oppLeft?: boolean;
  oppMove?: string;
}
interface SyncEngine {
  analyse(pos: Position, ms: number): EngineResult;
}
export interface Job {
  state: 'running' | 'done' | 'cancelled';
  meta: ReportMeta;
  total: number;
  done: number;
  results: (CheckedGame | undefined)[];
  feed: { g: CheckedGame; m: FoundMistake }[];
  started: number;
  deep: boolean;
  saved?: Report;
  on(fn: (j: Job) => void): () => void;
  cancel(): void;
  report(): Report;
}
interface HabitStat {
  count: number;
  cost: GameRow[];
  weight?: number;
}
export interface OpeningStat {
  key: string;
  op: string | null;
  name: string | null;
  color: string | null;
  games: number;
  pts: number;
  left: Record<string, number>;
  cats: Record<string, { n: number; moves: number[] }>;
}
export interface Surprise {
  op: string;
  sans: string;
  n: number;
  lost: number;
}
export interface Week {
  t: number;
  games: number;
  mistakes: number;
}
export type Summary = ReturnType<typeof summary>;

/* Tempo: find the mistakes a player keeps making.
 Downloads games (Lichess, Chess.com) or reads a PGN file, checks every move with the built-in engine
 in a pool of Web Workers, sorts the big mistakes into habits and keeps the report in this browser.
 Nothing leaves the device except the requests to Lichess and Chess.com for the games themselves. */
const strip = (s: string) => String(s).replace(/[+#?!]/g, '');
const same = (a?: string, b?: string) => (a ?? '').toLowerCase() === (b ?? '').toLowerCase();
const DAY = 864e5;

// ---------- Reading games ----------
export function replay(sans: string[]) {
  let pos = C.start();
  const out = [];
  for (let i = 0; i < sans.length; i++) {
    const want = strip(sans[i]);
    const legal = C.legal(pos);
    let mv = null;
    for (let j = 0; j < legal.length; j++)
      if (strip(C.san(pos, legal[j])) === want) {
        mv = legal[j];
        break;
      }
    if (!mv) break; // an under-promotion or a broken score: stop here, the rest is not checked
    out.push({ pos, mv, san: C.san(pos, mv) });
    pos = C.apply(pos, mv);
  }
  return { plies: out, end: pos };
}

function speedOf(initial: number | null, inc: number) {
  if (initial == null) return 'unknown';
  const t = initial + 40 * (inc || 0);
  return t < 180 ? 'bullet' : t < 480 ? 'blitz' : t < 1500 ? 'rapid' : 'classical';
}

// PGN text with one or many games. Keeps clock comments ([%clk h:mm:ss]) and skips variations.
export function parsePgn(text: string) {
  const src = String(text || '')
    .replace(/\r/g, '')
    .replace(/^﻿/, '');
  const chunks = src.split(/\n(?=\s*\[Event\s)/);
  const out: ParsedPgn[] = [];
  chunks.forEach(ch => {
    const headers: Record<string, string> = {};
    ch.replace(/^\s*\[(\w+)\s+"((?:[^"\\]|\\.)*)"\]\s*$/gm, (_, k, v) => {
      headers[k] = v.replace(/\\"/g, '"');
      return '';
    });
    const body = ch.replace(/^\s*\[.*\]\s*$/gm, ' ');
    const sans = [];
    const clocks = [];
    let depth = 0;
    let m;
    const re = /\{[^}]*\}|;[^\n]*|\(|\)|[^\s{}();]+/g;
    while ((m = re.exec(body))) {
      let t = m[0];
      if (t === '(') {
        depth++;
        continue;
      }
      if (t === ')') {
        depth = Math.max(0, depth - 1);
        continue;
      }
      if (depth) continue;
      if (t[0] === '{') {
        const k = /\[%clk\s+(\d+):(\d+):(\d+(?:\.\d+)?)\]/.exec(t);
        if (k && sans.length) clocks[sans.length - 1] = +k[1] * 3600 + +k[2] * 60 + +k[3];
        continue;
      }
      if (t[0] === ';' || t[0] === '$') continue;
      if (/^(1-0|0-1|1\/2-1\/2|\*)$/.test(t)) continue;
      t = t.replace(/^\d+\.+/, '');
      if (!t || /^\d+$/.test(t) || /^\.+$/.test(t)) continue;
      sans.push(t.replace(/^0-0-0/, 'O-O-O').replace(/^0-0/, 'O-O'));
    }
    if (sans.length) out.push({ headers, sans, clocks: clocks.length ? clocks : null });
  });
  return out;
}

// The name that appears in the most games of a file: almost always the file's owner.
export function namesInPgn(parsed: ParsedPgn[]) {
  const n: Record<string, number> = {};
  parsed.forEach((p: ParsedPgn) => {
    [p.headers.White, p.headers.Black].forEach(x => {
      if (x && x !== '?') n[x] = (n[x] || 0) + 1;
    });
  });
  return Object.keys(n)
    .sort((a, b) => n[b] - n[a])
    .map(k => ({
      name: k,
      games: n[k],
    }));
}

function dateOf(h: Record<string, string>) {
  const d = /(\d{4})\.(\d{2})\.(\d{2})/.exec(h.UTCDate || h.Date || h.EndDate || '');
  if (!d) return null;
  const t = /(\d{2}):(\d{2}):(\d{2})/.exec(h.UTCTime || h.EndTime || '') || [0, 12, 0, 0];
  return Date.UTC(+d[1], +d[2] - 1, +d[3], +t[1], +t[2], +t[3]);
}

export function fromPgn(p: ParsedPgn, user: string, site?: Site): Game | null {
  const h = p.headers,
    color = same(h.White, user) ? 'white' : same(h.Black, user) ? 'black' : null;
  if (!color || (h.SetUp === '1' && h.FEN) || (h.Variant && !/standard/i.test(h.Variant))) return null;
  const r = h.Result,
    result =
      r === '1/2-1/2'
        ? 'draw'
        : r === '1-0'
          ? color === 'white'
            ? 'win'
            : 'loss'
          : r === '0-1'
            ? color === 'black'
              ? 'win'
              : 'loss'
            : null;
  if (!result) return null;
  const tc = /^(\d+)(?:\+(\d+))?$/.exec(h.TimeControl || ''),
    initial = tc ? +tc[1] : null,
    inc = tc && tc[2] ? +tc[2] : 0;
  let opening = h.Opening || '';
  if (!opening && h.ECOUrl)
    opening = decodeURIComponent(h.ECOUrl.split('/').pop()!)
      .split('...')[0]
      .replace(/-/g, ' ')
      .replace(/\s\d.*$/, '')
      .trim();
  const me = color === 'white' ? 'White' : 'Black',
    them = color === 'white' ? 'Black' : 'White';
  const link = h.Link || (/^https?:/.test(h.Site || '') ? h.Site : '');
  return {
    site: site || 'file',
    url: link,
    date: dateOf(h),
    speed: /\//.test(h.TimeControl || '') ? 'classical' : speedOf(initial, inc),
    color,
    result,
    opp: h[them] || '?',
    oppR: +h[`${them}Elo`] || null,
    myR: +h[`${me}Elo`] || null,
    sans: p.sans,
    clocks: p.clocks,
    initial,
    inc,
    evals: null,
    opening,
    termination: /time/i.test(h.Termination || '') ? 'time' : '',
  };
}

function mateCp(m: number, ply: number) {
  if (m === 0) return ply % 2 === 0 ? 3000 : -3000; // the side that just moved gave mate
  return m > 0 ? 3000 : -3000;
}
export function fromLichess(g: LichessGame, user: string): Game | null {
  if (g.variant !== 'standard' || !g.moves || g.status === 'aborted' || g.status === 'noStart' || g.initialFen) return null;
  const w = g.players.white,
    b = g.players.black,
    wn = w.user ? w.user.name : '';
  const color = same(wn, user) ? 'white' : 'black',
    me = color === 'white' ? w : b,
    op = color === 'white' ? b : w;
  const evals = g.analysis?.length ? g.analysis.map((a, i) => (a.mate !== undefined ? mateCp(a.mate, i) : (a.eval ?? null))) : null;
  const best = g.analysis?.map(a => a.best ?? null) ?? null;
  return {
    site: 'lichess',
    url: `https://lichess.org/${g.id}${color === 'black' ? '/black' : ''}`,
    date: g.lastMoveAt || g.createdAt,
    speed: g.speed === 'ultraBullet' ? 'bullet' : g.speed === 'correspondence' ? 'classical' : g.speed,
    color,
    result: g.winner ? (g.winner === color ? 'win' : 'loss') : 'draw',
    opp: op.user ? op.user.name : op.aiLevel ? `Computer level ${op.aiLevel}` : 'Anonymous',
    oppR: op.rating || null,
    myR: me.rating || null,
    sans: g.moves.split(' ').filter(Boolean),
    clocks: g.clocks?.map(c => c / 100) ?? null,
    initial: g.clock ? g.clock.initial : null,
    inc: g.clock ? g.clock.increment : 0,
    evals,
    lichessBest: best,
    opening: g.opening ? g.opening.name : '',
    termination: g.status === 'outoftime' ? 'time' : g.status,
  };
}

const DRAWN = /^(agreed|repetition|stalemate|insufficient|50move|timevsinsufficient)$/;
export function fromChessCom(g: ChessComGame, user: string): Game | null {
  if (g.rules !== 'chess' || !g.pgn) return null;
  const p = parsePgn(g.pgn)[0];
  if (!p) return null;
  const x = fromPgn(p, user, 'chesscom');
  if (!x) return null;
  const mine = x.color === 'white' ? g.white : g.black,
    other = x.color === 'white' ? g.black : g.white;
  x.url = g.url || x.url;
  x.date = g.end_time ? g.end_time * 1000 : x.date;
  x.speed = g.time_class === 'daily' ? 'classical' : g.time_class || x.speed;
  x.result = mine.result === 'win' ? 'win' : DRAWN.test(mine.result) ? 'draw' : 'loss';
  x.termination = mine.result === 'timeout' ? 'time' : x.termination;
  x.opp = other.username;
  x.oppR = other.rating;
  x.myR = mine.rating;
  return x;
}

// ---------- Downloading ----------
async function getJson<T>(url: string, notFound: string): Promise<T> {
  const r = await fetch(url);
  if (r.status === 404) throw new Error(notFound);
  if (r.status === 429) throw new Error('The site asked us to slow down. Wait a minute and try again.');
  if (!r.ok) throw new Error(`The site answered with error ${r.status}.`);
  return r.json();
}
export async function checkUser(site: Site, user: string): Promise<{ name: string; rating: number | null; speed: string | null }> {
  const u = encodeURIComponent(user.trim());
  if (site === 'lichess') {
    const found = await getJson<LichessUser>(`https://lichess.org/api/user/${u}`, `There is no Lichess player called “${user}”.`);
    if (found.disabled || found.closed) throw new Error('That Lichess account is closed.');
    const speed = ['blitz', 'rapid', 'bullet', 'classical'].find(k => found.perfs?.[k]?.games);
    return { name: found.username, rating: (speed && found.perfs?.[speed].rating) || null, speed: speed ?? null };
  }
  const address = `https://api.chess.com/pub/player/${u.toLowerCase()}`,
    found = await getJson<ChessComUser>(address, `There is no Chess.com player called “${user}”.`),
    stats = await getJson<ChessComStats>(`${address}/stats`, '').catch((): ChessComStats => ({}));
  const speed = ['blitz', 'rapid', 'bullet', 'daily'].find(k => stats[`chess_${k}`]?.last);
  return { name: found.username || user, rating: (speed && stats[`chess_${speed}`]?.last?.rating) || null, speed: speed ?? null };
}

export const MAX_GAMES = 300;
export async function fetchLichess(user: string, o: FetchRange, onCount?: (n: number) => void) {
  const url = `https://lichess.org/api/games/user/${encodeURIComponent(user)}?max=${MAX_GAMES}&since=${o.since}${o.until ? `&until=${o.until}` : ''}&perfType=ultraBullet,bullet,blitz,rapid,classical,correspondence&clocks=true&evals=true&opening=true&moves=true`;
  const r = await fetch(url, { headers: { Accept: 'application/x-ndjson' } });
  if (r.status === 404) throw new Error(`There is no Lichess player called “${user}”.`);
  if (r.status === 429) throw new Error('Lichess asked us to slow down. Wait a minute and try again.');
  if (!r.ok) throw new Error(`Lichess answered with error ${r.status}.`);
  const out: Game[] = [],
    add = (line: string) => {
      if (!line.trim()) return;
      try {
        const g = fromLichess(JSON.parse(line), user);
        if (g) out.push(g);
      } catch {
        /* one broken game does not stop the others */
      }
    };
  if (!r.body) {
    (await r.text()).split('\n').forEach(add);
    return out;
  }
  // one game per line: read them as they arrive, so the page can count along
  const reader = r.body.getReader(),
    decoder = new TextDecoder();
  let rest = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    const lines = (rest + decoder.decode(value, { stream: true })).split('\n');
    rest = lines.pop() ?? '';
    lines.forEach(add);
    onCount?.(out.length);
  }
  add(rest);
  return out;
}
export async function fetchChessCom(user: string, o: FetchRange, onCount?: (n: number) => void) {
  const address = `https://api.chess.com/pub/player/${encodeURIComponent(user.toLowerCase())}`,
    { archives = [] } = await getJson<{ archives?: string[] }>(
      `${address}/games/archives`,
      `There is no Chess.com player called “${user}”.`,
    );
  const until = o.until || Date.now() + DAY,
    out: Game[] = [];
  const months = archives
    .filter(u => {
      const m = /(\d{4})\/(\d{2})$/.exec(u);
      return !!m && Date.UTC(+m[1], +m[2], 1) > o.since && Date.UTC(+m[1], +m[2] - 1, 1) < until;
    })
    .reverse();
  for (const month of months) {
    if (out.length >= MAX_GAMES) break;
    const { games = [] } = await getJson<{ games?: ChessComGame[] }>(month, 'A month of games is missing.');
    for (const g of games.toSorted((x, y) => y.end_time - x.end_time)) {
      const t = g.end_time * 1000;
      if (t < o.since || t > until || out.length >= MAX_GAMES) continue;
      const game = fromChessCom(g, user);
      if (game) out.push(game);
    }
    onCount?.(out.length);
  }
  return out;
}
export function fromFile(text: string, user: string, o: FetchRange) {
  let games = parsePgn(text)
    .map(p => fromPgn(p, user, 'file'))
    .filter(g => g !== null);
  if (o && o.since) games = games.filter(g => !g.date || (g.date >= o.since && (!o.until || g.date <= o.until)));
  return games.sort((a, b) => (b.date || 0) - (a.date || 0)).slice(0, MAX_GAMES * 2);
}

// ---------- Your lessons ----------
export function bookMatch(color: 'white' | 'black', sans: string[]): BookMatch {
  let best: { op: string; d: number; kids: TreeNode[]; score: number } | null = null;
  for (const o of OPENINGS) {
    if (o.userSide !== color) continue;
    let kids = o.tree,
      d = 0;
    while (d < sans.length) {
      const n = kids.find(x => strip(x.san) === strip(sans[d]));
      if (!n) break;
      kids = n.replies;
      d++;
    }
    const score = d + (isFav(o.id) ? 0.5 : 0);
    if (d >= 2 && (!best || score > best.score)) best = { op: o.id, d, kids, score };
  }
  if (!best) return { op: null, depth: 0 };
  const res: BookMatch = { op: best.op, depth: best.d },
    userIdx = color === 'white' ? 0 : 1;
  if (best.d < sans.length && best.kids.length) {
    if (best.d % 2 === userIdx) {
      res.left = true;
      res.right = best.kids[0].san;
      res.why = best.kids[0].why || '';
      res.played = sans[best.d];
    } else {
      res.oppLeft = true;
      res.oppMove = sans[best.d];
    }
  }
  return res;
}

// ---------- Engine pool ----------
/** What the check needs to know about one position: the best move, the played move, and every good move. */
function toAnswer(q: PoolQuestion, r: EngineResult): PoolAnswer {
  const best = r.moves[0],
    played = r.moves.find(x => x.from === q.from && x.to === q.to);
  return {
    ply: q.ply,
    depth: r.depth,
    best: best ? { from: best.from, to: best.to, score: best.score, reply: best.reply } : null,
    played: played ? { score: played.score, reply: played.reply } : null,
    goods: best
      ? r.moves
          .filter(x => x.score >= best.score - 50)
          .slice(0, 4)
          .map(x => ({ from: x.from, to: x.to }))
      : [],
  };
}
/** Several Stockfish engines side by side: each takes the next position from the list. */
function stockfishPool(size: number): EnginePool {
  const engines = Array.from({ length: size }, () => makeEngine());
  let dead = false;
  return {
    size,
    async run(list, ms) {
      const out: (PoolAnswer | undefined)[] = Array.from({ length: list.length });
      let next = 0;
      await Promise.all(
        engines.map(async e => {
          while (!dead && next < list.length) {
            const i = next++;
            out[i] = toAnswer(list[i], await e.run(list[i].pos, ms));
          }
        }),
      );
      return out.filter(x => x !== undefined);
    },
    stop() {
      dead = true;
      engines.forEach(e => e.terminate());
    },
  };
}
/** For tests in Node: the same interface around a synchronous engine. */
export const syncEngine = (engine: SyncEngine): EnginePool => ({
  size: 1,
  run: (list, ms) => Promise.resolve(list.map(q => toAnswer(q, engine.analyse(q.pos, ms)))),
  stop() {},
});

// ---------- Checking one game ----------
const cp = (s: number) => (Math.abs(s) > 99000 ? (s > 0 ? 3000 : -3000) : s);
const winChance = (v: number) => 2 / (1 + Math.exp(-0.00368208 * Math.max(-1500, Math.min(1500, v)))) - 1;
const VALUE: Record<string, number> = { n: 3, b: 3, r: 5, q: 9 };
const isPiece = (p: string) => p !== '.' && !!VALUE[p.toLowerCase()];
function phaseOf(pos: Position, ply: number): Phase {
  if (ply < 24) return 'opening';
  return pos.b.reduce((sum, c) => sum + (VALUE[c.toLowerCase()] || 0), 0) <= 26 ? 'endgame' : 'middlegame';
}
const uci = (u: string | null | undefined): Move | null =>
  u && u.length >= 4 ? { from: C.sq(u.slice(0, 2)), to: C.sq(u.slice(2, 4)) } : null;
const sameMove = (a: Move, b: Move) => a.from === b.from && a.to === b.to;

/** Compares every move of one game with the best move and keeps the big mistakes. */
export async function checkGame(game: Game, eng: EnginePool, deep: boolean): Promise<CheckedGame> {
  const plies = replay(game.sans).plies,
    user = game.color === 'white' ? 0 : 1,
    sign = user === 0 ? 1 : -1;
  const book = bookMatch(
    game.color,
    plies.map(p => p.san),
  );
  const ev = game.evals && game.evals.length >= plies.length - 1 ? game.evals : null;
  const siteEval = (i: number): number | null => {
    if (i < 0) return 20;
    const v = ev?.[i];
    return v == null ? null : v * sign;
  };
  const list: PoolQuestion[] = [];
  plies.forEach((p, i) => {
    if (i % 2 !== user || i < book.depth || i >= 150 || C.legal(p.pos).length < 2) return;
    if (ev) {
      const b = siteEval(i - 1),
        a = siteEval(i);
      if (b == null || a == null || winChance(b) - winChance(a) < (deep ? 0.12 : 0.2)) return;
    }
    const { b, turn, castle, ep } = p.pos;
    list.push({ ply: i, pos: { b, turn, castle, ep }, from: p.mv.from, to: p.mv.to });
  });
  const answers = await eng.run(list, ev ? (deep ? 900 : 500) : deep ? 600 : 250);

  const mistakes: FoundMistake[] = [],
    series: { ply: number; v: number }[] = [];
  ev?.forEach((v, i) => {
    if (i % 2 === user) series.push({ ply: i, v: (v ?? 0) * sign });
  });
  for (const r of answers) {
    if (!r.best || !r.played) continue;
    const p = plies[r.ply];
    const before = ev ? (siteEval(r.ply - 1) ?? 0) : cp(r.best.score),
      after = ev ? (siteEval(r.ply) ?? 0) : cp(r.played.score);
    if (!ev) series.push({ ply: r.ply, v: before });
    const drop = winChance(before) - winChance(after);
    if (drop < (deep ? 0.18 : 0.3)) continue;

    const afterPos = C.apply(p.pos, p.mv),
      reply = r.played.reply;
    let cat: HabitKey = 'other',
      lost: string | null = null,
      by: string | null = null;
    if (after <= -2500 && before > -2500) cat = 'mate';
    else if (before >= 2500 && after < 2500) cat = 'missedmate';
    else if (reply && isPiece(afterPos.b[reply.to])) {
      cat = 'hang';
      lost = afterPos.b[reply.to].toLowerCase();
      by = afterPos.b[reply.from].toLowerCase();
    } else if (isPiece(p.pos.b[r.best.to]) && p.mv.to !== r.best.to) cat = 'free';

    const goods = r.goods.slice(),
      siteBest = uci(game.lichessBest?.[r.ply]);
    if (siteBest && !goods.some(g => sameMove(g, siteBest))) goods.unshift(siteBest);
    const legal = C.legal(p.pos);
    const toSan = (m: Move) => {
      const x = legal.find(l => sameMove(l, m));
      return x ? C.san(p.pos, x) : null;
    };
    const left = game.clocks?.[r.ply] ?? null;
    let spent: number | null = null;
    if (left != null) {
      const prev = r.ply >= 2 ? game.clocks![r.ply - 2] : game.initial;
      if (prev != null) spent = Math.max(0, prev + (r.ply >= 2 ? game.inc || 0 : 0) - left);
    }
    const replyMove = reply && C.legal(afterPos).find(l => sameMove(l, reply));
    mistakes.push({
      ply: r.ply,
      sans: plies
        .slice(0, r.ply)
        .map(x => x.san)
        .join(' '),
      played: p.san,
      best: toSan(siteBest || r.best),
      goods: goods.map(toSan).filter(s => s !== null),
      reply: replyMove ? C.san(afterPos, replyMove) : null,
      cat,
      lost,
      by,
      before: Math.round(before),
      after: Math.round(after),
      drop: Math.round(drop * 100) / 100,
      spent: spent == null ? null : Math.round(spent * 10) / 10,
      left: left == null ? null : Math.round(left),
      fast: spent != null && spent < 5 && left! >= 30 && game.speed !== 'bullet',
      tt: left != null && left < 20,
      phase: phaseOf(p.pos, r.ply),
      move: Math.floor(r.ply / 2) + 1,
    });
  }

  series.sort((a, b) => a.ply - b.ply);
  const peak = series.reduce((m, s) => (s.v > m.v ? s : m), { v: -Infinity, ply: -1 });
  const slipped = peak.v >= 300 && game.result !== 'win';
  if (slipped) {
    const worst = mistakes.filter(m => m.ply >= peak.ply).sort((a, b) => b.drop! - a.drop!)[0];
    if (worst) worst.slip = true;
  }
  const decided = game.result === 'loss' ? mistakes.findIndex(m => m.before! >= -150 && m.after! <= -250) : -1;
  const castled = plies.some((p, i) => i % 2 === user && i < 24 && p.san.startsWith('O-O'));
  const at12 = plies[23] ? C.apply(plies[23].pos, plies[23].mv).b : null;
  const kingHome = !!at12 && at12[user === 0 ? 60 : 4] === (user === 0 ? 'K' : 'k') && at12.includes('Q') && at12.includes('q');
  const clock20 =
    game.clocks && game.initial && game.clocks[38 + user] != null ? Math.round((game.clocks[38 + user] / game.initial) * 100) : null;
  return {
    url: game.url,
    date: game.date,
    speed: game.speed,
    color: game.color,
    result: game.result,
    opp: game.opp,
    oppR: game.oppR,
    myR: game.myR,
    opening: game.opening,
    plies: plies.length,
    hasClock: !!game.clocks,
    lostOnTime: game.result === 'loss' && game.termination === 'time',
    clock20,
    peak: peak.v === -Infinity ? null : Math.round(peak.v),
    slipped,
    kingCentre: !castled && kingHome,
    book: book.op
      ? {
          op: book.op,
          depth: book.depth,
          left: !!book.left,
          right: book.right,
          why: book.why,
          played: book.played,
          oppLeft: !!book.oppLeft,
          oppMove: book.oppMove,
          sans: plies
            .slice(0, book.depth)
            .map(x => x.san)
            .join(' '),
        }
      : null,
    decided,
    mistakes,
    checked: list.length,
  };
}

// ---------- A whole check ----------
let job: Job | null = null;
export const currentJob = () => job;
const poolSize = () => Math.max(1, Math.min(2, (globalThis.navigator?.hardwareConcurrency || 4) - 1));
export function estimate(games: Game[], deep: boolean) {
  const secs =
    games.reduce((s, g) => s + (g.evals ? 3 * (deep ? 0.9 : 0.5) : Math.min(70, g.sans.length / 2) * 0.75 * (deep ? 0.6 : 0.25)), 0) /
    poolSize();
  return Math.max(1, Math.round(secs / 60));
}
export function start(meta: ReportMeta, games: Game[], deep: boolean, engineOverride?: EnginePool): Job {
  if (job?.state === 'running') job.cancel();
  const listeners = new Set<(j: Job) => void>(),
    eng = engineOverride || stockfishPool(poolSize());
  const J: Job = {
    state: 'running',
    meta,
    total: games.length,
    done: 0,
    results: Array.from({ length: games.length }),
    feed: [],
    started: Date.now(),
    deep: !!deep,
    on(fn) {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    cancel() {
      if (J.state === 'running') {
        J.state = 'cancelled';
        eng.stop();
        emit();
      }
    },
    report: () => build(J),
  };
  const emit = () =>
    [...listeners].forEach(f => {
      try {
        f(J);
      } catch (e) {
        console.error(e);
      }
    });
  job = J;
  let next = 0;
  async function lane() {
    while (J.state === 'running' && next < games.length) {
      const k = next++;
      try {
        const r = await checkGame(games[k], eng, deep);
        if (J.state !== 'running') return;
        J.results[k] = r;
        J.feed = [
          ...r.mistakes
            .slice(-2)
            .reverse()
            .map(m => ({ g: r, m })),
          ...J.feed,
        ].slice(0, 8);
      } catch (e) {
        console.error(e);
      }
      if (J.state !== 'running') return;
      J.done++;
      if (J.done % 10 === 0) save(build(J));
      if (J.done === games.length) {
        J.state = 'done';
        eng.stop();
        J.saved = build(J);
        save(J.saved);
      }
      emit();
    }
  }
  for (let i = 0; i <= eng.size; i++) void lane();
  return J;
}
function build(J: Job): Report {
  const games: GameRow[] = [],
    mistakes: FoundMistake[] = [];
  for (const r of J.results) {
    if (!r) continue;
    const { mistakes: found, ...row } = r,
      first = mistakes.length;
    found.forEach(m => mistakes.push(Object.assign(m, { g: games.length })));
    games.push({ ...row, decided: r.decided >= 0 ? first + r.decided : -1 });
  }
  const { id, site, user, since, until, speeds, color } = J.meta;
  return {
    id,
    v: 1,
    at: J.started,
    site,
    user,
    since,
    until: until || J.started,
    speeds,
    color,
    deep: J.deep,
    partial: J.state !== 'done',
    games,
    mistakes,
  };
}

// ---------- Saved reports ----------
const KEY = 'openingLab.reports.v1';
export function saved(): Report[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || 'null') || [];
  } catch {
    return [];
  }
}
export function save(rep: Report) {
  let all = saved().filter((r: Report) => r.id !== rep.id);
  all.unshift(rep);
  all = all.slice(0, 3);
  for (let n = all.length; n > 0; n--) {
    try {
      localStorage.setItem(KEY, JSON.stringify(all.slice(0, n)));
      return;
    } catch {
      /* storage or the engine is not there: carry on */
    }
  }
}
export function latest(): Report | null {
  return saved()[0] || null;
}
export function previous(rep: Report): Report | null {
  return (
    saved().filter((r: Report) => r.id !== rep.id && !r.partial && same(r.user, rep.user) && r.site === rep.site && r.at < rep.at)[0] ||
    null
  );
}

// ---------- Turning a report into habits ----------
export const HABITS: Record<HabitKey, Habit> = {
  hang: {
    title: 'You leave pieces where they can be taken for free',
    short: 'Pieces left to be taken',
    drill: true,
    tone: 'red',
    fix: [
      'Can a pawn or a smaller piece take it on its new square?',
      'Is it protected there? Count attackers and defenders.',
      "What did my opponent's last move start attacking?",
    ],
    prompt: 'Find a move that keeps all your pieces safe.',
  },
  fast: {
    title: 'You move fast when the position gets sharp',
    short: 'Big mistakes made in under 5 seconds',
    drill: true,
    tone: 'violet',
    slow: true,
    fix: [
      'When a capture or a check is possible, stop.',
      'Count to ten and look at every capture and check for both sides.',
      'Only then move. You have the time.',
    ],
    prompt: 'Take your time. Find the best move.',
  },
  slip: {
    title: 'You let winning positions slip',
    short: 'Winning games that slipped away',
    drill: true,
    tone: 'ochre',
    fix: [
      'When you are a piece up, trade pieces, not pawns.',
      'Keep your king safe before you attack.',
      'Ask what your opponent wants, and stop it first.',
    ],
    prompt: 'You are winning here. Find the move that keeps the win.',
  },
  free: {
    title: 'You miss free pieces',
    short: 'Free pieces you did not take',
    drill: true,
    tone: 'ochre',
    fix: [
      'After every move your opponent makes, ask: what did they leave unprotected?',
      'Look at every capture you have before anything else.',
      'Check that the piece is really free: count the defenders.',
    ],
    prompt: 'Your opponent left something unprotected. Find it.',
  },
  mate: {
    title: 'You allow checkmate',
    short: 'Mates you allowed',
    drill: true,
    tone: 'red',
    fix: [
      'Look at every check your opponent can give after your move.',
      'Watch the back rank: give your king an escape square.',
      'When pieces gather near your king, defend first.',
    ],
    prompt: 'There is a mating threat against you. Stop it.',
  },
  missedmate: {
    title: 'You miss checkmates',
    short: 'Mates you missed',
    drill: true,
    tone: 'teal',
    fix: [
      'When their king has few squares, look at every check first.',
      'Checks, captures, threats: in that order.',
      'Picture the king boxed in: which piece gives the last check?',
    ],
    prompt: 'You have a checkmate. Find it.',
  },
  book: {
    title: 'You leave your lessons early',
    short: 'Left your lesson early',
    drill: true,
    tone: 'blue',
    fix: [
      'Replay the line in the lesson until move 12.',
      'Learn why the lesson move is played, not just the move.',
      'Take the quiz again for these lines.',
    ],
    prompt: 'Play the move from your lesson.',
  },
  kingCentre: {
    title: 'You leave your king in the centre',
    short: 'King left in the centre',
    drill: false,
    tone: 'red',
    fix: [
      'Castle by move 10 unless there is a clear reason not to.',
      'Do not open the centre while your king is still there.',
      'Develop the kingside pieces first, so you can castle.',
    ],
  },
  time: {
    title: 'You run out of time',
    short: 'Games lost on time',
    drill: false,
    tone: 'violet',
    fix: [
      'Play your opening moves quickly: you know them.',
      'Save your time for the moves after your lessons end.',
      'With under a minute left, play simple, safe moves.',
    ],
  },
  other: { title: 'Other big mistakes', short: 'Other big mistakes', drill: true, tone: 'grey', prompt: 'Find the best move.' },
};

// Every position the player can train from one report, grouped by habit.
export function items(rep: Report) {
  const by = {} as Record<HabitKey, HabitItem[]>;
  (Object.keys(HABITS) as HabitKey[]).forEach(k => {
    by[k] = [];
  });
  rep.mistakes.forEach((m: FoundMistake, i: number) => {
    const it = { i, m, g: rep.games[m.g!], key: `${rep.games[m.g!].url || `${rep.id}:${m.g}`}|${m.ply}` };
    if (!m.goods || !m.goods.length) return;
    by[m.cat].push(it);
    if (m.fast) by.fast.push(it);
    if (m.slip) by.slip.push(it);
  });
  rep.games.forEach((g: GameRow, gi: number) => {
    if (g.book && g.book.left && g.book.right) {
      const ms = g.book.sans;
      by.book.push({
        i: -1,
        g,
        key: `${g.url || `${rep.id}:${gi}`}|book`,
        m: {
          ply: g.book.depth,
          sans: ms,
          played: g.book.played || '',
          best: g.book.right,
          goods: [g.book.right],
          why: g.book.why,
          cat: 'book',
          move: Math.floor(g.book.depth / 2) + 1,
          g: gi,
        },
      });
    }
  });
  (Object.keys(by) as HabitKey[]).forEach(k => {
    by[k].sort((a, b) => Number(b.g.decided === b.i) - Number(a.g.decided === a.i) || (b.m.drop || 0) - (a.m.drop || 0));
  });
  return by;
}

export function summary(rep: Report) {
  const G = rep.games,
    M = rep.mistakes,
    n = G.length || 1,
    by = items(rep);
  const lost = (g: GameRow) => g.result === 'loss';
  const decidedBy = (test: (m: FoundMistake) => boolean) => G.filter((g: GameRow) => lost(g) && g.decided >= 0 && test(M[g.decided]));
  const stat: Record<HabitKey, HabitStat> = {
    hang: { count: M.filter((m: FoundMistake) => m.cat === 'hang').length, cost: decidedBy((m: FoundMistake) => m.cat === 'hang') },
    fast: { count: M.filter((m: FoundMistake) => !!m.fast).length, cost: decidedBy((m: FoundMistake) => !!m.fast) },
    slip: { count: G.filter((g: GameRow) => g.slipped).length, cost: G.filter((g: GameRow) => g.slipped) },
    free: { count: M.filter((m: FoundMistake) => m.cat === 'free').length, cost: decidedBy((m: FoundMistake) => m.cat === 'free') },
    mate: { count: M.filter((m: FoundMistake) => m.cat === 'mate').length, cost: decidedBy((m: FoundMistake) => m.cat === 'mate') },
    missedmate: {
      count: M.filter((m: FoundMistake) => m.cat === 'missedmate').length,
      cost: G.filter((g: GameRow, gi: number) => g.result !== 'win' && M.some((m: FoundMistake) => m.g === gi && m.cat === 'missedmate')),
    },
    book: {
      count: G.filter((g: GameRow) => g.book && g.book.left).length,
      cost: G.filter((g: GameRow) => lost(g) && g.book && g.book.left),
      weight: 0.5,
    },
    kingCentre: {
      count: G.filter((g: GameRow) => g.kingCentre).length,
      cost: G.filter((g: GameRow) => lost(g) && g.kingCentre),
      weight: 0.6,
    },
    time: { count: G.filter((g: GameRow) => g.lostOnTime).length, cost: G.filter((g: GameRow) => g.lostOnTime) },
    other: { count: M.filter((m: FoundMistake) => m.cat === 'other').length, cost: decidedBy((m: FoundMistake) => m.cat === 'other') },
  };
  const keys = (Object.keys(stat) as HabitKey[]).filter(k => k !== 'other' && stat[k].count >= 2);
  const rank = (k: HabitKey) => stat[k].cost.length * (stat[k].weight || 1) + stat[k].count / 1000;
  keys.sort((a, b) => rank(b) - rank(a));
  const top = keys.slice(0, 3),
    smaller = keys.slice(3).concat(stat.other.count ? ['other'] : []);
  const union: GameRow[] = [];
  top.forEach(k => {
    stat[k].cost.forEach((g: GameRow) => {
      if (!union.includes(g)) union.push(g);
    });
  });

  const res = { win: 0, draw: 0, loss: 0 };
  G.forEach((g: GameRow) => {
    res[g.result]++;
  });
  // when: big mistakes by move number
  const hist: number[] = [];
  for (let i = 0; i < 50; i++) hist.push(0);
  M.forEach((m: FoundMistake) => {
    hist[Math.min(49, m.move - 1)]++;
  });
  const win = 9;
  let bestW = 0;
  let bestSum = -1;
  for (let s = 0; s + win <= 50; s++) {
    let sum = 0;
    for (let t = s; t < s + win; t++) sum += hist[t];
    if (sum > bestSum) {
      bestSum = sum;
      bestW = s;
    }
  }
  const inBook = G.filter((g: GameRow) => g.book);
  const bookEnd = inBook.length ? Math.round(inBook.reduce((a, g) => a + g.book!.depth, 0) / inBook.length / 2) : null;
  // phases
  const ph = { opening: 0, middlegame: 0, endgame: 0 };
  M.forEach((m: FoundMistake) => {
    ph[m.phase!]++;
  });
  // clock
  const timed = M.filter((m: FoundMistake) => m.spent != null),
    withC20 = G.filter((g: GameRow) => g.clock20 != null);
  const clock = {
    any: G.some((g: GameRow) => g.hasClock),
    fastShare: timed.length ? Math.round((timed.filter((m: FoundMistake) => m.spent! < 5).length / timed.length) * 100) : null,
    lostOnTime: stat.time.count,
    left20: withC20.length ? Math.round(withC20.reduce((a, g) => a + (g.clock20 ?? 0), 0) / withC20.length) : null,
  };
  // weeks
  const wk: Record<number, Week> = {};
  G.forEach(g => {
    if (!g.date) return;
    const d = new Date(g.date),
      monday = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    wk[monday] = wk[monday] || { t: monday, games: 0, mistakes: 0 };
    wk[monday].games++;
  });
  M.forEach((m: FoundMistake) => {
    const g = G[m.g!];
    if (!g.date) return;
    const d = new Date(g.date),
      monday = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    if (wk[monday]) wk[monday].mistakes++;
  });
  const weeks = Object.values(wk)
    .filter(w => w.games >= 2)
    .sort((a, b) => a.t - b.t);
  // openings
  const ops: Record<string, OpeningStat> = {};
  G.forEach(g => {
    const key = g.book ? g.book.op : `name:${(g.opening || '').split(':')[0] || 'Other'}:${g.color}`;
    const o = (ops[key] = ops[key] || {
      key,
      op: g.book ? g.book.op : null,
      name: g.book ? null : (g.opening || '').split(':')[0] || 'Other openings',
      color: g.color,
      games: 0,
      pts: 0,
      left: {},
      cats: {},
    });
    o.games++;
    o.pts += g.result === 'win' ? 1 : g.result === 'draw' ? 0.5 : 0;
    if (g.book && g.book.left) {
      const lk = `${g.book.depth}|${g.book.played}|${g.book.right}`;
      o.left[lk] = (o.left[lk] || 0) + 1;
    }
  });
  M.forEach((m: FoundMistake) => {
    const g = G[m.g!],
      key = g.book ? g.book.op : `name:${(g.opening || '').split(':')[0] || 'Other'}:${g.color}`;
    const o = ops[key];
    if (o) {
      const ck = m.cat;
      o.cats[ck] = o.cats[ck] || { n: 0, moves: [] };
      o.cats[ck].n++;
      o.cats[ck].moves.push(m.move);
    }
  });
  let opList = Object.values(ops).sort((a, b) => b.games - a.games);
  const others = opList.filter(o => !o.op && o.games < 2);
  if (others.length > 1) {
    opList = opList.filter(o => !others.includes(o));
    opList.push(
      others.reduce(
        (acc, o) => {
          acc.games += o.games;
          acc.pts += o.pts;
          Object.keys(o.cats).forEach(c => {
            acc.cats[c] = acc.cats[c] || { n: 0, moves: [] };
            acc.cats[c].n += o.cats[c].n;
            acc.cats[c].moves = acc.cats[c].moves.concat(o.cats[c].moves);
          });
          return acc;
        },
        { key: 'rest', op: null, name: 'Other openings', color: null, games: 0, pts: 0, left: {}, cats: {} },
      ),
    );
  }
  // surprises: opponent moves outside the lessons
  const sur: Record<string, Surprise> = {};
  G.forEach((g: GameRow) => {
    if (!g.book || !g.book.oppLeft) return;
    const k = `${g.book.op}|${g.book.sans} ${g.book.oppMove}`;
    sur[k] = sur[k] || { op: g.book.op, sans: (g.book.sans ? `${g.book.sans} ` : '') + g.book.oppMove, n: 0, lost: 0 };
    sur[k].n++;
    if (g.result === 'loss') sur[k].lost++;
  });
  const surprises = Object.values(sur)
    .sort((a, b) => b.n - a.n || b.lost - a.lost)
    .slice(0, 5);
  return {
    stat,
    top,
    smaller,
    union,
    results: res,
    hist,
    band: { from: bestW + 1, to: bestW + win, share: M.length ? Math.round((bestSum / M.length) * 100) : 0 },
    bookEnd,
    phases: ph,
    clock,
    weeks,
    openings: opList,
    surprises,
    items: by,
    n,
    total: M.length,
  };
}

// Before/now for the habits of this report, per 10 games.
export function compare(rep: Report, prev: Report | null) {
  if (!prev) return null;
  const a = summary(prev),
    b = summary(rep);
  return b.top.map(k => ({
    key: k,
    before: Math.round((a.stat[k].count / a.n) * 100) / 10,
    now: Math.round((b.stat[k].count / b.n) * 100) / 10,
  }));
}

// ---------- Training progress on report positions ----------
const FKEY = 'openingLab.fix.v1';
export function fixes(): Record<string, { streak: number; tries: number; last?: number; cleared?: boolean }> {
  try {
    return JSON.parse(localStorage.getItem(FKEY) || 'null') || {};
  } catch {
    return {};
  }
}
export function fixAnswer(key: string, ok: boolean) {
  const f = fixes(),
    s = f[key] || { streak: 0, tries: 0 };
  s.tries++;
  s.streak = ok ? s.streak + 1 : 0;
  s.last = Date.now();
  if (s.streak >= 2) s.cleared = true;
  f[key] = s;
  try {
    localStorage.setItem(FKEY, JSON.stringify(f));
  } catch {
    /* storage or the engine is not there: carry on */
  }
  return s;
}
const PKEY = 'openingLab.plan.v1';
export function planState(rep: Report): { id: string; done: Record<number, number> } {
  try {
    const p = JSON.parse(localStorage.getItem(PKEY) || 'null') || {};
    return p.id === rep.id ? p : { id: rep.id, done: {} };
  } catch {
    return { id: rep.id, done: {} };
  }
}
export function planDone(rep: Report, day: number) {
  const p = planState(rep);
  p.done[day] = Date.now();
  try {
    localStorage.setItem(PKEY, JSON.stringify(p));
  } catch {
    /* storage or the engine is not there: carry on */
  }
}
