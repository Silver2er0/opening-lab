/* Puzzles: real positions from Lichess games (CC0), in three types with ten levels each. Your rating and results stay in this browser. */
import * as C from '../core/chess';
import type { Color, Move, Position } from '../core/types';
import type { PuzzleRow } from '../data/puzzles';
import { readJson, writeJson } from './chessText';

export type PuzzleType = 'tactics' | 'defend' | 'endgame';
export const TYPES: Record<PuzzleType, { name: string; tint: string; task: string; blurb: string; ideas: string }> = {
  tactics: {
    name: 'Tactics',
    tint: 'teal',
    task: 'Find the best move.',
    blurb: 'Win material or give mate. Find the move that hits hardest.',
    ideas: 'forks, pins, skewers, mates, discovered attacks',
  },
  defend: {
    name: 'Defend',
    tint: 'blue',
    task: 'Find the move that saves you.',
    blurb: 'Your opponent threatens something. Spot the danger and find the only good move.',
    ideas: 'stopping mate, saving a piece, escaping a fork',
  },
  endgame: {
    name: 'Endgame',
    tint: 'ochre',
    task: 'Find the winning move.',
    blurb: 'Few pieces left, every move counts. Learn the endings that win games.',
    ideas: 'king and pawn, rook endings, promotion races',
  },
};
/** What to look for, before you know the answer. */
export const LOOK: Record<PuzzleType, string> = {
  tactics: 'Look for checks and captures first. Then look for one move that attacks two things.',
  defend: 'Ask first: what does my opponent want to do? Then find the move that stops it.',
  endgame: 'Look at your king and your passed pawns. A pawn that becomes a queen usually wins.',
};
export const LEVEL_NAMES = ['Beginner', 'Beginner', 'Easy', 'Easy', 'Medium', 'Medium', 'Hard', 'Hard', 'Expert', 'Expert'];
const IDEAS: Record<string, string> = {
  mateIn1: 'One move and it is checkmate.',
  mateIn2: 'Two moves and it is checkmate.',
  mateIn3: 'A forced mate: each move leaves only one reply.',
  mateIn4: 'A long forced mate. Checks first, then the king runs out of squares.',
  mateIn5: 'A long forced mate. Checks first, then the king runs out of squares.',
  backRankMate: 'The king is stuck behind its own pawns, so a check on the back rank is mate.',
  smotheredMate: 'The king is boxed in by its own pieces, so a knight check is mate.',
  fork: 'One piece attacks two things at once, and only one can be saved.',
  pin: 'The pinned piece can’t move without losing something bigger behind it.',
  skewer: 'Attack the big piece first. When it moves, you take the one behind it.',
  discoveredAttack: 'Move one piece out of the way and the piece behind it attacks.',
  doubleCheck: 'Two checks at once: the king has to move.',
  sacrifice: 'Give material to open the king or win back more.',
  hangingPiece: 'A piece was left without a defender. Take it.',
  trappedPiece: 'The piece has no safe square left.',
  promotion: 'Push the pawn all the way and make a new queen.',
  advancedPawn: 'The far-advanced pawn decides the game.',
  deflection: 'Pull a defender away from the square it guards.',
  attraction: 'Lure the king or a piece onto a bad square.',
  clearance: 'Clear a square or a line for your other piece.',
  interference: 'Put a piece between the enemy piece and what it defends.',
  defensiveMove: 'Stop the threat first. The calm move saves the game.',
  equality: 'Find the move that holds the balance.',
  zugzwang: 'Any move your opponent makes now makes things worse.',
  quietMove: 'A quiet move with a big threat behind it.',
  intermezzo: 'Put in a stronger move first, before the obvious one.',
  xRayAttack: 'Your piece works through another piece on the same line.',
};
export const THEMES: Record<string, string> = {
  mateIn1: 'Mate in 1',
  mateIn2: 'Mate in 2',
  mateIn3: 'Mate in 3',
  mateIn4: 'Mate in 4',
  mateIn5: 'Long mate',
  backRankMate: 'Back-rank mate',
  smotheredMate: 'Smothered mate',
  fork: 'Fork',
  pin: 'Pin',
  skewer: 'Skewer',
  discoveredAttack: 'Discovered attack',
  doubleCheck: 'Double check',
  hangingPiece: 'Hanging piece',
  trappedPiece: 'Trapped piece',
  deflection: 'Deflection',
  attraction: 'Attraction',
  capturingDefender: 'Remove the defender',
  clearance: 'Clearance',
  interference: 'Interference',
  intermezzo: 'In-between move',
  xRayAttack: 'X-ray attack',
  sacrifice: 'Sacrifice',
  promotion: 'Promotion',
  advancedPawn: 'Advanced pawn',
  zugzwang: 'Zugzwang',
  quietMove: 'Quiet move',
  exposedKing: 'Exposed king',
  kingsideAttack: 'Kingside attack',
  queensideAttack: 'Queenside attack',
  rookEndgame: 'Rook ending',
  pawnEndgame: 'Pawn ending',
  queenEndgame: 'Queen ending',
  knightEndgame: 'Knight ending',
  bishopEndgame: 'Bishop ending',
  queenRookEndgame: 'Queen and rook ending',
  crushing: 'Winning blow',
  advantage: 'Gain the edge',
  equality: 'Hold the balance',
};
export const ideaOf = (k: string) => IDEAS[k] || (THEMES[k] ? `The idea: ${THEMES[k].toLowerCase()}.` : '');
export const isPuzzleType = (t: string): t is PuzzleType => t in TYPES;

