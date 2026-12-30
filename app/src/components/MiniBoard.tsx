import type { Move, Position } from '../core/types';
import { Piece } from './Piece';

/** A small picture of a position. `marks` puts a class on squares, `arrows` draws moves on it. */
export function MiniBoard({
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
  arrows?: Move[];
}) {
  return (
    <div className="mini-board" role="img" aria-label={label}>
      {Array.from({ length: 64 }, (_, d) => {
        const i = flipped ? 63 - d : d;
        return (
          <span key={d} className={`${((i >> 3) + (i & 7)) % 2 ? 'd' : 'l'}${marks?.[i] ? ` ${marks[i]}` : ''}`}>
            {pos.b[i] !== '.' && <Piece piece={pos.b[i]} />}
          </span>
        );
      })}
      {children}
    </div>
  );
}
