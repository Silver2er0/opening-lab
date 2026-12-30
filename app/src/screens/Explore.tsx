/* Any position, every move. Book moves come with a human explanation; for the rest the engine finds the best answer
   and core/explain says why. On the opponent's turn every legal move is listed, with your reply. */
import { useEffect, useMemo, useState } from 'react';
import { OpeningSelect } from '../components/Openings';
import { Chip, PlayScreen } from '../components/PlayScreen';
import { Dots, Icon } from '../components/Icon';
import * as C from '../core/chess';
import { aboutMove, grade, whyMove } from '../core/explain';
import { opening } from '../core/levels';
import type { Move, Position, TreeNode } from '../core/types';
import { label, rememberOpening, sameMove } from '../lib/chessText';
import type { Card } from '../lib/speech';
import { knownAnalysis, useAnalysis, type Analysis } from '../lib/useAnalysis';

const parse = (text = ''): Move[] =>
  text
    .split('-')
    .filter(x => /^[a-h][1-8][a-h][1-8]$/.test(x))
    .map(x => ({ from: C.sq(x.slice(0, 2)), to: C.sq(x.slice(2, 4)) }));
export const moveCode = (m: Move) => C.name(m.from) + C.name(m.to);
const side = (c: string) => (c === 'w' ? 'White' : 'Black');
interface Played {
  m: Move;
  san: string;
  node: TreeNode | null;
  before: Position;
}

export function Explore({ op: opId, moves: start }: { op: string; moves?: string }) {
  const op = opening(opId),
    user = op.userSide === 'white' ? 'w' : 'b';
  const [moves, setMoves] = useState(() => parse(start));
  useEffect(() => rememberOpening(op.id), [op.id]);
  // the address always shows this position, so it can be shared
  useEffect(() => {
    history.replaceState(null, '', `#explore-${op.id}${moves.length ? `-m-${moves.map(moveCode).join('-')}` : ''}`);
  }, [op.id, moves]);

  // position, moves and book node for each step (null once we leave the book)
  const { pos, line, kids } = useMemo(() => {
    let p = C.start(),
      k: TreeNode[] | null = op.tree;
    const out: Played[] = [];
    for (const m of moves) {
      const san = C.san(p, m),
        node: TreeNode | null = k?.find(n => n.san === san) || null;
      out.push({ m, san, node, before: p });
      p = C.apply(p, m);
      k = node ? node.replies : null;
    }
    return { pos: p, line: out, kids: k };
  }, [moves, op]);
  const k = line.length,
    last = line[k - 1],
    mine = pos.turn === user,
    legal = useMemo(() => C.legal(pos), [pos]),
    over = !legal.length;
  const an = useAnalysis(over ? null : pos, mine ? 1800 : 2600),
    rows = an?.rows,
    book = kids?.[0];
  const best: Move | null = !mine ? null : book ? { from: C.sq(book.from), to: C.sq(book.to) } : rows?.[0] || null;
  const play = (m: Move) => setMoves([...moves, { from: m.from, to: m.to }]);

  const cards: Card[] = [];
  cards.push(last ? playedCard(last, k - 1, user) : { top: `You play ${side(user)}, ${op.moves}`, why: [op.intro] });
  if (over) cards.push({ tone: 'done', icon: 'check', label: C.inCheck(pos) ? 'Checkmate' : 'Stalemate' });
  else if (mine) {
    const card: Card = { turn: true, top: 'Your best move', chip: book ? book.rating : rows ? `Engine, depth ${an!.depth}` : undefined };
    if (!best) card.wait = 'Thinking…';
    else {
      const why = book ? [book.why] : [],
        ofBook = rows?.find(x => sameMove(x, best)) || rows?.[0];
      whyMove(pos, best, rows).forEach(x => {
        if (!why.includes(x)) why.push(x);
      });
      if (book && rows?.[0] && !sameMove(rows[0], best) && rows[0].score - ofBook!.score > 60)
        why.push(`The engine slightly prefers ${C.san(pos, rows[0])} here, but the book move is the proven choice.`);
      Object.assign(card, {
        move: label(k, C.san(pos, best)),
        why,
        hint: ['Play it on the board, or try any other move to see how it compares.'],
      });
    }
    cards.push(card);
  }
  const sans = line.map(x => x.san);
  return (
    <PlayScreen
      mode="explore"
      back={{ href: '#home', label: 'My openings' }}
      title={op.name}
      picker={<OpeningSelect view="explore" op={op.id} />}
      startFlipped={user === 'b'}
      cards={cards}
      sans={sans}
      sheet
      onJump={n => setMoves(moves.slice(0, n))}
      intro="Play any move for either side. Book moves come with a human explanation; for every other move the built-in engine finds your best answer and explains it."
      board={{
        pos,
        last: last?.m,
        arrows: best ? [{ from: best.from, to: best.to }] : [],
        interactive: !over,
        onMove: (from, to) => play({ from, to }),
      }}
      context={{
        mode: 'explore',
        op: op.id,
        sans,
        next: book ? { san: book.san, why: book.why, mine } : null,
        prev: last?.node ? { san: last.san, why: last.node.why } : null,
      }}
      actions={
        <>
          <button className="btn" type="button" disabled={!k} onClick={() => setMoves(moves.slice(0, -1))}>
            <Icon name="back" />
            Take back
          </button>
          {best && (
            <button className="btn btn-go grow" type="button" onClick={() => play(best)}>
              Play the best move
            </button>
          )}
          {!mine && !over && (
            <button
              className="btn btn-go grow"
              type="button"
              onClick={() => {
                if (book) play({ from: C.sq(book.from), to: C.sq(book.to) });
                else if (rows?.[0]) play(rows[0]);
              }}
            >{`Play ${book ? 'the main line' : 'their best move'}`}</button>
          )}
          <button className="btn" type="button" disabled={!k} onClick={() => setMoves([])}>
            Restart
          </button>
        </>
      }
    >
      {mine && rows && rows.length > 1 && (
        <div className="whatif">
          <h2>Other moves you could play</h2>
          <ul>
            {rows
              .slice(0, 6)
              .filter(x => !best || !sameMove(x, best))
              .slice(0, 4)
              .map(x => {
                const g = grade(rows[0].score - x.score);
                return (
                  <li key={moveCode(x)}>
                    <b>{C.san(pos, x)}</b> <span className={`chip r-${g.rating}`}>{g.label}</span>
                  </li>
                );
              })}
          </ul>
        </div>
      )}
      {!mine && !over && <EveryMove pos={pos} legal={legal} kids={kids} analysis={an} ply={k} onPlay={play} />}
    </PlayScreen>
  );
}

