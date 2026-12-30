/* What Lichess and Chess.com send us: only the parts that we read. */
interface LichessPlayer {
  user?: { name: string };
  aiLevel?: number;
  rating?: number;
}
export interface LichessGame {
  id: string;
  variant: string;
  moves?: string;
  status: string;
  initialFen?: string;
  speed: string;
  createdAt: number;
  lastMoveAt?: number;
  winner?: 'white' | 'black';
  players: { white: LichessPlayer; black: LichessPlayer };
  analysis?: { eval?: number; mate?: number; best?: string }[];
  clocks?: number[];
  clock?: { initial: number; increment: number };
  opening?: { name: string };
}
export interface LichessUser {
  username: string;
  disabled?: boolean;
  closed?: boolean;
  perfs?: Record<string, { games?: number; rating: number }>;
}
interface ChessComPlayer {
  username: string;
  rating: number;
  result: string;
}
export interface ChessComGame {
  url?: string;
  pgn?: string;
  rules: string;
  time_class?: string;
  end_time: number;
  white: ChessComPlayer;
  black: ChessComPlayer;
}
export interface ChessComUser {
  username: string;
}
export type ChessComStats = Record<string, { last?: { rating: number } } | undefined>;
