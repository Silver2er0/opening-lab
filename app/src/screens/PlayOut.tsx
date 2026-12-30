/* Play it out: the lesson is over, the game is not. Keep playing its last position against the computer. */
import { useEffect, useMemo, useState } from 'react';
import { Icon } from '../components/Icon';
import { PlayScreen } from '../components/PlayScreen';
import * as C from '../core/chess';
import { whyMove } from '../core/explain';
import { levels, opening } from '../core/levels';
import type { EngineRow, Move } from '../core/types';
import { practised, setSetting } from '../core/user';
import { useDelay } from '../hooks/useTimers';
import { useSettings } from '../hooks/useUser';
import { label, pace, rememberOpening, sameMove, sideName, userIndex } from '../lib/chessText';
import type { Card } from '../lib/speech';
import { pageEngine } from '../lib/useAnalysis';
import { moveCode } from './Explore';

/** How long the computer thinks, and how much worse than the best its move may be. */
const STRENGTH: Record<string, { ms: number; slack: number; label: string }> = {
  easy: { ms: 250, slack: 140, label: 'Easy' },
  club: { ms: 900, slack: 25, label: 'Club' },
  strong: { ms: 2500, slack: 0, label: 'Strong' },
};

export function PlayOut({ op: opId, index }: { op: string; index: number }) {
  const op = opening(opId),
    lvl = levels(op.id)[index],
    me = op.userSide === 'white' ? 'w' : 'b',
    { warn, strength: chosen } = useSettings(),
    strength = STRENGTH[chosen] ? chosen : 'club';
  const [moves, setMoves] = useState<Move[]>([]),
    [risky, setRisky] = useState<{ m: Move; loss: number; better: Move } | null>(null),
    [rows, setRows] = useState<EngineRow[] | null>(null),
    [hint, setHint] = useState(false);
  useEffect(() => rememberOpening(op.id), [op.id]);
  const book = lvl.steps.map(s => s.node.san),
    bookMoves = lvl.steps.map(({ from, to }) => ({ from, to }));
  const plan = useMemo(
    () => [...lvl.steps].reverse().find((_, j) => (lvl.steps.length - 1 - j) % 2 === userIndex(op))?.node.why || op.intro,
    [lvl, op],
  );
  const { pos, sans } = useMemo(() => {
    let p = lvl.finalPos;
    const out: string[] = [];
    for (const m of moves) {
      out.push(C.san(p, m));
      p = C.apply(p, m);
    }
    return { pos: p, sans: out };
  }, [moves, lvl]);
  const stuck = !C.legal(pos).length,
    over = !stuck
      ? null
      : C.inCheck(pos)
        ? pos.turn === me
          ? 'Checkmate. The computer wins this one.'
          : 'Checkmate. You win!'
        : 'Stalemate: a draw.',
    mine = pos.turn === me,
    thinking = !over && !mine;
  const change = (list: Move[]) => {
    setRisky(null);
    setRows(null);
    setHint(false);
    setMoves(list);
  };

  // your turn: look at the position in the background, for the warning and the hint
  useEffect(() => {
    if (over || !mine) return;
    pageEngine().analyse(pos, 900, (r, done) => {
      if (done) setRows(r.moves);
    });
    return () => pageEngine().cancel();
  }, [pos, over, mine]);
  useDelay(
    () => {
      const { ms, slack } = STRENGTH[strength];
      pageEngine().analyse(pos, ms, (r, done) => {
        if (!done) return;
        const best = r.moves[0].score,
          fine = r.moves.filter(x => best - x.score <= slack),
          pick = fine[Math.floor(Math.random() * fine.length)];
        change([...moves, { from: pick.from, to: pick.to }]);
      });
    },
    thinking ? pace(moves.length ? 250 : 600) : null,
    [pos],
  );
  useEffect(() => () => pageEngine().cancel(), []);

  const commit = (m: Move) => {
    practised();
    change([...moves, m]);
  };
  function onMove(from: number, to: number) {
    const m = { from, to },
      row = warn && rows?.find(x => sameMove(x, m)),
      loss = row ? rows![0].score - row.score : 0;
    if (loss >= 150) setRisky({ m, loss, better: { from: rows![0].from, to: rows![0].to } });
    else commit(m);
  }
  function takeBack() {
    const list = [...moves];
    do list.pop();
    while (list.length && (list.length % 2 === 0) !== (lvl.finalPos.turn === me));
    change(list);
  }

  const cards: Card[] = [],
    last = moves[moves.length - 1] || bookMoves[bookMoves.length - 1];
  if (risky)
    cards.push({
      tone: 'wrong',
      icon: 'info',
      label: `Careful: ${C.san(pos, risky.m)} loses about ${(risky.loss / 100).toFixed(1)} pawns`,
      why: [`Better is **${C.san(pos, risky.better)}** (green arrow). ${whyMove(pos, risky.better)[0]}`],
    });
  else if (over) cards.push({ tone: 'done', icon: 'check', label: over });
  else if (mine) cards.push({ turn: true, top: 'Your move', why: ['Make your move on the board.'] });
  const all = [...book, ...sans],
    best = hint && rows?.[0];
  return (
    <PlayScreen
      mode="play"
      back={{ href: `#levels-${op.id}`, label: op.name }}
      title="Play it out"
      level={index + 1}
      startFlipped={me === 'b'}
      cards={cards}
      waiting={thinking ? 'The computer is thinking…' : ''}
      sans={all}
      sheet
      board={{
        pos,
        last,
        interactive: !over && mine && !risky,
        onMove,
        arrows: risky
          ? [
              { ...risky.m, kind: 'bad' },
              { ...risky.better, kind: 'good' },
            ]
          : best
            ? [{ from: best.from, to: best.to, kind: 'good' }]
            : [],
      }}
      players={{
        above: (
          <>
            <span>{`Computer, ${STRENGTH[strength].label.toLowerCase()} strength`}</span>
            <span>{over ? 'Game over' : `${pos.turn === 'w' ? 'White' : 'Black'} to move`}</span>
          </>
        ),
        below: <span className="kbd">{`You, ${sideName(op)}. Book ended after ${label(book.length - 1, book[book.length - 1])}`}</span>,
      }}
      context={{ mode: 'play', op: op.id, sans: all, note: `The lesson plan for this position: ${plan}` }}
      top={
        <>
          <p className="sub">The lesson is over, the game isn’t. Keep playing against the computer and practise the plans you learned.</p>
          <div className="seg" role="group" aria-label="Computer strength">
            {Object.entries(STRENGTH).map(([k, s]) => (
              <button key={k} type="button" aria-pressed={k === strength} onClick={() => setSetting('strength', k)}>
                {s.label}
              </button>
            ))}
          </div>
          <div className="coach plan">
            <div className="coach-top">Your plan in this position</div>
            <p className="coach-why">{plan}</p>
            <label className="check">
              <input type="checkbox" checked={warn} onChange={e => setSetting('warn', e.target.checked)} />
              <span>Warn me before I play a mistake</span>
            </label>
          </div>
        </>
      }
      actions={
        risky ? (
          <>
            <button className="btn" type="button" onClick={() => commit(risky.m)}>{`Play ${C.san(pos, risky.m)} anyway`}</button>
            <button className="btn btn-go grow" type="button" onClick={() => setRisky(null)}>
              Choose another move
            </button>
          </>
        ) : (
          <>
            <button className="btn" type="button" disabled={!moves.length || thinking} onClick={takeBack}>
              <Icon name="back" />
              Take back
            </button>
            <a className="btn" href={`#explore-${op.id}-m-${[...bookMoves, ...moves].map(moveCode).join('-')}`}>
              Review
            </a>
            <button
              className="btn"
              type="button"
              onClick={() => {
                pageEngine().cancel();
                change([]);
              }}
            >
              Restart
            </button>
            {!over && (
              <button className="btn btn-go grow" type="button" disabled={!mine || !rows} onClick={() => setHint(true)}>
                <Icon name="bulb" />
                Hint
              </button>
            )}
          </>
        )
      }
    />
  );
}
