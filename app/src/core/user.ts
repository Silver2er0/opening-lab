export type Speed = 'slow' | 'normal' | 'fast';
export interface Settings {
  pieces: string;
  theme: string;
  coords: boolean;
  lastMove: boolean;
  speed: Speed;
  autoNext: boolean;
  sound: boolean;
  speak: boolean;
  dark: boolean;
  warn: boolean;
  strength: string;
  mode?: 'auto' | 'light' | 'dark';
  coach?: string;
  [key: string]: unknown;
}
export interface AnswerInfo {
  right: string;
  why: string;
  ply: number;
  level: number;
}
export interface PositionStats extends Partial<AnswerInfo> {
  op: string;
  sans: string;
  ok: number;
  bad: number;
}
export interface MistakeInput extends AnswerInfo {
  op: string;
  sans: string;
  wrong: string;
}
export interface Mistake extends MistakeInput {
  key: string;
  times: number;
  streak: number;
  last: number;
  cleared?: boolean;
}
export interface LastPlace {
  view: string;
  i: number;
}
interface UserData {
  favs: string[];
  visits: Record<string, { at: number; where?: LastPlace }>;
  days: Record<string, number>;
  daily: Record<string, Record<string, { ok: number; bad: number }>>;
  pos: Record<string, PositionStats>;
  mistakes: Record<string, Mistake>;
  settings: Settings;
  soundV2?: boolean;
  lookV2?: boolean;
  lookV3?: boolean;
  pairsV1?: boolean;
}

/** React components listen here, so a changed star or setting shows everywhere at once. */
const listeners = new Set<() => void>();
let version = 0;
export const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
export const getVersion = () => version;

/* Your own data, kept in this browser: favourites, openings you tried, practice days, quiz accuracy,
 the mistake bank, per-position results and settings. Level progress stays in levels.js. */
const KEY = 'openingLab.user.v1',
  PROGRESS = 'openingLab.progress.v1';
const DEFAULTS: Settings = {
  pieces: 'maestro',
  theme: 'ice',
  coords: true,
  lastMove: true,
  speed: 'normal',
  autoNext: true,
  sound: true,
  speak: false,
  dark: false,
  warn: true,
  strength: 'club',
};
let cache: UserData | null = null;
function load(): UserData {
  if (cache) return cache;
  let data: UserData;
  try {
    data = JSON.parse(localStorage.getItem(KEY) || 'null') || {};
  } catch {
    data = {} as UserData;
  }
  cache = data;
  data.favs = data.favs || [];
  data.visits = data.visits || {};
  data.days = data.days || {};
  data.daily = data.daily || {};
  data.pos = data.pos || {};
  data.mistakes = data.mistakes || {};
  data.settings = Object.assign({}, DEFAULTS, data.settings || {});
  // sound became on by default (Dec 2026): turn it on once for everyone; after that the setting is theirs
  if (!data.soundV2) {
    data.settings.sound = true;
    data.soundV2 = true;
  }
  if (!data.lookV3) {
    data.settings.pieces = 'maestro';
    data.settings.theme = 'ice';
    data.lookV2 = data.lookV3 = true;
  } // Maestro pieces and the ice board, once
  // the answer courses go to My openings next to the opening they belong to, once (Petrov → vs King's Gambit, Ruy Lopez → vs Caro-Kann)
  if (!data.pairsV1) {
    [
      ['petrov', 'vs-kings-gambit'],
      ['ruy-lopez', 'vs-caro-kann'],
    ].forEach(p => {
      const i = data.favs.indexOf(p[0]);
      if (i >= 0 && !data.favs.includes(p[1])) data.favs.splice(i + 1, 0, p[1]);
    });
    data.pairsV1 = true;
    save();
  }
  return data;
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    /* private mode */
  }
  version++;
  listeners.forEach(f => f());
}
export const dayOf = (t?: number) => {
  const d = new Date(t || Date.now());
  return `${d.getFullYear()}-${`0${d.getMonth() + 1}`.slice(-2)}-${`0${d.getDate()}`.slice(-2)}`;
};

// favourites
export function isFav(id: string) {
  return load().favs.includes(id);
}
export function toggleFav(id: string) {
  const d = load(),
    i = d.favs.indexOf(id);
  if (i >= 0) d.favs.splice(i, 1);
  else d.favs.push(id);
  const pair = ({ petrov: 'vs-kings-gambit', 'ruy-lopez': 'vs-caro-kann' } as Record<string, string>)[id]; // starring the opening also stars its answer course
  if (i < 0 && pair && !d.favs.includes(pair)) d.favs.push(pair);
  save();
  return i < 0;
}
export function favs() {
  return load().favs.slice();
}

// openings you tried; `where` remembers the last lesson so "Continue" can go back to it
export function visit(id: string, where?: LastPlace) {
  const d = load(),
    v = d.visits[id] || {};
  v.at = Date.now();
  if (where) v.where = where;
  d.visits[id] = v;
  save();
}
export function tried() {
  const v = load().visits;
  return Object.keys(v)
    .map(id => ({
      id,
      at: v[id].at,
      where: v[id].where,
    }))
    .sort((a, b) => b.at - a.at);
}
export function lastLesson() {
  return tried().filter(t => t.where)[0] || null;
}

