/* Stockfish's verdict on a move the lesson does not cover. A repertoire teaches one good move; other moves can be
   just as good, so we ask Stockfish instead of calling them wrong. Texts use **bold**, see components/Rich. */
import * as C from '../core/chess';
import { sf } from '../core/engine';
import type { Move, Position } from '../core/types';
import { sameMove } from './chessText';
import { pageEngine } from './useAnalysis';
import { react } from '../core/buddy';

export interface Verdict {
  verdict: 'good' | 'inaccurate' | 'mistake';
  loss: number;
  reply: string | null;
  mine: number;
  lesson: number;
  engine: string;
}

export async function judge(pos: Position, move: Move, lesson: Move): Promise<Verdict | null> {
  react('checking');
  const r = await new Promise<Verdict | null>(resolve => {
    let told = false;
    pageEngine().analyse(pos, 1800, (res, done) => {
      // twelve moves deep is enough to judge a move in an opening: do not keep people waiting for more
      if (told || (!done && res.depth < 12)) return;
      told = true;
      if (!done) pageEngine().cancel();
      const rows = res.moves,
        best = rows[0],
        mine = rows.find(x => sameMove(x, move)),
        les = rows.find(x => sameMove(x, lesson)) || best;
      if (!best || !mine) return resolve(null);
      const after = C.apply(pos, move),
        rep = mine.reply && C.legal(after).find(l => sameMove(l, mine.reply!));
      const vsLesson = les.score - mine.score,
        vsBest = best.score - mine.score;
      resolve({
        verdict: vsLesson <= 30 || vsBest <= 35 ? 'good' : vsBest < 120 ? 'inaccurate' : 'mistake',
        loss: Math.max(0, vsLesson),
        reply: rep ? C.san(after, rep) : null,
        mine: mine.score,
        lesson: les.score,
        engine: res.engine || sf.name || 'The engine',
      });
    });
  });
  react(r ? (r.verdict === 'good' ? 'also' : r.verdict) : 'mistake');
  return r;
}
export const engineLabel = () => (sf.name === 'built-in' ? 'the engine' : 'Stockfish');
export const pawnText = (cp: number) =>
  Math.abs(cp) > 90000 ? (cp > 0 ? 'mate' : 'getting mated') : `${cp >= 0 ? '+' : '−'}${(Math.abs(cp) / 100).toFixed(1)}`;
export const verdictTitle = (san: string, v: Verdict) =>
  v.verdict === 'good'
    ? `${san} is also a good move`
    : v.verdict === 'inaccurate'
      ? `${san} is playable, but not the best`
      : `${san} is a mistake`;
export function verdictText(san: string, lessonSan: string, v: Verdict) {
  const name = /Stockfish/.test(v.engine) ? v.engine : 'The engine',
    loss = (v.loss / 100).toFixed(1);
  if (v.verdict === 'good')
    return `${name} rates ${san} about the same as ${lessonSan} (${pawnText(v.mine)} against ${pawnText(v.lesson)} for you). It is a fine move; this lesson just teaches a different one.`;
  if (v.verdict === 'inaccurate')
    return `${name} prefers ${lessonSan}. After ${san}${v.reply ? ` and ${v.reply}` : ''} you give away about ${loss} of a pawn (${pawnText(v.mine)} instead of ${pawnText(v.lesson)}).`;
  return `${name} answers ${san} with ${v.reply ? `**${v.reply}**` : 'a strong reply'}, and you are worse off by about ${loss} pawns (${pawnText(v.mine)} instead of ${pawnText(v.lesson)}).`;
}
