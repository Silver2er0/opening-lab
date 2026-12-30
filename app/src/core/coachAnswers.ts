/* The coach's checked answers. look() works out what is asked and finds the true answer itself: the lesson's own notes,
   and Stockfish for the rest. The AI (core/coach.ts) only puts these facts into the coach's own words, so a wrong move
   can never come from the AI. */
import * as C from './chess';
import { makeEngine, sf, type Engine } from './engine';
import { whyMove } from './explain';
import { isArabic, load as loadArabic, t } from './i18n';
import { levels, OPENINGS } from './levels';
import { PIECE_NAME as NAMES } from '../lib/chessText';
import type { Color, EngineRow, Move, Opening, Position } from './types';

export interface MoveNote {
  san: string;
  why: string;
  mine?: boolean;
}
/** What the screen tells the coach about the board. */
export interface CoachContext {
  mode: 'lesson' | 'quiz' | 'explore' | 'punish' | 'drill' | 'play' | 'fix' | 'puzzle';
  op?: string | null;
  openingName?: string;
  userColor?: 'white' | 'black';
  sans: string[];
  startPos?: Position | null;
  next?: MoveNote | null;
  prev?: MoveNote | null;
  /** The student must find the answer: never give it away. */
  hidden?: boolean;
  /** For puzzles: what to look for, and the idea behind the solution. */
  look?: string;
  idea?: string;
  note?: string;
  played?: string;
}
export interface PlayedMove {
  m: Move;
  san: string;
  before: Position;
}
export interface CoachArrow {
  from: string;
  to: string;
  color: 'green' | 'red' | 'blue';
}
export interface ShownLine {
  pos: Position;
  moves: PlayedMove[];
  title: string;
  ply: number;
}
export interface Answer {
  text: string;
  facts?: string[];
  show?: ShownLine | null;
  arrows?: CoachArrow[] | null;
  /** Say it word for word (hints, rules of the game). */ exact?: boolean;
  /** Nothing better was found: the AI may try to understand the question. */ loose?: boolean;
  open?: boolean;
  easy?: boolean;
  talk?: boolean;
}
interface Current {
  pos: Position;
  moves: PlayedMove[];
  op: Opening | null;
  opName: string;
  side: 'white' | 'black';
}
interface FoundMove {
  m: Move;
  san: string;
  pos: Position;
  ply: number;
}
interface Guess {
  pos: Position;
  ply: number;
  list: Move[];
  say?: undefined;
}

let ctx: CoachContext,
  hintsAsked = 0,
  engineInstance: Engine | null = null;
/** The board on screen, and how many hints were already given for this position. */
export function setSituation(context: CoachContext, hints: number) {
  ctx = context;
  hintsAsked = hints;
}
/** The coach's own engine, so its checks never stop the board's search. The light build is enough. */
export function engine() {
  return (engineInstance ??= makeEngine({ light: true }));
}
export const engineName = () => sf.name || 'Engine';