/** c: solved at once, s: solved after a retry or a hint, x: the answer was shown. */
export type Outcome = 'c' | 's' | 'x';
export interface PuzzleProgress {
  rating: number;
  n: number;
  res: Record<string, Outcome>;
  /** type:level:id */ miss: string[];
  days: string[];
}
const KEY = 'openingLab.puzzles.v1',
  PASS = 0.7;
export const loadProgress = (): PuzzleProgress => ({
  rating: 1000,
  n: 0,
  res: {},
  miss: [],
  days: [],
  ...readJson<Partial<PuzzleProgress>>(KEY, {}),
});
const today = () => new Date().toISOString().slice(0, 10);

export type PuzzleBook = Record<string, PuzzleRow[][]>;
export const isSolved = (s: PuzzleProgress, p: PuzzleRow) => s.res[p[0]] === 'c' || s.res[p[0]] === 's';
export const solvedIn = (s: PuzzleProgress, list: PuzzleRow[]) => list.filter(p => isSolved(s, p)).length;
export const neededToPass = (list: PuzzleRow[]) => Math.ceil(list.length * PASS);
export const hasPassed = (s: PuzzleProgress, list: PuzzleRow[]) => list.length > 0 && solvedIn(s, list) >= neededToPass(list);
export const currentLevel = (s: PuzzleProgress, levels: PuzzleRow[][]) => {
  const k = levels.findIndex(l => !hasPassed(s, l));
  return k < 0 ? 9 : k;
};
export const averageRating = (list: PuzzleRow[]) =>
  list.length ? Math.round(list.reduce((a, p) => a + p[4], 0) / list.length / 10) * 10 : 0;
export function dayStreak(s: PuzzleProgress) {
  const d = new Date(),
    has = () => s.days.includes(d.toISOString().slice(0, 10));
  if (!has()) d.setDate(d.getDate() - 1);
  let n = 0;
  while (has()) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
/** Saves a result and moves your rating (only the first time you meet a puzzle). Returns the change. */
export function saveResult(ref: string, puzzle: PuzzleRow, outcome: Outcome) {
  const s = loadProgress(),
    [id, , , , rating] = puzzle,
    before = s.res[id];
  let change = 0;
  if (!before) {
    const expected = 1 / (1 + 10 ** ((rating - s.rating) / 400)),
      d = 24 * ({ c: 1, s: 0.5, x: 0 }[outcome] - expected);
    const next = Math.max(100, Math.round(s.rating + (outcome === 's' ? Math.max(0, d) : d))); // a solve after a hint never costs rating
    change = next - s.rating;
    s.rating = next;
    s.n++;
  }
  if (before !== 'c') s.res[id] = outcome === 'x' && before === 's' ? 's' : outcome;
  s.miss = s.miss.filter(x => x !== ref || outcome !== 'c');
  if (outcome !== 'c' && !s.miss.includes(ref)) s.miss.push(ref);
  if (!s.days.includes(today())) s.days.push(today());
  writeJson(KEY, s);
  return change;
}

export function readFen(fen: string): Position {
  const [rows, turn, castle, ep] = fen.split(' ');
  return {
    b: rows
      .replace(/\//g, '')
      .replace(/\d/g, n => '.'.repeat(+n))
      .split(''),
    turn: turn as Color,
    castle: castle === '-' ? '' : castle,
    ep: ep && ep !== '-' ? C.sq(ep) : -1,
  };
}
export const readMove = (u: string): Move => ({ from: C.sq(u.slice(0, 2)), to: C.sq(u.slice(2, 4)) });
/** "1. Qf8+ Rxf8 2. Rxf8#" */
export function solutionText(p: PuzzleRow) {
  let pos = readFen(p[1]);
  return p[3]
    .split(' ')
    .map((u, k) => {
      const m = readMove(u),
        text = (pos.turn === 'w' ? `${Math.ceil((k + 1) / 2)}. ` : k ? '' : '1… ') + C.san(pos, m);
      pos = C.apply(pos, m);
      return text;
    })
    .join(' ');
}
