import { levels, status } from '../core/levels';
import type { Opening, Step } from '../core/types';
import { isBad, userIndex } from './chessText';

export interface PoolPosition {
  key: string;
  step: Step;
  prev: Step | null;
  ply: number;
  level: number;
  lines: string[];
}
/** Every position of an opening where it is your move (only the lines you have learned, if asked). */
export function positionPool(op: Opening, onlyLearned: boolean): PoolPosition[] {
  const user = userIndex(op),
    seen = new Map<string, PoolPosition>();
  levels(op.id).forEach((lvl, i) => {
    if (lvl.watch || (onlyLearned && !status(op.id, i).learned)) return;
    lvl.steps.forEach((step, j) => {
      if (j % 2 !== user || isBad(step.node.rating)) return;
      const key = lvl.steps
          .slice(0, j)
          .map(s => s.node.san)
          .join(' '),
        old = seen.get(key);
      if (!old) seen.set(key, { key, step, prev: j ? lvl.steps[j - 1] : null, ply: j, level: i, lines: [lvl.name] });
      else if (!old.lines.includes(lvl.name)) old.lines.push(lvl.name);
    });
  });
  return [...seen.values()];
}
/** Picks one item, more often when its weight is higher. */
export function pickWeighted<T>(items: T[], weight: (x: T) => number): T {
  const w = items.map(weight);
  let t = w.reduce((a, b) => a + b, 0) * Math.random();
  for (let i = 0; i < items.length; i++) {
    t -= w[i];
    if (t <= 0 && w[i] > 0) return items[i];
  }
  return items[Math.floor(Math.random() * items.length)];
}