export const strip = (s: unknown) => String(s || '').replace(/[+#?!]/g, '');
export const moveLabel = (ply: number, san: string) => `${Math.floor(ply / 2) + 1}${ply % 2 === 0 ? '. ' : '… '}${san}`;
export const ARABIC = /[\u0600-\u06FF]/;
export const MOVES = /O-O-O|O-O|[KQRBN][a-h]?[1-8]?x?[a-h][1-8]|[a-h]x[a-h][1-8]/g;

/** Plays moves from a position; stops at the first one that is not possible. */
export function play(
  sans: string[],
  from?: Position | null,
): { pos: Position; moves: PlayedMove[]; bad?: string; at?: number; legal?: string[] } {
  let pos = from || C.start();
  const moves: PlayedMove[] = [];
  for (let i = 0; i < sans.length; i++) {
    const legal = C.legal(pos),
      m = legal.find(x => strip(C.san(pos, x)) === strip(sans[i]));
    if (!m) {
      const here = pos;
      return { pos, moves, bad: sans[i], at: i, legal: legal.map(x => C.san(here, x)) };
    }
    moves.push({ m, san: C.san(pos, m), before: pos });
    pos = C.apply(pos, m);
  }
  return { pos, moves };
}
export function current(): Current {
  const r = play(ctx.sans, ctx.startPos),
    op = OPENINGS.find(x => x.id === ctx.op) || null;
  return {
    pos: r.pos,
    moves: r.moves,
    op,
    opName: ctx.openingName || op?.name || 'this opening',
    side: ctx.userColor || op?.userSide || 'white',
  };
}

function words(score: number) {
  // from the student's side
  if (score > 90000) return 'you have a forced mate';
  if (score < -90000) return 'you get mated';
  const p = Math.abs(score) / 100;
  return p < 0.35
    ? 'the game is about equal'
    : (score > 0 ? 'you are ' : 'your opponent is ') + (p < 1 ? 'a little better' : p < 2.5 ? 'clearly better' : 'winning');
}
export const SAN = /O-O-O|O-O|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?/g;
function find(pos: Position, tok: string) {
  const want = String(tok).toLowerCase();
  return (
    C.legal(pos).filter(m => strip(C.san(pos, m)).toLowerCase() === want)[0] ||
    C.legal(pos).filter(m => strip(C.san(pos, m)).toLowerCase().replace('x', '') === want.replace('x', ''))[0]
  );
}
// "knight to f3", "castle", "0-0" → moves as chess players write them
function plainMoves(t: string) {
  return String(t)
    .replace(/0-0-0/g, 'O-O-O')
    .replace(/0-0/g, 'O-O')
    .replace(
      /\b(king|queen|rook|bishop|knight|horse|pawn)s?\s+(?:goes\s+)?(?:to|on|takes(?:\s+on)?)?\s*([a-h][1-8])\b/gi,
      (_, p, s) =>
        (
          ({
            king: 'K',
            queen: 'Q',
            rook: 'R',
            bishop: 'B',
            knight: 'N',
            horse: 'N',
            pawn: '',
          }) as Record<string, string>
        )[p.toLowerCase()] + s.toLowerCase(),
    )
    .replace(/\bcastl(?:e|es|ing)\b(?!\s*(?:long|queen))/gi, 'O-O')
    .replace(/\bcastl(?:e|es|ing)\s*(?:long|queenside)\b/gi, 'O-O-O');
}
// The move the question is about, and the point of the game where it is played.
function findMove(text: string, cur: Current) {
  let t = plainMoves(text);
  const ply = cur.moves.length;

  const at = (p: number) => ({
    pos: p === ply ? cur.pos : cur.moves[p].before,
    ply: p,
  });

  let m;
  let i;
  let p;
  let hit;
  const give = (s: { pos: Position; ply: number }, h: Move) => ({
    m: h,
    san: C.san(s.pos, h),
    pos: s.pos,
    ply: s.ply,
  });
  const ins = t.match(/(?:instead of|rather than|not)\s+(?:(\d{1,2})\s*(\.\.\.|…|\.)\s*)?(O-O-O|O-O|[KQRBN]?[a-h]?x?[a-h][1-8])/i);
  let spot = null;
  if (ins && /instead|rather/i.test(ins[0])) {
    for (p = ply - 1; p >= 0; p--)
      if (strip(cur.moves[p].san).toLowerCase() === ins[3].toLowerCase()) {
        spot = at(p);
        break;
      }
    t = t.replace(ins[0], ' ');
  }
  const toks = t.match(SAN) || [];
  if (spot) for (i = 0; i < toks.length; i++) if ((hit = find(spot.pos, toks[i]))) return give(spot, hit);
  const re = /(\d{1,2})\s*(\.\.\.|…|\.)\s*(O-O-O|O-O|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8])/g;
  while ((m = re.exec(t))) {
    p = (+m[1] - 1) * 2 + (m[2] === '.' ? 0 : 1);
    if (p <= ply && p >= 0) {
      spot = at(p);
      if ((hit = find(spot.pos, m[3]))) return give(spot, hit);
    }
  }
  for (i = 0; i < toks.length; i++) for (p = ply; p >= 0; p--) if ((hit = find(at(p).pos, toks[i]))) return give(at(p), hit);
  return null;
}
// "take the pawn with my knight", "push the d pawn two squares", "attack my bishop with the a pawn"
function guess(text: string, cur: Current, my: Color): Guess | { say: string } | null {
  const t = String(text).toLowerCase(),
    P: Record<string, string> = { pawn: 'p', knight: 'n', horse: 'n', bishop: 'b', rook: 'r', queen: 'q', king: 'k' },
    W = '(pawn|knight|horse|bishop|rook|queen|king)';
  const side =
    /\bblack\b/.test(t) && !/black(’|')?s? (pawn|knight|bishop|rook|queen)/.test(t)
      ? 'b'
      : /\bwhite\b/.test(t) && !/white(’|')?s? (pawn|knight|bishop|rook|queen)/.test(t)
        ? 'w'
        : /\b(he|she|they|opponent|enemy)\b/.test(t)
          ? my === 'w'
            ? 'b'
            : 'w'
          : my;
  const cap = t.match(
      new RegExp(`\\b(?:take|grab|captur|eat|win|snatch)\\w*\\s+(?:the |his |her |their |my |that |on )?(?:[a-h][- ])?${W}`),
    ),
    by =
      t.match(new RegExp(`with (?:my |his |her |their |the |a )?(?:([a-h])[- ])?(?:other )?${W}`)) ||
      t.match(new RegExp(`(?:my|his|her|their|the) (?:([a-h])[- ])?${W} (?:take|grab|capture|eat|attack|chase|kick)`));
  const push = t.match(/\b([a-h])[- ]pawn\b/),
    hit = t.match(new RegExp(`\\b(?:attack|chas|kick|threaten|hit)\\w*\\s+(?:the |his |her |their |my )?${W}`));
  if (!(cap || (push && /push|move|play|advance|with|two|one|go/.test(t)))) return null;
  const piece = by ? P[by[2]] : push ? 'p' : null,
    file = by && by[1] ? by[1] : push ? push[1] : null,
    ply = cur.moves.length;
  for (let p = ply; p >= Math.max(0, ply - 3); p--) {
    const pos = p === ply ? cur.pos : cur.moves[p].before;
    if (pos.turn !== side) continue;
    const list = C.legal(pos).filter(m => {
      const who = pos.b[m.from].toLowerCase(),
        prey = pos.b[m.to].toLowerCase();
      if (piece && who !== piece) return false;
      if (file && C.name(m.from)[0] !== file) return false;
      if (cap ? prey !== P[cap[1]] : file && prey !== '.') return false;
      if (!cap && /two/.test(t) && Math.abs(m.to - m.from) !== 16) return false;
      if (!cap && /\bone\b/.test(t) && Math.abs(m.to - m.from) !== 8) return false;
      if (hit && !cap && who === 'p') {
        const d = side === 'w' ? -1 : 1,
          r = (m.to >> 3) + d,
          f = m.to & 7;
        return [f - 1, f + 1].some(x => x >= 0 && x < 8 && r >= 0 && r < 8 && pos.b[r * 8 + x].toLowerCase() === P[hit[1]]);
      }
      return true;
    });
    if (list.length && list.length < 7) return { pos, ply: p, list };
  }
  if (!cap) return null;

  // nobody can do that now; perhaps after the other side has moved
  const pn = Object.keys(P).filter(k => P[k] === piece)[0];

  const who1 = side === my ? 'You' : 'They';
  let later = null;
  if (cur.pos.turn !== side && !C.inCheck(cur.pos)) {
    const fl = Object.assign({}, cur.pos, { turn: side, ep: -1 });
    later = C.legal(fl).filter(m => (!piece || fl.b[m.from].toLowerCase() === piece) && fl.b[m.to].toLowerCase() === P[cap[1]])[0];
    if (later)
      return {
        say: `**${strip(C.san(fl, later))}** is possible, but not now: it is ${cur.pos.turn === 'w' ? 'White' : 'Black'}’s turn first.`,
      };
  }
  return { say: `${who1} cannot do that now: no ${pn || 'piece'} can take a ${cap[1]} here.` };
}
function byUci(pos: Position, u: string) {
  const f = C.sq(u.slice(0, 2)),
    t = C.sq(u.slice(2, 4));
  return C.legal(pos).filter(l => l.from === f && l.to === t)[0];
}
function pvLine(pos: Position, pv: string[] | undefined, n: number) {
  const out: PlayedMove[] = [];
  for (let i = 0; pv && i < pv.length && i < n; i++) {
    const m = byUci(pos, pv[i]);
    if (!m) break;
    out.push({ m, san: C.san(pos, m), before: pos });
    pos = C.apply(pos, m);
  }
  return out;
}
function lineText(ms: PlayedMove[], ply: number) {
  return ms.map((x, i) => ((ply + i) & 1 && i ? x.san : moveLabel(ply + i, x.san))).join(' ');
}
// the first reason for a move; the explainer talks to the side that moves, so for the opponent's moves the words are turned round
function why1(pos: Position, m: Move, rows?: EngineRow[] | null) {
  const my = current().side === 'black' ? 'b' : 'w',
    w = whyMove(pos, m, pos.turn === my ? rows || null : null)[0] || '';
  if (pos.turn === my) return w;
  return w
    .replace(/so your opponent must/g, 'so you must')
    .replace(/\byour\b/g, 'their')
    .replace(/A useful improving move that keeps their position solid\./, 'A useful, solid move.');
}
// the lesson's own reason for a move already played (ply = its place in the game)
function bookAt(ply: number) {
  const sans = (ctx.sans || []).map(strip);
  let w = null;
  if (ctx.prev && ply === sans.length - 1) return ctx.prev;
  if (!ctx.op || ctx.startPos) return null;
  levels(ctx.op).some(l => {
    if (l.steps.length <= ply) return false;
    for (let i = 0; i <= ply; i++) if (strip(l.steps[i].node.san) !== sans[i]) return false;
    w = { san: l.steps[ply].node.san, why: l.steps[ply].node.why };
    return true;
  });
  return w;
}
// a move is named that nobody can play here: say why
function cannot(text: string, cur: Current, my: Color) {
  const tok = (plainMoves(text).match(SAN) || [])[0],
    pos = cur.pos;
  if (!tok) return null;
  const flip = Object.assign({}, pos, { turn: pos.turn === 'w' ? 'b' : 'w', ep: -1 }),
    side = pos.turn === 'w' ? 'White' : 'Black';
  if (/[a-h][1-8]/.test(tok) || tok.startsWith('O')) {
    if (!C.inCheck(pos) && find(flip, tok)) return { text: `**${tok}** is possible, but not now: it is ${side}’s turn first.` };
    if (tok.startsWith('O')) {
      const long = tok.length > 3,
        row = my === 'w' ? 7 : 0,
        need = (long ? [1, 2, 3] : [5, 6]).filter(f => pos.b[row * 8 + f] !== '.'),
        right = (pos.castle || '').includes(my === 'w' ? (long ? 'Q' : 'K') : long ? 'q' : 'k');
      return {
        text: !right
          ? `You cannot castle ${long ? 'long' : 'here'}: the king or that rook has already moved.`
          : C.inCheck(pos) && pos.turn === my
            ? 'You cannot castle while you are in check.'
            : need.length
              ? `You cannot castle yet: first move the ${need.map(f => `${NAMES[pos.b[row * 8 + f].toLowerCase()]} on ${C.name(row * 8 + f)}`).join(' and the ')}.`
              : 'You cannot castle now: the king would go through or into an attacked square.',
      };
    }
    if (/^[KQRBN]|x/.test(tok) || /can|play|why|what if|not/i.test(text))
      return { text: `**${tok}** is not a legal move here. Check which piece can reach that square, and ask me again.` };
  }
  return null;
}
// the rest of the lesson line from here
function bookLine(n: number) {
  if (!ctx.op || ctx.startPos) return [];
  const sans = (ctx.sans || []).map(strip);
  const want = ctx.next && strip(ctx.next.san);
  const line = levels(ctx.op).find(
    l =>
      !l.watch &&
      l.steps.length > sans.length &&
      sans.every((san, i) => strip(l.steps[i].node.san) === san) &&
      (!want || strip(l.steps[sans.length].node.san) === want),
  );
  return line?.steps.slice(sans.length, sans.length + n).map(({ node }) => ({ san: node.san, why: node.why })) ?? [];
}
const TERMS: [RegExp, string][] = [
  [/\bfork|شوكة/, 'A fork is one piece attacking two things at the same time. The opponent can save only one of them.'],
  [/\bpin(s|ned)?\b|\bpin\b|تسمير/, 'A pin is when a piece cannot move, because a more valuable piece stands behind it on the same line.'],
  [/skewer/, 'A skewer attacks a valuable piece first. When it moves away, you take the piece behind it.'],
  [/discovered/, 'A discovered attack happens when one piece moves away and opens the line of the piece behind it.'],
  [/gambit/, 'A gambit gives a pawn (or more) in the opening, to get fast development or a strong centre for it.'],
  [/develop/, 'To develop means to bring your knights and bishops from their first squares into the game.'],
  [
    /(what is|what does|mean).*(centre|center)/,
    'The centre is the four squares e4, d4, e5 and d5. Pieces near it reach more squares, so both sides fight for it.',
  ],
  [
    /fianchetto/,
    'A fianchetto puts a bishop on g2, b2, g7 or b7, after you move the knight’s pawn one step. It looks down the long diagonal.',
  ],
  [
    /en passant/,
    'En passant: when a pawn goes two steps and lands next to your pawn, you may take it as if it went one step. Only on the very next move.',
  ],
  [/tempo\b/, 'A tempo is one move of time. You win a tempo when you make a useful move and your opponent must react.'],
  [/isolated/, 'An isolated pawn has no pawn of its own colour on the lines next to it, so only pieces can protect it.'],
  [/doubled/, 'Doubled pawns are two pawns of one colour on the same line. They are harder to protect.'],
  [/passed pawn/, 'A passed pawn has no enemy pawn in front of it or on the lines next to it, so it can run to become a queen.'],
  [/back.?rank/, 'A back-rank mate happens when a rook or queen checks on the last row and the king is shut in by its own pawns.'],
  [/stalemate/, 'Stalemate: the side to move has no legal move and is not in check. The game is a draw.'],
  [/zwischenzug|in-between move/, 'An in-between move is a surprise move, often a check, that you play before the move everybody expects.'],
  [
    /(what is|what does|mean|why|when).*castl/,
    'Castling makes the king safe behind his pawns and brings the rook into the game, in one move.',
  ],
];
function rate(f: FoundMove): Promise<EngineRow[]> {
  // the best move here, and the score of the move asked about (looked at on its own if the list missed it)
  return engine()
    .run(f.pos, 1500)
    .then(r => {
      const rows = r.moves || [],
        has = (x: Move) => x.from === f.m.from && x.to === f.m.to;
      if (rows.some(has)) return rows;
      const after = C.apply(f.pos, f.m),
        uci = C.name(f.m.from) + C.name(f.m.to);
      if (!C.legal(after).length)
        return rows
          .concat([{ from: f.m.from, to: f.m.to, score: C.inCheck(after) ? 100000 : 0, reply: null, pv: [uci] }])
          .sort((a, b) => b.score - a.score);
      return engine()
        .run(after, 900, { multipv: 1 })
        .then(q => {
          const x = q.moves && q.moves[0];
          if (!x) return rows;
          return rows
            .concat([{ from: f.m.from, to: f.m.to, score: -x.score, reply: { from: x.from, to: x.to }, pv: [uci].concat(x.pv || []) }])
            .sort((a, b) => b.score - a.score);
        });
    });
}
function judge(f: FoundMove, book: MoveNote | null | undefined, mayTell: boolean): Promise<Answer> {
  return rate(f).then(rows => {
    const best = rows[0],
      me = rows.filter(x => x.from === f.m.from && x.to === f.m.to)[0];
    if (!best || !me) return { text: 'I could not check that move. Try again.', exact: true };
    const san = moveLabel(f.ply, f.san),
      bestM = C.legal(f.pos).filter(l => l.from === best.from && l.to === best.to)[0],
      bestSan = C.san(f.pos, bestM),
      loss = best.score - me.score;
    const after = C.apply(f.pos, f.m),
      rep = me.reply && C.legal(after).filter(l => l.from === me.reply!.from && l.to === me.reply!.to)[0],
      why = why1(f.pos, f.m);
    const mine = f.pos.turn === (current().side === 'black' ? 'b' : 'w'),
      foe = mine ? 'Your opponent answers' : 'You answer';
    if (!book && !mine) mayTell = mayTell && loss > 35;
    let t =
      loss <= 35
        ? `**${san}** is a good move too. ${why ? `${why} ` : ''}`
        : loss < 120
          ? `**${san}** is playable, but not the best. `
          : `**${san}** is a mistake. `;
    if (loss > 35 && rep) t += `${foe} **${C.san(after, rep)}**. ${why1(after, rep)} `;
    if (loss > 900) t += mine ? 'After that you are lost. ' : 'After that they are lost. ';
    else if (loss > 35) t += `${mine ? 'You lose' : 'They lose'} about ${(loss / 100).toFixed(1)} pawns. `;
    const b = book && book.san ? book.san : bestSan;
    if (mayTell && strip(b) !== strip(f.san) && (loss > 35 || (book && book.san)))
      t += `${(book && book.san ? (mine ? 'The lesson plays **' : 'In the lesson they play **') : 'Better is **') + b}**${book && book.why ? `: ${book.why.charAt(0).toLowerCase()}${book.why.slice(1)}` : '.'}`;
    const pv = pvLine(f.pos, me.pv, loss > 35 ? 6 : 5);
    return {
      text: t.trim(),
      facts: [
        `After ${san} the best moves for both sides are: ${lineText(pv, f.ply)}. This line is being played on the student’s board now.`,
      ],
      show: pv.length
        ? { pos: f.pos, moves: pv, title: f.ply < current().moves.length ? `What if ${san}` : `After ${san}`, ply: f.ply }
        : null,
    };
  });
}
// what the other side would do if it were their turn now
function threats(cur: Current, my: Color) {
  const pos = cur.pos,
    mine = pos.turn === my;
  if (C.inCheck(pos))
    return Promise.resolve({
      text: mine
        ? 'You are in check. You must stop the check first: move the king, block it, or take the piece that gives it.'
        : 'You give check. Your opponent must stop it first.',
    });
  const flip = mine ? Object.assign({}, pos, { turn: pos.turn === 'w' ? 'b' : 'w', ep: -1 }) : pos;
  return engine()
    .run(pos, 700, { multipv: 1 })
    .then(now =>
      engine()
        .run(flip, 900, { multipv: 1 })
        .then(r => {
          const x = r.moves && r.moves[0],
            n = now.moves && now.moves[0],
            m = x && C.legal(flip).filter(l => l.from === x.from && l.to === x.to)[0];
          if (!m || !n) return { text: 'I see no threat right now.' };
          const gain = mine ? x.score + n.score : 0,
            san = C.san(flip, m),
            a = [{ from: C.name(m.from), to: C.name(m.to), color: 'red' }],
            w = why1(flip, m);
          if (!mine)
            return { text: `It is your opponent’s turn. Their best move is **${moveLabel(cur.moves.length, san)}**. ${w}`, arrows: a };
          if (gain < 110) return { text: `There is no big threat now. Your opponent would like to play **${san}**. ${w}`, arrows: a };
          return {
            text: `Yes, watch out: your opponent wants to play **${san}**. ${w}${gain > 900 ? ' If you do nothing, you lose the game.' : ` It would cost you about ${(gain / 100).toFixed(1)} pawns if you do nothing.`}`,
            arrows: a,
          };
        }),
    );
}
function showBook(cur: Current, from0: boolean) {
  const ply = from0 ? 0 : cur.moves.length;

  let bl: { san: string; why?: string }[] = from0
    ? (ctx.sans || []).slice(0, 8).map(s => ({
        san: s,
      }))
    : bookLine(8);

  if (from0 && bl.length < 4) bl = bl.concat(bookLine(8 - bl.length));
  if (!bl.length) return null;
  const start = from0 ? ctx.startPos || C.start() : cur.pos,
    r = play(
      bl.map(x => x.san),
      start,
    );
  if (!r.moves.length) return null;
  const n = bl.filter(x => x.why).slice(0, 3);
  return {
    text: `Watch the board: **${lineText(r.moves, ply)}**. ${n[0] ? n[0].why : ''}`,
    facts: [`The lesson line is being played on the student’s board now: ${lineText(r.moves, ply)}`].concat(
      n.map(x => `${x.san}: ${x.why}`),
    ),
    show: { pos: start, moves: r.moves, title: from0 ? 'From the start' : 'The lesson line', ply },
  };
}
// Arabic questions say the same things: turn them into the English ones look() knows
const ASK: [RegExp, string, boolean?][] = (
  [
    [/الشوكة|شوكة/, 'what is a fork'],
    [/الربط|التسمير|تسمير/, 'what is a pin'],
    [/السيخ/, 'what is a skewer'],
    [/المكشوف/, 'what is a discovered attack'],
    [/غامبيت|جامبيت/, 'what is a gambit'],
    [/التطوير|تطوير/, 'what does develop mean'],
    [/(ما هو|ما هي|شو هو|شو يعني|ما معنى|يعني شو).*الوسط/, 'what is the centre'],
    [/فيانكيتو/, 'what is a fianchetto'],
    [/الأخذ بالمرور|الاخذ بالمرور/, 'what is en passant'],
    [/تيمبو/, 'what is a tempo'],
    [/المعزول|معزول/, 'what is an isolated pawn'],
    [/المزدوج|مزدوج/, 'what are doubled pawns'],
    [/البيدق الحر/, 'what is a passed pawn'],
    [/الصف الأخير/, 'what is a back rank mate'],
    [/الخنق/, 'what is stalemate'],
  ] as [RegExp, string][]
)
  .map(([re, en]): [RegExp, string, boolean?] => [re, en, true])
  .concat([
    [/تلميح|ساعدني|ساعدوني|عالق|علقت/, 'give me a hint'],
    [/(الجواب|الحل|الإجابة|الاجابة)|(أرني|ارني|ورجيني|فرجيني|ما هي|شو) (هي )?النقلة( |$|؟)/, 'show me the answer'],
    [/أبسط|ابسط|أسهل|اسهل|لم أفهم|لم افهم|ما فهمت|مش فاهم|مو فاهم|اشرح|إشرح/, 'explain'],
    [/تهديد|يهدد|بهدد|خطر|(ماذا|شو|ايش|إيش) (يريد|بدو|بده|يخطط)/, 'what are the threats'],
    [
      /من الأفضل|من الافضل|من أفضل|(مين|من) (أحسن|احسن|الأحسن|الاحسن|يفوز|عم يفوز|رابح)|التقييم|(أفضل|افضل|أحسن|احسن) (نقلة|حركة)|هل (أنا )?(أفوز|أخسر)|كيف وضعي/,
      'who is better',
    ],
    [
      /(أرني|ارني|ورجيني|فرجيني|وريني|شغل|العب).*(الخط|الرقعة|البداية|الافتتاح)|^\s*(نعم|اه|أه|أيوه|ايوه|تمام|أكمل|كمل)/,
      'show me the line',
    ],
    [/(ماذا|شو|ايش|إيش) (يأتي|ياتي|بعد|بيجي)|بعدها|بعدين|التالي|الجاي|(ماذا|شو) سيلعب/, 'what comes next'],
    [/خطة|الخطه|فكرة|الفكرة|هدف|ماذا (أفعل|افعل|ألعب|العب)|شو (أعمل|اعمل|بعمل|بلعب|العب)/, 'what is the plan'],
    [/لماذا|ليش|ليه|ما سبب|شو سبب/, 'why did they play that'],
  ]);
function fromArabic(text: string) {
  if (!ARABIC.test(text)) return text;
  const t = text
    .replace(/[\u064B-\u0652\u0640\u2066\u2069]/g, '')
    .replace(
      /(?:ال|بال|لل)?(ملك|وزير|قلعة|رخ|فيل|حصان|بيدق)\s+(?:إلى|الى|على|ع|لـ?|يأخذ|ياخذ)\s*(?:على\s*)?([a-h][1-8])/g,
      (_: string, p: string, s: string) =>
        ` ${({ ملك: 'K', وزير: 'Q', قلعة: 'R', رخ: 'R', فيل: 'B', حصان: 'N', بيدق: '' } as Record<string, string>)[p]}${s} `,
    );
  const moves =
    (t.match(SAN) || []).join(' ') ||
    (/تبييت|أبيت|ابيت|بيت الملك/.test(t) && !/(ما هو|ما هي|لماذا|شو هو|شو يعني) التبييت/.test(t) ? 'O-O' : '');
  if (/(ما هو|ما هي|شو هو|شو يعني|ما فائدة) التبييت/.test(t)) return 'what does castling mean';
  if (moves)
    return (
      (/(لماذا|ليش|ليه) (لعب|لعبوا|لعبت|النقلة)/.test(t)
        ? 'why '
        : /(ليس|ليست|لا|مش|مو|ما)( |$)|لو |بدل|هل |أستطيع|بقدر|فيني|ممكن/.test(t)
          ? 'why not '
          : /لماذا|ليش|ليه/.test(t)
            ? 'why '
            : 'what if ') + moves
    );
  const hit = ASK.filter(x => x[0].test(t) && (!x[2] || /ما هو|ما هي|ما ال|شو|يعني|معنى|اشرح|إشرح/.test(t)))[0];
  return hit ? hit[1] : text;
}
// the checked answer in Arabic (the texts come with the Arabic site; an Arabic question on the English site loads them)
export function arabicOf(text: string) {
  return loadArabic().then(ok => (ok ? t(text) : text));
}
export function look(text: string): Answer | Promise<Answer> {
  text = fromArabic(text);
  const c = ctx,
    cur = current(),
    q = plainMoves(text).toLowerCase(),
    n = c.next,
    my = cur.side === 'black' ? 'b' : 'w',
    turn = cur.pos.turn,
    ply = cur.moves.length,
    hunt = c.mode === 'punish' && /must find/.test(c.note || ''),
    secret = !!(c.hidden && n) || hunt;
  const arrow = (san: string, color?: CoachArrow['color']) => {
    const m = find(cur.pos, strip(san));
    return m ? [{ from: C.name(m.from), to: C.name(m.to), color: color || 'green' }] : null;
  };
  if (hunt && !n && /hint|stuck|help me|تلميح|ساعدني|answer|best move|what should|better|who/.test(q))
    return engine()
      .run(cur.pos, 1200, { multipv: 1 })
      .then(r => {
        const b = r.moves[0],
          open = /answer|best move/.test(q),
          m = C.legal(cur.pos).filter(l => l.from === b.from && l.to === b.to)[0],
          san = C.san(cur.pos, m);
        if (open)
          return {
            text: `The move is **${moveLabel(ply, san)}**. ${why1(cur.pos, m)}`,
            arrows: [{ from: C.name(m.from), to: C.name(m.to), color: 'green' }],
            open: true,
          };
        const used = hintsAsked,
          piece = NAMES[cur.pos.b[m.from].toLowerCase()];
        return {
          text:
            used > 1
              ? `Move your ${piece} on ${C.name(m.from)} to ${C.name(m.to)}.`
              : `Look at your ${piece} on ${C.name(m.from)}. What can it attack or take?`,
          exact: true,
        };
      });
  if (/hint|stuck|help me|تلميح|ساعدني/.test(q) && secret) {
    const legal = find(cur.pos, strip(n!.san)),
      used = hintsAsked;
    if (!legal) return { text: 'Look at checks, captures and threats.', exact: true };
    const piece = NAMES[cur.pos.b[legal.from].toLowerCase()];
    return used > 1
      ? { text: `Move your ${piece} to ${C.name(legal.to)}.`, exact: true }
      : { text: `Look at your ${piece} on ${C.name(legal.from)}. Where does it go?`, exact: true };
  }
  if (
    /show (me )?the (answer|move)|what is the (answer|best move)|tell me the (answer|move)|give me the answer|شو الجواب|الحل/.test(q) &&
    n
  )
    return { text: `The move is **${n.san}**. ${n.why || ''}`, arrows: arrow(n.san), open: true };
  if (/look for/.test(q) && c.look) return { text: c.look, exact: true };
  if (/why does (this|it) work/.test(q) && c.idea) return { text: c.idea };
  const term = TERMS.filter(t => t[0].test(q))[0];
  if (term && /what|mean|explain|why do|شو|يعني|ما هو|ما هي/.test(q)) return { text: term[1] };
  const f = findMove(text, cur);
  if (f && secret && n && f.ply === ply && strip(f.san) === strip(n.san)) return { text: 'Try it on the board and see.', exact: true };
  if (f) {
    const same = (x?: { san: string } | null) => !!x && strip(x.san) === strip(f.san);
    if (!/why not|instead|what if|what about|can i|could i|is .* (good|bad|ok)|ليش مش|لو /.test(q)) {
      if (same(n) && f.ply === ply) return { text: `**${moveLabel(f.ply, f.san)}**: ${n!.why}`, arrows: arrow(n!.san) };
      for (let bp = ply - 1; bp >= 0; bp--)
        if (strip(cur.moves[bp].san) === strip(f.san)) {
          const bk = bookAt(bp);
          if (bk && bk.why) return { text: `**${moveLabel(bp, bk.san)}**: ${bk.why}` };
          break;
        }
    }
    return judge(f, f.ply === ply ? (secret ? null : n) : bookAt(f.ply), !secret || f.ply < ply);
  }
  const g = guess(text, cur, my);
  if (g && 'say' in g && g.say) return { text: g.say };
  if (g && 'list' in g) {
    const take = (m: Move) => {
      const found = { m, san: C.san(g.pos, m), pos: g.pos, ply: g.ply },
        now = g.ply === ply;
      if (n && secret && now && strip(found.san) === strip(n.san)) return { text: 'Try it on the board and see.', exact: true };
      return judge(found, now ? (secret ? null : n) : bookAt(g.ply), !secret || g.ply < ply);
    };
    if (g.list.length === 1) return take(g.list[0]);
    return engine()
      .run(g.pos, 1200)
      .then(r => take(r.moves.map(x => g.list.find(m => m.from === x.from && m.to === x.to)).find(Boolean) || g.list[0]));
  }
  const no = cannot(text, cur, my);
  if (no) return no;
  if (
    /threat|danger|attack(ing|s)? me|scared|\bsafe\b|what (does|do|is|are) (he|she|they|black|white|my opponent) (want|up to|trying|threaten)|تهديد|خطر|شو بدو|شو بده/.test(
      q,
    )
  )
    return threats(cur, my);
  const show =
    /\bshow\b|play it|play the line|main line|continue|from the start|first moves|^\s*(yes|yeah|ok|okay|sure|please)\b|ورجيني|فرجيني|وريني|^\s*(نعم|اه|أه|تمام)/.test(
      q,
    );
  if (show && !secret && !/threat/.test(q)) {
    const sb = showBook(cur, /start|first moves|beginning|البداية/.test(q) || !bookLine(1).length);
    if (sb) return sb;
  }
  if (/\bplan|idea|goal|what now|what am i trying|what (do|should) i (do|play)|خطة|شو (بلعب|اعمل|أعمل)/.test(q)) {
    if (c.look && c.hidden) return { text: c.look, exact: true };
    if (cur.op)
      return {
        text: cur.op.intro + (n && !c.hidden && n.mine ? ` Your next step is **${moveLabel(ply, n.san)}**: ${n.why}` : ''),
        arrows: n && !c.hidden && n.mine ? arrow(n.san) : null,
      };
    if (c.idea) return { text: c.idea };
  }
  if (/next|answer me|will (he|they|she|white|black)|reply|بعدين|الجاي/.test(q) && n && !c.hidden)
    return {
      text: `${(n.mine ? 'You play **' : `${turn === 'w' ? 'White' : 'Black'} usually plays **`) + moveLabel(ply, n.san)}**. ${n.why || ''}`,
      arrows: arrow(n.san, n.mine ? 'green' : 'blue'),
    };
  if (/understand|confus|explain|again|مش فاهم|ما فهمت|اشرح/.test(q) && !secret && (c.prev || n))
    return {
      text:
        (c.prev && c.prev.why ? `**${moveLabel(ply - 1, c.prev.san)}**: ${c.prev.why} ` : '') +
        (n && n.why ? `${n.mine ? 'Now you play' : 'Now they play'} **${moveLabel(ply, n.san)}**: ${n.why}` : ''),
      arrows: n ? arrow(n.san, n.mine ? 'green' : 'blue') : null,
    };
  if (/why|ليش|لماذا/.test(q) && c.prev && c.prev.why && !/not/.test(q))
    return { text: `**${moveLabel(ply - 1, c.prev.san)}**: ${c.prev.why}` };
  if (!C.legal(cur.pos).length)
    return { text: C.inCheck(cur.pos) ? 'It is checkmate. The game is over.' : 'No legal moves: it is a draw.', exact: true };
  const evalQ =
    !/every game|all my games|always|all the time/.test(q) &&
    /better|winning|losing|who('s| is) (ahead|better|winning)|score|eval|good for (me|him|white|black)|in trouble|am i (ok|fine|good|lost)|best move|strong player|مين (أحسن|احسن)|أحسن نقلة/.test(
      q,
    );
  if (secret && evalQ) return { text: 'Find the move first, then I tell you. Do you want a hint? Ask me for one.', exact: true };
  if (!c.hidden && !secret && evalQ)
    return engine()
      .run(cur.pos, 1200, { multipv: 1 })
      .then(r => {
        const b = r.moves[0],
          m = C.legal(cur.pos).filter(l => l.from === b.from && l.to === b.to)[0],
          sc = turn === my ? b.score : -b.score,
          w = words(sc),
          san = C.san(cur.pos, m);
        const t = `${w.charAt(0).toUpperCase() + w.slice(1)}. ${turn === my ? 'The best move now is **' : 'Their best move now is **'}${moveLabel(ply, san)}**. ${why1(cur.pos, m, r.moves)}`;
        return {
          text: t,
          arrows: evalQ ? [{ from: C.name(m.from), to: C.name(m.to), color: turn === my ? 'green' : 'red' }] : null,
          loose: !evalQ,
        };
      });
  return {
    text: 'I can answer questions about moves. Write a move, like “why not Nc3?”, and I check it with Stockfish. Or ask “what is the plan?”, “what are the threats?”, “show me the line” or “who is better?”.',
    loose: true,
  };
}
// The AI may name only moves and squares that are in the checked facts, and must keep the verdict of the checked answer.
/** The AI may name only moves and squares that are in the checked facts, and must keep the verdict of the checked answer. */
export function faithful(out: string, facts: string, src: string, arabic: boolean) {
  const squares = new Set(facts.match(/[a-h][1-8]/g)),
    moves = new Set((facts.match(MOVES) || []).map(m => m.replace('x', '')));
  const bad =
    (out.match(MOVES) || []).some(m => !moves.has(m.replace('x', ''))) || (out.match(/[a-h][1-8]/g) || []).some(q => !squares.has(q));
  if (bad || out.length < 12) return false;
  if (arabic) return ARABIC.test(out) && (!/is a mistake/.test(src) || /خطأ|غلط|سيئ|تخسر|ضعيف|ليست جيدة|مش منيح/.test(out));
  return (
    (!/is a mistake/.test(src) || /mistake|bad|lose|wrong|not (a )?good|weak|cost/i.test(out)) &&
    (!/about equal/.test(src) || /equal|even|same|balance|nobody/i.test(out)) &&
    (!/cannot|not now|not a legal/.test(src) || /can.?t|cannot|not|n.t\b/i.test(out))
  );
}
const RULES =
  'You are the chess coach inside Tempo, a site where a student learns chess openings move by move. ' +
  'Teach like a kind, clear human coach. Use short, simple sentences: the student may not be a native English speaker. Answer in the language the student writes in. ' +
  'Keep answers short: 2 to 6 sentences, then offer to show more. No headings, lists only when they really help, **bold** for moves is fine. Write moves in normal chess notation (SAN) with move numbers, like 9…Bf5 or 10.exf5.\n' +
  'Be correct. Before you say a line wins or loses something, check it with the check_line tool (it runs Stockfish; its evaluation is from the side to move, +1.0 is about a pawn). Trust Stockfish over your own feeling about a position. Only use legal moves. ' +
  'When a line explains the point, play it on the student\'s board with show_line (at most 8 moves), and talk about what they will see. Both show_line and check_line can also start from an EARLIER move of the game: set instead_of to the move you want to replace, written as in the move list ("5. Nc3" for White\'s 5th move, "5… Nf6" for Black\'s), then give the other line from there. So for "what if he played 5.e5 instead of 5.Nc3?", use instead_of "5. Nc3" and moves ["e5", …]. Never say you cannot go back: you can. Use draw_arrows to point at a threat, a weak square or a plan. ' +
  'When the student asks "why not X?": check X, find the opponent\'s best answer, and explain what goes wrong (a piece is lost, the king gets unsafe, a key square or pawn is lost, time is wasted, the plan stops working). Show it on the board. If X is also good, say so honestly and say why the lesson prefers its move. ' +
  "The lesson reasons you are given are part of the site's repertoire: build on them. In a quiz or drill, do not give away the hidden answer unless the student asks for it directly.";
export function rules(persona: string) {
  const p = persona;
  return (
    RULES +
    (p ? `\nYour character: ${p} Stay in character, but never let it make you less correct.` : '') +
    (isArabic
      ? '\nThe student uses the site in Arabic. Answer in simple Arabic, unless they write in another language. Keep moves and squares in Latin letters. Words: king ملك, queen وزير, rook قلعة, bishop فيل, knight حصان, pawn بيدق, check كش, castling تبييت.'
      : '')
  );
}

// where a line starts: the current position, or the position before an earlier move ("5. Nc3", "5… Nf6", or a ply count)
export function base(input: { instead_of?: unknown; from_ply?: unknown }) {
  const cur = current();
  const sans = ctx.sans || [];
  let ply = sans.length;
  let note = null;
  if (input.instead_of != null && String(input.instead_of).trim()) {
    const t = String(input.instead_of).trim(),
      m = t.match(/^(\d+)\s*(\.\.\.|…|\.)?\s*(\S*)/);
    if (!m) return { error: 'Write instead_of like "5. Nc3" or "5… Nf6".' };
    const n = +m[1],
      black = m[2] === '...' || m[2] === '…';
    ply = (n - 1) * 2 + (black ? 1 : 0);
    if (!m[2] && m[3]) {
      // "5 Nc3": work out the side from the move itself
      const w = strip(m[3]);
      if (sans[ply] && strip(sans[ply]) !== w && sans[ply + 1] && strip(sans[ply + 1]) === w) ply++;
    }
    if (m[3] && strip(sans[ply] || '') !== strip(m[3])) {
      // wrong number but a real move: use the move with that name nearest to it
      let best = -1;
      sans.forEach((x, k) => {
        if (strip(x) === strip(m[3]) && (best < 0 || Math.abs(k - ply) < Math.abs(best - ply))) best = k;
      });
      if (best >= 0) {
        note = `Used ${moveLabel(best, sans[best])} (the move numbers were off).`;
        ply = best;
      } else if (sans[ply]) note = `At that point the game has ${moveLabel(ply, sans[ply])}, not ${m[3]}; the line starts before it.`;
    }
    if (ply > sans.length)
      return {
        error: `The game so far ends with ${sans.length ? moveLabel(sans.length - 1, sans[sans.length - 1]) : 'no moves'}, so it cannot start at ${t}. Moves so far: ${sans.map((x, k) => moveLabel(k, x)).join(' ')}`,
      };
  } else if (input.from_ply != null) {
    ply = Math.max(0, Math.min(sans.length, Math.floor(+input.from_ply) || 0));
  }
  const b = ply === sans.length ? { pos: cur.pos } : play(sans.slice(0, ply), ctx.startPos);
  return { pos: b.pos, ply, note, replaced: ply < sans.length ? moveLabel(ply, sans[ply]) : null };
}
export const FROM = {
  instead_of: {
    type: 'string',
    description:
      'Optional. Start from an earlier point: the game move to replace, written like "5. Nc3" (White\'s 5th move) or "5… Nf6" (Black\'s 5th). Leave it out to start from the current position.',
  },
};
