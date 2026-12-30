/* Punish the mistake: the opponent plays a real mistake from your opening, and you find the move that punishes it. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { OpeningSelect } from '../components/Openings';
import { PlayScreen } from '../components/PlayScreen';
import * as C from '../core/chess';
import { aboutMove, grade, whyMove } from '../core/explain';
import { levels, opening } from '../core/levels';
import type { EngineRow, Move, Position } from '../core/types';
import { useLatest } from '../hooks/useTimers';
import { findSan, keyOf, label, PIECE_NAME, rememberOpening, sameMove } from '../lib/chessText';
import type { Card } from '../lib/speech';
import { pageEngine } from '../lib/useAnalysis';
import { moveCode } from './Explore';

interface Start {
  pos: Position;
  sans: string[];
}
interface Mistake {
  start: Start;
  move: EngineRow;
  loss: number;
  better: Move;
  after: Position;
}
type State = 'finding' | 'yours' | 'solved' | 'shown';
const side = (c: string) => (c === 'w' ? 'White' : 'Black');

export function Punish({ op: opId }: { op: string }) {
  const op = opening(opId),
    user = op.userSide === 'white' ? 'w' : 'b',
    them = side(user === 'w' ? 'b' : 'w');
  /** Every book position where the opponent is to move. */
  const pool = useMemo(() => {
    const seen = new Map<string, Start>();
    levels(op.id).forEach(l =>
      l.steps.forEach((s, j) => {
        if (s.before.turn !== user && j && !seen.has(keyOf(s.before)))
          seen.set(keyOf(s.before), { pos: s.before, sans: l.steps.slice(0, j).map(x => x.node.san) });
      }),
    );
    return [...seen.values()];
  }, [op.id, user]);
  const used = useRef(new Set<Start>());
  const [state, setState] = useState<State>('finding'),
    [start, setStart] = useState<Start | null>(null),
    [mistake, setMistake] = useState<Mistake | null>(null),
    [rows, setRows] = useState<EngineRow[] | null>(null);
  const [wrong, setWrong] = useState<{ m: Move; loss: number }[]>([]),
    [pending, setPending] = useState<Move | null>(null),
    [played, setPlayed] = useState<Move | null>(null),
    [hint, setHint] = useState(false);
  const [score, setScore] = useState({ streak: 0, solved: 0, tried: 0 });
  useEffect(() => rememberOpening(op.id), [op.id]);

  const next = useLatest(() => {
    let fresh = pool.filter(x => !used.current.has(x));
    if (!fresh.length) {
      used.current.clear();
      fresh = pool;
    }
    if (!fresh.length) return;
    const s = fresh[Math.floor(Math.random() * fresh.length)];
    used.current.add(s);
    setState('finding');
    setStart(s);
    setMistake(null);
    setRows(null);
    setWrong([]);
    setPending(null);
    setPlayed(null);
    setHint(false);
    pageEngine().analyse(s.pos, 2200, (r, done) => {
      if (!done) return;
      const best = r.moves[0];
      // a real mistake: loses 1.5 pawns or more and leaves you clearly better; the subtler ones first
      const bad = r.moves
        .filter(x => {
          const loss = best.score - x.score;
          return loss >= 150 && loss < 2000 && x.score <= -80 && x.reply;
        })
        .sort((a, b) => b.score - a.score);
      if (!bad.length) return next();
      const move = bad[Math.floor(Math.random() * Math.min(bad.length, 6))],
        after = C.apply(s.pos, move);
      setMistake({ start: s, move, loss: best.score - move.score, better: best, after });
      setState('yours');
      pageEngine().analyse(after, 2000, (r2, done2) => {
        if (done2) setRows(r2.moves);
      });
    });
  });
  useEffect(() => {
    next();
    return () => pageEngine().cancel();
  }, [next]);

  function check(m: Move, list: EngineRow[]) {
    const me = list.find(x => sameMove(x, m));
    if (!me) return;
    const loss = list[0].score - me.score;
    if (loss <= 40) {
      setPlayed(m);
      setState('solved');
      return setScore(s => ({ streak: s.streak + 1, solved: s.solved + 1, tried: s.tried + 1 }));
    }
    setWrong([...wrong, { m, loss }]);
    if (wrong.length >= 2) giveUp();
  }
  const giveUp = () => {
    setState('shown');
    setScore(s => ({ ...s, streak: 0, tried: s.tried + 1 }));
  };
  // you moved before the engine was ready: check it as soon as it is
  const waiting = useLatest(() => {
    if (pending && rows) {
      setPending(null);
      check(pending, rows);
    }
  });
  useEffect(() => {
    waiting();
  }, [rows, waiting]);

  if (!pool.length)
    return (
      <div className="wrap">
        <div className="page-head">
          <OpeningSelect view="punish" op={op.id} />
        </div>
        <p className="empty">This opening has no book positions to practise yet.</p>
      </div>
    );
  const cards: Card[] = [],
    common = {
      mode: 'punish',
      back: { href: '#home', label: 'My openings' },
      title: 'Punish the mistake',
      picker: <OpeningSelect view="punish" op={op.id} />,
      startFlipped: user === 'b',
      note: score.streak > 1 ? `${score.streak} in a row` : '',
      intro:
        'The computer plays a real mistake from your opening. Find the move that punishes it. You get three tries, then the answer and why it works.',
      score: {
        num: score.solved,
        sub: score.tried ? `of ${score.tried} punished` : 'punished so far',
        percent: score.tried ? (100 * score.solved) / score.tried : 0,
      },
    } as const;
  if (!mistake) {
    cards.push({ top: `${them} is thinking about a mistake`, wait: 'Picking a tempting wrong move…' });
    return (
      <PlayScreen
        {...common}
        cards={cards}
        sans={start?.sans}
        board={{ pos: start?.pos || C.start() }}
        context={{ mode: 'punish', op: op.id, sans: start?.sans || [] }}
      />
    );
  }

  const { start: from, after, move } = mistake,
    ply = from.sans.length,
    san = C.san(from.pos, move),
    g = grade(mistake.loss),
    about = aboutMove(from.pos, move),
    best = rows?.[0],
    over = state === 'solved' || state === 'shown';
  cards.push({
    top: `${them} played`,
    chip: g.label,
    move: label(ply, san),
    why: [
      ...(about.length ? about : ['It looks natural, but it gives you a chance.']),
      `The right move was ${label(ply, C.san(from.pos, mistake.better))}.`,
    ],
  });
  if (state === 'yours') {
    const left = 3 - wrong.length;
    cards.push({
      turn: true,
      top: 'Your move',
      move: 'How do you punish it?',
      why: wrong.map(
        w =>
          `${C.san(after, w.m)} is not it${w.loss > 150 ? `: it lets ${them} off the hook.` : ': close, but there is something stronger.'}`,
      ),
      hint: [
        ...((wrong.length === 2 || hint) && best ? [`Hint: look at your ${PIECE_NAME[after.b[best.from].toLowerCase()]}.`] : []),
        ...(pending ? [] : [`${left} ${left === 1 ? 'try' : 'tries'} left.`]),
      ],
      wait: pending ? `Checking ${C.san(after, pending)}…` : undefined,
    });
  } else if (best) {
    const solved = state === 'solved' && played,
      bestSan = C.san(after, best);
    cards.push({
      turn: !solved,
      tone: solved ? 'done' : undefined,
      top: solved ? 'Punished!' : 'The punishment',
      move: label(ply + 1, solved ? C.san(after, solved) : bestSan),
      why: [
        ...(solved && !sameMove(solved, best) ? [`Also strong: ${bestSan}.`] : []),
        ...whyMove(after, best, rows),
        ...(best.reply ? [`If ${them} answers ${C.san(C.apply(after, best), best.reply)}, you keep the advantage.`] : []),
      ],
    });
  }
  const lastWrong = wrong[wrong.length - 1];
  return (
    <PlayScreen
      {...common}
      cards={cards}
      sans={[...from.sans, san]}
      shake={wrong.length}
      board={{
        pos: played ? C.apply(after, played) : pending ? C.apply(after, pending) : after,
        last: played || pending || move,
        interactive: state === 'yours' && !pending,
        arrows: state === 'shown' && best ? [{ from: best.from, to: best.to }] : [],
        onMove: (a, b) => (rows ? check({ from: a, to: b }, rows) : setPending({ from: a, to: b })),
      }}
      mark={played ? { sq: played.to, ok: true } : state === 'yours' && lastWrong && !pending ? { sq: lastWrong.m.to, ok: false } : null}
      context={{
        mode: 'punish',
        op: op.id,
        sans: [...from.sans, san, ...(played ? [C.san(after, played)] : [])],
        note: `The opponent just played the mistake ${san}. ${about.join(' ')}${state === 'shown' && best ? ` The best punishment is ${C.san(after, best)}.` : played ? '' : ' The student must find how to punish it; hint, do not tell, unless asked.'}`,
      }}
      actions={
        over ? (
          <>
            <a className="btn" href={`#explore-${op.id}-m-${path(from.sans, move)}`}>
              Explore it
            </a>
            <button className="btn btn-go grow" type="button" onClick={next}>
              Next mistake
            </button>
          </>
        ) : (
          <>
            <button className="btn" type="button" disabled={!rows} onClick={giveUp}>
              Show the answer
            </button>
            <button className="btn btn-go grow" type="button" disabled={!rows || hint} onClick={() => setHint(true)}>
              Give me a hint
            </button>
          </>
        )
      }
    />
  );
}
/** The moves from the start, written for the Explore address. */
function path(sans: string[], last: Move) {
  let pos = C.start();
  const out: string[] = [];
  for (const s of sans) {
    const m = findSan(pos, s)!;
    out.push(moveCode(m));
    pos = C.apply(pos, m);
  }
  return [...out, moveCode(last)].join('-');
}
