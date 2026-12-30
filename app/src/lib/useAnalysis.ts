import { useEffect, useState } from 'react';
import { makeEngine, type Engine } from '../core/engine';
import type { EngineRow, Position } from '../core/types';
import { keyOf } from './chessText';

export interface Analysis {
  rows: EngineRow[];
  depth: number;
  done: boolean;
}
const known = new Map<string, Analysis>();
let shared: Engine | undefined;
/** The page's own engine (the chat and the evaluation bar have theirs). */
export const pageEngine = () => (shared ??= makeEngine());
/** What we already know about a position, without asking the engine. */
export const knownAnalysis = (pos: Position) => known.get(keyOf(pos));

/** Every move in a position, scored. Updates while the engine thinks; positions seen before answer at once. */
export function useAnalysis(pos: Position | null, ms: number): Analysis | null {
  const key = pos ? keyOf(pos) : '',
    [, refresh] = useState(0);
  useEffect(() => {
    if (!pos || known.get(key)?.done) return;
    let live = true;
    pageEngine().analyse(pos, ms, (r, done) => {
      known.set(key, { rows: r.moves, depth: r.depth, done });
      if (live) refresh(n => n + 1);
    });
    return () => {
      live = false;
      const got = known.get(key);
      if (got && !got.done) known.set(key, { ...got, done: true });
      pageEngine().cancel();
    };
    // oxlint-disable-next-line react/exhaustive-deps
  }, [key, ms]);
  return known.get(key) || null;
}
