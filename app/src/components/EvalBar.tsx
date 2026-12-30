import { useEffect, useState } from 'react';
import * as C from '../core/chess';
import { makeEngine, sf, type Engine } from '../core/engine';
import type { Position } from '../core/types';

let engine: Engine | undefined;
/** Who is better, as a bar next to the board. It has its own engine, so it never stops the page's own searches. */
export function EvalBar({ pos, flipped, off }: { pos: Position; flipped: boolean; off: boolean }) {
  const [now, setNow] = useState<{ score: number; depth: number } | null>(null); // from White's side
  useEffect(() => {
    if (off) return;
    let live = true;
    const t = setTimeout(() => {
      if (!C.legal(pos).length) return setNow({ score: C.inCheck(pos) ? (pos.turn === 'w' ? -100000 : 100000) : 0, depth: 0 });
      engine ??= makeEngine({ light: true });
      engine.analyse(
        pos,
        2500,
        (r, done) => {
          if (live && r.moves[0] && (done || r.depth >= 8))
            setNow({ score: (pos.turn === 'w' ? 1 : -1) * r.moves[0].score, depth: r.depth });
        },
        { multipv: 1 },
      );
    }, 120);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [pos, off]);
  if (off) return null;
  const score = now?.score ?? 0,
    mate = Math.abs(score) > 90000,
    pawns = Math.abs(score / 100),
    white = score >= 0;
  const height = now == null ? 50 : mate ? (white ? 100 : 0) : Math.max(4, Math.min(96, Math.round(100 / (1 + Math.exp(-score / 220)))));
  const text = mate ? 'M' : pawns.toFixed(1),
    side = white ? 'White' : 'Black';
  return (
    <div
      className={`cc-eval${flipped ? ' flip' : ''}`}
      role="img"
      title={now ? `${sf.name || 'Engine'}${now.depth ? `, depth ${now.depth}` : ''}${sf.status ? `. ${sf.status}` : ''}` : undefined}
      aria-label={
        now == null
          ? 'Evaluation: working it out'
          : `Evaluation: ${mate ? `${side} has a forced mate` : pawns < 0.15 ? 'equal' : `${side} better by ${text}`}`
      }
    >
      <i style={{ height: `${height}%` }} />
      <b className={`${white === !flipped ? 'lo' : 'hi'} ${white ? 'w' : 'k'}`}>{now && text}</b>
    </div>
  );
}
