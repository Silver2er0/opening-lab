import type { SVGProps } from 'react';
import { PIECE_SETS } from '../data/pieces';
import { useSettings } from '../hooks/useUser';
import { CLASSIC } from '../data/classicPieces';

const lines = (list: string[] | undefined, style: SVGProps<SVGPathElement>) => list?.map((d, i) => <path key={d + i} d={d} {...style} />);

/** One chess piece: "N" is a white knight, "n" a black one. */
export function Piece({ piece, set }: { piece: string; set?: string }) {
  const { pieces } = useSettings(),
    art = PIECE_SETS[set || pieces || 'maestro'],
    white = piece === piece.toUpperCase();
  if (art) return <img className="pc" src={art[(white ? 'w' : 'b') + piece.toUpperCase()]} alt="" draggable={false} />;
  // the classic Staunton set, drawn from paths
  const d = CLASSIC[piece.toLowerCase()],
    detail = white ? '#000000' : '#ececec',
    dot = white ? '#000' : '#ececec';
  return (
    <svg viewBox="0 0 45 45" className="pc" aria-hidden="true">
      <g stroke="#000" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
        {lines(d.cross, { strokeLinejoin: 'miter' })}
        {lines(d.body, { fill: white ? '#ffffff' : '#000000' })}
        {lines(!white && d.lineB ? d.lineB : d.line, { stroke: detail })}
        {lines(d.dot, { fill: dot, stroke: dot })}
        {!white && lines(d.hi, { fill: '#ececec', stroke: 'none' })}
      </g>
    </svg>
  );
}
