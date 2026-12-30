/* The chess board: squares are buttons (keyboard and screen readers), with an animated piece layer and arrows on top.
   Click a piece and then a square, or drag it. onMove is only called for legal moves. */
import { memo, useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import * as C from '../core/chess';
import { playSound } from '../core/sound';
import type { Move, Position } from '../core/types';
import { settings } from '../core/user';
import { PIECE_NAME } from '../lib/chessText';
import { Annotations, useAnnotations } from './Annotations';
import { Piece } from './Piece';

export interface Arrow extends Move {
  kind?: 'move' | 'good' | 'bad';
}
export interface BoardView {
  pos: Position;
  last?: Move | null;
  arrows?: Arrow[];
  marks?: Record<number, string>;
  interactive?: boolean;
}
interface Props extends BoardView {
  flipped?: boolean;
  onMove?: (from: number, to: number) => void;
  /** Goes up when the board should shake (a wrong move). */
  shake?: number;
}
interface Tracked {
  id: number;
  p: string;
  sq: number;
  leaving?: boolean;
  fresh?: boolean;
}

let nextId = 0;
const boardKey = (p: Position) => p.b.join('');
/** Pieces keep their identity from one position to the next, so they slide instead of jumping. */
function track(before: Tracked[], pos: Position): Tracked[] {
  const free = before.filter(p => !p.leaving),
    out: Tracked[] = [],
    added: number[] = [];
  const take = (p: Tracked) => {
    free.splice(free.indexOf(p), 1);
    return p;
  };
  pos.b.forEach((p, sq) => {
    if (p === '.') return;
    const same = free.find(x => x.sq === sq && x.p === p);
    if (same) out.push({ ...take(same), fresh: false });
    else added.push(sq);
  });
  for (const sq of added) {
    const p = pos.b[sq],
      away = (x: Tracked) => Math.abs((x.sq >> 3) - (sq >> 3)) + Math.abs((x.sq & 7) - (sq & 7));
    const near = free.filter(x => x.p === p).sort((a, b) => away(a) - away(b))[0];
    out.push(near ? { ...take(near), sq, fresh: false } : { id: ++nextId, p, sq, fresh: true });
  }
  return [...out, ...free.map(p => ({ ...p, leaving: true }))].sort((a, b) => a.id - b.id);
}

export function Board({ pos, last = null, arrows, marks, interactive = false, flipped = false, onMove, shake = 0 }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState(-1);
  const [focused, setFocused] = useState(flipped ? 4 : 60);
  const [drag, setDrag] = useState<{ from: number; id: number; sx: number; sy: number; x: number; y: number; moved: boolean } | null>(null);
  const [shown, setShown] = useState(() => ({
    pos,
    flipped,
    pieces: track([], pos).map((p): Tracked => ({ ...p, fresh: false })),
    still: true,
    landed: -1,
  }));
  const notes = useAnnotations();

  // a new position: work out which piece went where (state derived from props, see React docs "storing information from previous renders")
  if (shown.pos !== pos || shown.flipped !== flipped) {
    const moved = boardKey(shown.pos) !== boardKey(pos),
      pieces = track(shown.pieces, pos);
    setShown({
      pos,
      flipped,
      pieces,
      still: shown.flipped !== flipped,
      landed: moved && last ? (pieces.find(p => p.sq === last.to && !p.leaving)?.id ?? -1) : -1,
    });
    if (moved) {
      setDrag(null);
      notes.clear();
    }
  }
  const real = (d: number) => (flipped ? 63 - d : d);
  const legal = useMemo(() => (interactive ? C.legal(pos) : []), [interactive, pos]);
  const targets = (i: number) => legal.filter(m => m.from === i).map(m => m.to);
  const isMine = (i: number) => C.colorOf(pos.b[i]) === pos.turn && legal.some(m => m.from === i);
  const picked = selected >= 0 && isMine(selected) ? selected : -1,
    goals = picked >= 0 ? targets(picked) : [];
  const check = useMemo(() => (C.inCheck(pos) ? C.kingSq(pos, pos.turn) : -1), [pos]);

  // taken pieces fade out and then go
  useEffect(() => {
    if (!shown.pieces.some(p => p.leaving) && !shown.still) return;
    const t = setTimeout(() => setShown(s => ({ ...s, still: false, pieces: s.pieces.filter(p => !p.leaving) })), shown.still ? 30 : 220);
    return () => clearTimeout(t);
  }, [shown]);
  // the sound of the move
  const heard = useRef(pos);
  useEffect(() => {
    const prev = heard.current;
    heard.current = pos;
    if (!last || boardKey(prev) === boardKey(pos) || !settings().sound) return;
    const count = (p: Position) => p.b.filter(x => x !== '.').length;
    const took = count(pos) < count(prev),
      castled = /k/i.test(pos.b[last.to]) && Math.abs((last.to % 8) - (last.from % 8)) === 2;
    playSound(took ? (C.inCheck(pos) ? 'capture+check' : 'capture') : castled ? 'castle' : C.inCheck(pos) ? 'check' : 'move');
    // oxlint-disable-next-line react/exhaustive-deps
  }, [pos]);
  const [nudge, setNudge] = useState(0);
  useEffect(() => {
    const el = root.current;
    if (!el || shake + nudge === 0) return;
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
  }, [shake, nudge]);
  useEffect(() => {
    const stop = () => setDrag(null);
    window.addEventListener('blur', stop);
    return () => window.removeEventListener('blur', stop);
  }, []);

  const squareAt = (e: { clientX: number; clientY: number }) => {
    const r = root.current!.getBoundingClientRect();
    const c = Math.floor((e.clientX - r.left) / (r.width / 8)),
      row = Math.floor((e.clientY - r.top) / (r.height / 8));
    return c < 0 || c > 7 || row < 0 || row > 7 ? -1 : real(row * 8 + c);
  };
  const select = (i: number) => {
    setSelected(i);
    if (i >= 0) setFocused(i);
  };
  const move = (from: number, to: number) => {
    setSelected(-1);
    onMove?.(from, to);
  };

  function onPointerDown(e: PointerEvent) {
    if (notes.start(e, squareAt(e))) {
      root.current!.setPointerCapture(e.pointerId);
      return;
    }
    if (e.button === 0) notes.clear();
    setDrag(null);
    const i = squareAt(e);
    if (i < 0 || !interactive) return;
    e.preventDefault();
    if (picked >= 0 && goals.includes(i)) return move(picked, i);
    if (!isMine(i)) return select(-1);
    select(i);
    root.current!.setPointerCapture(e.pointerId);
    setDrag({ from: i, id: e.pointerId, sx: e.clientX, sy: e.clientY, x: 0, y: 0, moved: false });
  }
  function onPointerMove(e: PointerEvent) {
    if (notes.move(e, squareAt(e)) || !drag || e.pointerId !== drag.id) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 4) return;
    const r = root.current!.getBoundingClientRect(),
      s = r.width / 8;
    setDrag({ ...drag, moved: true, x: e.clientX - r.left - s / 2, y: e.clientY - r.top - s / 2 });
  }
  function onPointerUp(e: PointerEvent) {
    if (notes.end(e, squareAt(e)) || !drag || e.pointerId !== drag.id) return;
    setDrag(null);
    if (!drag.moved) return; // a plain click: keep the selection
    const to = squareAt(e);
    if (to >= 0 && targets(drag.from).includes(to)) move(drag.from, to);
    else if (to >= 0 && to !== drag.from) {
      setNudge(n => n + 1);
      if (settings().sound) playSound('illegal');
    }
  }
  function onKeyDown(e: KeyboardEvent) {
    const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key],
      d = real(focused);
    if (step) {
      e.preventDefault();
      const to = Math.max(0, Math.min(7, (d >> 3) + step[0])) * 8 + Math.max(0, Math.min(7, (d & 7) + step[1]));
      setFocused(real(to));
      root.current!.querySelectorAll<HTMLElement>('.sq')[to].focus();
    } else if (e.key === 'Escape') select(-1);
  }
  function onClick(e: MouseEvent) {
    // Enter or Space on a square arrives as a click with detail 0; mouse clicks are handled above
    const sq = (e.target as Element).closest<HTMLElement>('.sq');
    if (!sq || e.detail !== 0 || !interactive) return;
    const i = Number(sq.dataset.i);
    if (picked >= 0 && goals.includes(i)) move(picked, i);
    else select(isMine(i) ? i : -1);
  }

  const place = (p: Tracked) => {
    if (drag?.moved && drag.from === p.sq && !p.leaving) return `translate(${drag.x}px,${drag.y}px)`;
    const d = real(p.sq);
    return `translate(${(d & 7) * 100}%,${(d >> 3) * 100}%)`;
  };
  return (
    <div
      ref={root}
      className={`board${interactive ? ' is-interactive' : ''}${shown.still ? ' no-anim' : ''}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        notes.cancel();
        setDrag(null);
      }}
      onLostPointerCapture={() => setDrag(null)}
      onContextMenu={e => {
        e.preventDefault();
        setDrag(null);
      }}
      onKeyDown={onKeyDown}
      onClick={onClick}
    >
      <div className="sqs" role="grid" aria-label="Chess board">
        {Array.from({ length: 64 }, (_, d) => {
          const i = real(d),
            p = pos.b[i],
            goal = goals.includes(i);
          return (
            <Square
              key={d}
              d={d}
              i={i}
              piece={p}
              tab={i === focused}
              look={[
                last && (last.from === i || last.to === i) && 'last',
                i === picked && 'sel',
                goal && (p === '.' ? 'dot' : 'ring'),
                i === check && 'check',
                marks?.[i] && `mark-${marks[i]}`,
              ]
                .filter(Boolean)
                .join(' ')}
              note={i === picked ? ', selected' : goal ? ', can move here' : ''}
            />
          );
        })}
      </div>
      <Annotations part="squares" notes={notes} real={real} />
      <div className="pcs" aria-hidden="true">
        {shown.pieces.map(p => (
          <div
            key={p.id}
            style={{ transform: place(p) }}
            className={[
              'pc-wrap',
              p.fresh && 'appear',
              p.leaving && 'leave',
              drag?.moved && drag.from === p.sq && !p.leaving && 'dragging',
              p.sq === picked && !p.leaving && 'lifted',
              p.id === shown.landed && 'land',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <Piece piece={p.p} />
          </div>
        ))}
      </div>
      <Arrows arrows={arrows} real={real} />
      <Annotations part="arrows" notes={notes} real={real} />
    </div>
  );
}

const Square = memo(function Square({
  d,
  i,
  piece,
  look,
  tab,
  note,
}: {
  d: number;
  i: number;
  piece: string;
  look: string;
  tab: boolean;
  note: string;
}) {
  const row = i >> 3,
    col = i & 7;
  return (
    <button
      type="button"
      data-i={i}
      tabIndex={tab ? 0 : -1}
      className={`sq ${(row + col) % 2 ? 'd' : 'l'} ${look}`.trim()}
      aria-label={`${C.name(i)}${piece === '.' ? '' : `, ${piece === piece.toUpperCase() ? 'white' : 'black'} ${PIECE_NAME[piece.toLowerCase()]}`}${note}`}
    >
      {d >> 3 === 7 && <span className="cf">{'abcdefgh'[col]}</span>}
      {(d & 7) === 0 && <span className="cr">{8 - row}</span>}
    </button>
  );
});

function Arrows({ arrows, real }: { arrows?: Arrow[]; real: (i: number) => number }) {
  const id = useMemo(() => `ah${++nextId}`, []);
  return (
    <svg className="arrows" viewBox="0 0 800 800" aria-hidden="true">
      <defs>
        {['move', 'good', 'bad'].map(k => (
          <marker
            key={k}
            id={`${id}-${k}`}
            viewBox="0 0 10 10"
            refX="5"
            refY="5"
            markerWidth="3.2"
            markerHeight="3.2"
            orient="auto-start-reverse"
          >
            <path d="M0 0L10 5 0 10z" className={`ah-${k}`} />
          </marker>
        ))}
      </defs>
      <g className="arrow-g">
        {arrows?.map(({ from, to, kind = 'move' }) => {
          const [x1, y1] = centre(real(from)),
            [x2, y2] = centre(real(to)),
            len = Math.hypot(x2 - x1, y2 - y1);
          return (
            <line
              key={`${from}-${to}-${kind}`}
              x1={x1}
              y1={y1}
              x2={x2 - ((x2 - x1) / len) * 30}
              y2={y2 - ((y2 - y1) / len) * 30}
              className={`ar ar-${kind}`}
              markerEnd={`url(#${id}-${kind})`}
            />
          );
        })}
      </g>
    </svg>
  );
}
export const centre = (d: number): [number, number] => [(d & 7) * 100 + 50, (d >> 3) * 100 + 50];