/** The move just played: what it does, and how good it was. */
function playedCard({ m, san, node, before }: Played, ply: number, user: string): Card {
  const yours = before.turn === user,
    rows = knownAnalysis(before)?.rows,
    card: Card = { top: yours ? 'You played' : `${side(before.turn)} played`, move: label(ply, san), why: [] };
  if (node) return { ...card, chip: node.rating, why: [node.why] };
  const mine = rows?.find(x => sameMove(x, m)),
    loss = mine ? rows![0].score - mine.score : 0;
  if (mine) card.chip = grade(loss).label;
  if (yours) {
    card.why = rows ? whyMove(before, m) : [];
    if (mine && loss > 30) card.why!.push(`Better was ${C.san(before, rows![0])}.`);
  } else {
    card.why = aboutMove(before, m);
    if (!card.why.length) card.why = ['A move outside the opening book.'];
  }
  return card;
}

/** Every move the opponent has, best known first, each with your answer. */
function EveryMove({
  pos,
  legal,
  kids,
  analysis,
  ply,
  onPlay,
}: {
  pos: Position;
  legal: Move[];
  kids: TreeNode[] | null;
  analysis: Analysis | null;
  ply: number;
  onPlay: (m: Move) => void;
}) {
  const rows = analysis?.rows,
    who = side(pos.turn);
  const list = legal
    .map(m => {
      const san = C.san(pos, m);
      return { m, san, node: kids?.find(n => n.san === san), row: rows?.find(x => sameMove(x, m)) };
    })
    .sort((a, b) =>
      !!a.node !== !!b.node
        ? a.node
          ? -1
          : 1
        : a.node && b.node
          ? kids!.indexOf(a.node) - kids!.indexOf(b.node)
          : (b.row?.score ?? -1e9) - (a.row?.score ?? -1e9),
    );
  function answer(x: (typeof list)[number]): React.ReactNode {
    const reply = x.node?.replies[0];
    if (reply)
      return (
        <>
          {'Your answer: '}
          <b>{label(ply + 1, reply.san)}</b>
          {`. ${reply.why}`}
        </>
      );
    if (x.row?.reply) {
      const after = C.apply(pos, x.m);
      return (
        <>
          {'Your answer: '}
          <b>{label(ply + 1, C.san(after, x.row.reply))}</b>
          {`. ${whyMove(after, x.row.reply)[0]}`}
        </>
      );
    }
    return rows ? 'Ends the game or leaves no reply.' : 'Working out your best answer…';
  }
  return (
    <div className="every">
      <div className="every-head">
        <h2>{`Every possible ${who} move (${list.length})`}</h2>
        <span className="kbd">
          {rows ? (
            `Engine depth ${analysis!.depth}${analysis!.done ? '' : ', still thinking…'}`
          ) : (
            <>
              <Dots />
              <span> Analysing…</span>
            </>
          )}
        </span>
      </div>
      <p className="sub">{`Book moves first, then the rest from strongest to weakest. Click one to play it, or move a ${who.toLowerCase()} piece on the board.`}</p>
      <div className="options">
        {list.map(x => {
          const g = x.row && rows ? grade(rows[0].score - x.row.score) : null;
          return (
            <button key={x.san} type="button" className="opt" onClick={() => onPlay(x.m)}>
              <span className="opt-move">{label(ply, x.san)}</span>
              <span className="opt-top">
                {x.node ? (
                  <>
                    <Chip rating={x.node.rating} />
                    <span className="chip r-good">Book</span>
                  </>
                ) : (
                  g && <span className={`chip r-${g.rating}`}>{g.label}</span>
                )}
              </span>
              <span className="opt-why">{answer(x)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
