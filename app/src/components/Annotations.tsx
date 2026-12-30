/* Your own arrows and highlights, like chess.com: right-click and drag for an arrow, right-click a square to highlight it.
   Shift = green, Option/Alt = blue, Shift+Option = red. A left click or the next move clears them. */
import { useState, type PointerEvent } from 'react';
import { centre } from './Board';

export const ANNOTATION_COLORS = { orange: '#FFA800', green: '#2E9A3E', blue: '#2F7FE0', red: '#E2483A' };
type Color = keyof typeof ANNOTATION_COLORS;
interface Note {
  from: number;
  to: number;
  color: Color;
}
interface Draft extends Note {
  id: number;
}

export function useAnnotations() {
  const [arrows, setArrows] = useState<Note[]>([]);
  const [squares, setSquares] = useState<Record<number, Color>>({});
  const [draft, setDraft] = useState<Draft | null>(null);
  const squareColor = (c: Color): Color => (c === 'orange' ? 'red' : c); // a plain right-click marks the square red
  return {
    arrows,
    squares,
    draft,
    squareColor,
    clear() {
      if (arrows.length) setArrows([]);
      if (Object.keys(squares).length) setSquares({});
    },
    /** Each handler returns true when it used the pointer, so the board leaves it alone. */
    start(e: PointerEvent, sq: number) {
      if (!(e.button === 2 || (e.button === 0 && e.ctrlKey && e.pointerType === 'mouse')) || sq < 0) return false;
      e.preventDefault();
      setDraft({
        from: sq,
        to: sq,
        id: e.pointerId,
        color: e.shiftKey && e.altKey ? 'red' : e.shiftKey ? 'green' : e.altKey ? 'blue' : 'orange',
      });
      return true;
    },
    move(e: PointerEvent, sq: number) {
      if (!draft || e.pointerId !== draft.id) return false;
      if (sq >= 0 && sq !== draft.to) setDraft({ ...draft, to: sq });
      return true;
    },
    end(e: PointerEvent, sq: number) {
      if (!draft || e.pointerId !== draft.id) return false;
      setDraft(null);
      const { from, color } = draft,
        to = sq < 0 ? draft.to : sq;
      if (from === to) {
        const c = squareColor(color),
          { [from]: old, ...rest } = squares;
        setSquares(old === c ? rest : { ...rest, [from]: c });
      } else {
        const old = arrows.find(a => a.from === from && a.to === to),
          rest = arrows.filter(a => a !== old);
        setArrows(old?.color === color ? rest : [...rest, { from, to, color }]);
      }
      return true;
    },
    cancel() {
      setDraft(null);
    },
  };
}
type Notes = ReturnType<typeof useAnnotations>;

type Point = [number, number];
/** An arrow in an 800 × 800 box (a square is 100): straight, or an L for a knight's jump (long side first). */
function arrowShapes(from: Point, to: Point): Point[][] {
  const W = 10.5,
    HW = 26,
    HL = 38,
    START = 34,
    dx = Math.abs(to[0] - from[0]),
    dy = Math.abs(to[1] - from[1]);
  const part = (a: Point, b: Point, gap: number, head: boolean): Point[] => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]),
      ux = (b[0] - a[0]) / len,
      uy = (b[1] - a[1]) / len,
      nx = -uy,
      ny = ux;
    const at = (p: Point, side: number): Point => [p[0] + nx * side, p[1] + ny * side];
    const s: Point = [a[0] + ux * gap, a[1] + uy * gap],
      e: Point = head ? [b[0] - ux * HL, b[1] - uy * HL] : [b[0] + ux * W, b[1] + uy * W];
    return [at(s, W), at(e, W), ...(head ? [at(e, HW), b, at(e, -HW)] : []), at(e, -W), at(s, -W)];
  };
  const knight = (dx === 100 && dy === 200) || (dx === 200 && dy === 100);
  if (!knight) return [part(from, to, START, true)];
  const corner: Point = dx > dy ? [to[0], from[1]] : [from[0], to[1]];
  return [part(from, corner, START, false), part(corner, to, 0, true)];
}

export function Annotations({ part, notes, real }: { part: 'squares' | 'arrows'; notes: Notes; real: (i: number) => number }) {
  const { draft, squares, arrows, squareColor } = notes;
  if (part === 'squares') {
    const box = (i: number, color: Color, opacity: number) => {
      const [x, y] = centre(real(i));
      return (
        <rect key={`${i}-${opacity}`} x={x - 50} y={y - 50} width="100" height="100" fill={ANNOTATION_COLORS[color]} opacity={opacity} />
      );
    };
    return (
      <svg className="ann-sq" viewBox="0 0 800 800" aria-hidden="true">
        {Object.entries(squares).map(([i, c]) => box(+i, c, 0.72))}
        {draft && draft.from === draft.to && box(draft.from, squareColor(draft.color), 0.45)}
      </svg>
    );
  }
  const all = draft && draft.from !== draft.to ? [...arrows, draft] : arrows;
  return (
    <svg className="ann-ar" viewBox="0 0 800 800" aria-hidden="true">
      {all.map(a => (
        <g key={`${a.from}-${a.to}${a === draft ? 'd' : ''}`} fill={ANNOTATION_COLORS[a.color]} opacity={a === draft ? 0.6 : 0.82}>
          {arrowShapes(centre(real(a.from)), centre(real(a.to))).map((p, i) => (
            <polygon key={i} points={p.map(q => q.map(n => n.toFixed(1)).join(',')).join(' ')} />
          ))}
        </g>
      ))}
    </svg>
  );
}
