import { memo } from 'react';
import type { Position } from '../core/types';
import { Piece } from './Piece';

const at = (d: number) => ({ left: `${(d & 7) * 12.5}%`, top: `${(d >> 3) * 12.5}%` });
/** A small picture of a position. `marks` puts a class on squares. The squares themselves are one CSS background, so a
    page with forty boards stays light. */
export const MiniBoard = memo(function MiniBoard({
  pos,
  flipped = false,
  label,
  marks,
  children,
}: {
  pos: Position;
  flipped?: boolean;
  label: string;
  marks?: Record<number, string>;
  children?: React.ReactNode;
}) {
  return (
    <div className="mini-board" role="img" aria-label={label}>
      {pos.b.map((p, i) => {
        if (p === '.' && !marks?.[i]) return null;
        return (
          <span
            key={i}
            style={at(flipped ? 63 - i : i)}
            className={marks?.[i] ? `${((i >> 3) + (i & 7)) % 2 ? 'd' : 'l'} ${marks[i]}` : undefined}
          >
            {p !== '.' && <Piece piece={p} />}
          </span>
        );
      })}
      {children}
    </div>
  );
});
