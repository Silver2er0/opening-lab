/* The coach on screen: who it is, the mood on their face and what they say when something happens. */
import { COACHES, type Coach, type Reaction } from '../data/coaches';
import type { Mood } from './types';
import * as user from './user';

const MOOD: Record<Reaction, Mood> = {
  puzzle: 'wink',
  hello: 'happy',
  good: 'happy',
  also: 'wow',
  inaccurate: 'think',
  mistake: 'think',
  done: 'happy',
  checking: 'think',
};

export interface BuddyState {
  mood: Mood;
  line: string;
  /** goes up with every reaction, to play the little pop */ beat: number;
}
let state: BuddyState = { mood: 'happy', line: '', beat: 0 };
let last = { kind: '' as Reaction | '', at: 0, strong: 0 };
const listeners = new Set<() => void>();
export const subscribeBuddy = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
export const getBuddy = () => state;
const set = (next: Partial<BuddyState>) => {
  state = { ...state, ...next };
  listeners.forEach(f => f());
};

export const currentCoach = (): Coach => COACHES.find(c => c.id === user.settings().coach) || COACHES[0];

function pick(list: string[] = []) {
  const fresh = list.filter(x => x !== state.line),
    from = fresh.length ? fresh : list;
  return from[Math.floor(Math.random() * from.length)] || '';
}
/** A new board opens, or a new coach is picked: the coach says hello. */
export function greet() {
  last = { kind: '', at: 0, strong: 0 };
  set({ mood: 'happy', line: pick(currentCoach().say.hello), beat: state.beat + 1 });
}
/** Weak reactions (plain right or wrong) give way to the richer ones (a Stockfish verdict) that just came in. */
export function react(kind: Reaction, weak = false) {
  const now = Date.now();
  if (weak && now - last.strong < 1500) return;
  if (kind === last.kind && now - last.at < 300) return;
  last = { kind, at: now, strong: weak ? last.strong : now };
  set({ mood: MOOD[kind], line: pick(currentCoach().say[kind]), beat: state.beat + 1 });
}
export const setMood = (mood: Mood) => set({ mood });
export function pickCoach(id: string) {
  user.setSetting('coach', id);
  greet();
}

/** Saves a quiz answer and lets the coach react to it. */
export function answered(...args: Parameters<typeof user.answer>) {
  user.answer(...args);
  react(args[2] ? 'good' : 'mistake', true);
}