// practice days and streak
export function practised(now?: number) {
  load().days[dayOf(now)] = 1;
  save();
}
export function streak(now?: number) {
  const d = load().days;
  let n = 0;
  let t = now || Date.now();
  if (!d[dayOf(t)]) t -= 864e5; // a streak is still alive until the end of today
  while (d[dayOf(t)]) {
    n++;
    t -= 864e5;
  }
  return n;
}
export function lastDays(n: number, now?: number) {
  const d = load().days,
    out = [],
    t = now || Date.now();
  for (let i = n - 1; i >= 0; i--) out.push(!!d[dayOf(t - i * 864e5)]);
  return out;
}

// quiz answers: per opening per day, and per position (for weak spots)
export function answer(opId: string, posKey: string, ok: boolean, info?: AnswerInfo, now?: number) {
  const d = load(),
    day = dayOf(now);
  d.daily[opId] = d.daily[opId] || {};
  const a = (d.daily[opId][day] = d.daily[opId][day] || { ok: 0, bad: 0 });
  a[ok ? 'ok' : 'bad']++;
  const p = (d.pos[`${opId}|${posKey}`] = d.pos[`${opId}|${posKey}`] || { op: opId, sans: posKey, ok: 0, bad: 0 });
  p[ok ? 'ok' : 'bad']++;
  if (info) {
    p.right = info.right;
    p.why = info.why;
    p.ply = info.ply;
    p.level = info.level;
  }
  practised(now);
  save();
}
export function accuracy(opId: string, days?: number, now?: number) {
  const d = load().daily[opId] || {};
  let ok = 0;
  let bad = 0;
  const t = now || Date.now();
  Object.keys(d).forEach(day => {
    if (days && t - new Date(`${day}T12:00:00`).getTime() > days * 864e5) return;
    ok += d[day].ok;
    bad += d[day].bad;
  });
  return ok + bad ? Math.round((100 * ok) / (ok + bad)) : null;
}
export function weakSpots(opId: string, n?: number) {
  const p = load().pos;
  return Object.keys(p)
    .map(k => p[k])
    .filter(x => x.op === opId && x.bad > 0)
    .sort((a, b) => b.bad / (b.ok + b.bad) - a.bad / (a.ok + a.bad) || b.bad - a.bad)
    .slice(0, n || 3);
}
export function posStats(opId: string, posKey: string) {
  return load().pos[`${opId}|${posKey}`] || null;
}

// mistake bank: a position leaves after two right answers in a row
export function addMistake(m: MistakeInput) {
  const d = load(),
    key = `${m.op}|${m.sans}`,
    cur = d.mistakes[key] || { op: m.op, sans: m.sans, times: 0 };
  cur.times++;
  cur.streak = 0;
  cur.last = Date.now();
  cur.wrong = m.wrong;
  cur.right = m.right;
  cur.why = m.why;
  cur.ply = m.ply;
  cur.level = m.level;
  d.mistakes[key] = cur;
  save();
}
export function mistakeAnswer(key: string, ok: boolean) {
  const d = load(),
    m = d.mistakes[key];
  if (!m) return null;
  if (ok) {
    m.streak = (m.streak || 0) + 1;
    if (m.streak >= 2) {
      delete d.mistakes[key];
      save();
      return { cleared: true };
    }
  } else {
    m.streak = 0;
    m.times++;
    m.last = Date.now();
  }
  save();
  return m;
}
export function mistakes(opId?: string) {
  const all = load().mistakes;
  return Object.keys(all)
    .map(k => {
      const m = all[k];
      m.key = k;
      return m;
    })
    .filter(m => !opId || m.op === opId)
    .sort((a, b) => b.last - a.last);
}

// settings
export function settings(): Settings {
  return Object.assign({}, load().settings);
}
export function setSetting<K extends keyof Settings>(k: K, v: Settings[K]) {
  load().settings[k] = v;
  save();
}

// backup: every Tempo key in one file
export function backup() {
  const out: Record<string, unknown> = { app: 'Tempo', version: 1, saved: new Date().toISOString() };
  [KEY, PROGRESS].forEach(k => {
    try {
      out[k] = JSON.parse(localStorage.getItem(k) || 'null');
    } catch {
      out[k] = null;
    }
  });
  return JSON.stringify(out, null, 1);
}
export function restore(text: string) {
  const o = JSON.parse(text);
  if (!o || (o.app !== 'Tempo' && o.app !== 'Opening Lab')) throw new Error('This is not a Tempo backup file.');
  [KEY, PROGRESS].forEach(k => {
    if (o[k]) localStorage.setItem(k, JSON.stringify(o[k]));
  });
  cache = null;
  version++;
  listeners.forEach(f => f());
}
/** Forgets everything in this file (Settings: reset all progress). */
export function _reset() {
  cache = {} as UserData;
  save();
  cache = null;
}
