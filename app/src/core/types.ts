/** The shapes used everywhere in Tempo. */
export type Color = 'w' | 'b';

/** A chess position. `b` holds 64 characters, a8 first and h1 last: "P" white pawn, "p" black pawn, "." empty. */
export interface Position {
  b: string[];
  turn: Color;
  castle: string;
  ep: number;
  captured?: string | null;
}
export interface Move {
  from: number;
  to: number;
}
export type Rating = 'best' | 'good' | 'gambit' | 'dubious' | 'trap' | 'blunder' | 'only';

/** One move of the opening tree, with the reason it is played. */
export interface TreeNode {
  san: string;
  from: string;
  to: string;
  rating: Rating;
  why: string;
  replies: TreeNode[];
  line?: string;
}
export type LineMove = [san: string, rating: Rating, why: string];
export interface Line {
  name: string;
  after?: string;
  moves: LineMove[];
}
export interface OpeningSource {
  id: string;
  name: string;
  userSide: 'white' | 'black';
  moves: string;
  intro: string;
  lines: Line[];
  [extra: string]: unknown;
}
export interface Opening extends OpeningSource {
  tree: TreeNode[];
}

export interface Step extends Move {
  node: TreeNode;
  before: Position;
  siblings: TreeNode[];
  index: number;
}
/** One variation to learn, from move 1 to its last move. */
export interface Level {
  key: string;
  path: number[];
  steps: Step[];
  name: string;
  watch: boolean;
  finalPos: Position;
}
export interface LevelStatus {
  learned: boolean;
  passed: boolean;
  seen: boolean;
  stars: number;
  locked: boolean;
  due: boolean;
  dueAt: number;
}

/** One move scored by the engine: centipawns for the side to move, mate as ±(100000 − moves to mate). */
export interface EngineRow extends Move {
  score: number;
  reply: Move | null;
  pv?: string[];
}
export interface EngineResult {
  depth: number;
  engine?: string;
  moves: EngineRow[];
}
export type Mood = 'happy' | 'think' | 'wow' | 'wink';
