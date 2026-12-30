/* The coach you can talk to: the chat, the lines the coach plays on your board, and the AI behind the words.
   On the public site the AI runs on our own server (src/worker); in the copy inside Claude it runs on the viewer's plan.
   React reads this store with useCoachChat(). */
import type { CoachRequest } from '../shared/coach';
import * as brain from './brain';
import { currentCoach, setMood } from './buddy';
import * as C from './chess';
import {
  ARABIC,
  arabicOf,
  base,
  current,
  engine,
  engineName,
  faithful,
  FROM,
  look,
  MOVES,
  moveLabel,
  play,
  rules,
  SAN,
  setSituation,
  type Answer,
  type CoachContext,
  type PlayedMove,
  type ShownLine,
} from './coachAnswers';
import { fen } from './engine';
import { isArabic, t as translate } from './i18n';
import { PIECE_NAME } from '../lib/chessText';
import type { Move, Position } from './types';

export type { CoachContext } from './coachAnswers';
interface Turn {
  role: 'user' | 'assistant';
  content: string;
  /** the question as it was asked, in English */ q?: string;
  full?: string;
  situation?: string;
}
interface Frame {
  pos: Position;
  last: Move | null;
  san?: string;
}
export interface BoardArrow extends Move {
  kind: 'move' | 'good' | 'bad';
}
export interface Demo {
  frames: Frame[];
  i: number;
  title: string;
  ply: number;
  arrows: BoardArrow[];
}
export interface CoachState {
  history: Turn[];
  busy: boolean;
  /** what the AI has written so far, or '' while it thinks */ live: string | null;
  open: boolean;
  demo: Demo | null;
  arrows: BoardArrow[];
  context: CoachContext | null;
  /** where the questions about this position start */ mark: number;
}

const empty = { history: [], busy: false, live: null, open: false, demo: null, arrows: [], mark: 0 };
let state: CoachState = { ...empty, context: null };
const listeners = new Set<() => void>();
export const subscribeCoach = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
export const getCoach = () => state;
function set(next: Partial<CoachState>) {
  state = { ...state, ...next };
  listeners.forEach(f => f());
}

// ---------- What the screens tell the coach ----------
const positionKey = (c: CoachContext | null) => (c ? c.sans.join(' ') + (c.startPos ? fen(c.startPos) : '') : '');
/** Every screen with a board calls this when its board changes. */
export function setContext(context: CoachContext) {
  const old = state.context,
    fresh = !old || old.op !== context.op || old.mode !== context.mode,
    moved = positionKey(old) !== positionKey(context);
  if (moved) told = null;
  if (fresh) {
    abort?.abort();
    stopDemo();
    set({ ...empty, context });
  } else set({ context, ...(moved ? { mark: state.history.length, arrows: [] } : {}) });
}
export function leaveBoard() {
  abort?.abort();
  clearTimeout(demoTimer);
  set({ ...empty, context: null });
}
const situate = () => {
  const asked = state.history.slice(state.mark).filter(x => x.role === 'user' && /hint|تلميح|ساعدني/i.test((x.q || '') + x.content)).length;
  setSituation(state.context!, asked);
};

// ---------- Lines on the board ----------
let demoTimer: ReturnType<typeof setTimeout> | undefined;
function startDemo(line: ShownLine) {
  clearTimeout(demoTimer);
  set({
    demo: {
      frames: [{ pos: line.pos, last: null }, ...line.moves.map(m => ({ pos: C.apply(m.before, m.m), last: m.m, san: m.san }))],
      i: 0,
      title: line.title,
      ply: line.ply,
      arrows: [],
    },
  });
  const step = () => {
    const d = state.demo;
    if (!d || d.i >= d.frames.length - 1) return;
    set({ demo: { ...d, i: d.i + 1 } });
    demoTimer = setTimeout(step, 1000);
  };
  demoTimer = setTimeout(step, 700);
}
export function stopDemo() {
  clearTimeout(demoTimer);
  if (state.demo) set({ demo: null });
}
export function goTo(i: number) {
  clearTimeout(demoTimer);
  const d = state.demo;
  if (d) set({ demo: { ...d, i: Math.max(0, Math.min(d.frames.length - 1, i)) } });
}
export function replay() {
  const d = state.demo;
  if (!d) return;
  startDemo({
    pos: d.frames[0].pos,
    title: d.title,
    ply: d.ply,
    moves: d.frames.slice(1).map((f, k): PlayedMove => ({ m: f.last!, san: f.san!, before: d.frames[k].pos })),
  });
  set({ demo: { ...state.demo!, arrows: d.arrows } });
}
const KIND = { green: 'good', red: 'bad', blue: 'move' } as const;
function drawArrows(list: { from: string; to: string; color?: string }[]) {
  const arrows = list
    .slice(0, 6)
    .filter(a => /^[a-h][1-8]$/.test(a.from) && /^[a-h][1-8]$/.test(a.to))
    .map((a): BoardArrow => ({ from: C.sq(a.from), to: C.sq(a.to), kind: KIND[a.color as keyof typeof KIND] || 'move' }));
  set(state.demo ? { demo: { ...state.demo, arrows } } : { arrows });
  return arrows.length;
}
function show(a: Answer) {
  if (a.show) startDemo(a.show);
  if (a.arrows) drawArrows(a.arrows);
}

// ---------- The chat ----------
export function setOpen(on: boolean) {
  const open = on && (state.history.length > 0 || state.busy);
  if (open !== state.open) set({ open });
}
/** Something new happened on the board: show that, not the chat. */
export function news() {
  if (!state.busy) setOpen(false);
}
export function clear() {
  abort?.abort();
  stopDemo();
  set({ history: [], mark: 0, open: false, arrows: [] });
}

/** The questions that fit this moment. */
export function quickQuestions({ context: c, history, mark }: CoachState): string[] {
  if (!c) return [];
  const asked = history
      .slice(mark)
      .filter(x => x.role === 'user')
      .map(x => x.q || x.content),
    fresh = (x: string) => !asked.includes(x),
    list: string[] = [];
  if (c.next && c.hidden) {
    list.push(c.look ? 'What do I look for?' : 'What is the plan?');
    if (c.prev) list.push(`Why did they play ${c.prev.san}?`);
    list.push(asked.some(x => /hint/i.test(x)) ? 'Another hint' : 'Give me a hint', 'Show the answer');
    return list.filter(x => fresh(x) || x === 'Another hint');
  }
  if (c.look) return ['Why does this work?', 'Who is better now?'].filter(fresh);
  if (c.next?.mine) list.push(`Why is ${c.next.san} the move here?`);
  list.push('What is the plan?');
  if (c.next && !c.next.mine) list.push('What comes next?');
  if (!c.next) list.push('Who is better here?');
  list.push('Why not another move?');
  if (c.prev) list.push(`Why did they play ${c.prev.san}?`);
  list.push('What are the threats?');
  return list.filter(x => fresh(x) || x.startsWith('Why not')).slice(0, 4);
}

export async function ask(question: string) {
  const text = question.trim();
  if (!text || state.busy) return;
  const context = state.context,
    history = state.history,
    said = isArabic ? translate(text) : text;
  if (!context) {
    return set({
      history: [
        ...history,
        { role: 'user', content: said },
        { role: 'assistant', content: 'Open a lesson, a quiz or any board first, and then ask me about the position.' },
      ],
    });
  }
  stopDemo();
  if (claude) return askClaude(text, said);
  set({ history: [...history, { role: 'user', content: said, q: text }], busy: true, live: '', open: true });
  setMood('think');
  situate();
  let found: Answer;
  try {
    found = await look(text);
  } catch {
    found = { text: 'I could not check that. Try again.', exact: true };
  }
  // the student may have moved on while we were looking
  const here = context.op + context.mode + positionKey(context);
  const still = () =>
    !!state.context && state.context.op + state.context.mode + positionKey(state.context) === here && state.history.length > 0;
  let reply: string;
  if (brain.ready()) {
    const b = await speak(text, found);
    if (still() && !b.shown) show(b);
    reply = b.text;
  } else {
    if (!found.loose && !found.exact) told = found.text;
    if (still()) show(found);
    reply = await plainly(found.text, isArabic || ARABIC.test(text));
  }
  setMood('happy');
  set({ busy: false, live: null, history: state.history.length ? [...state.history, { role: 'assistant', content: reply }] : [] });
}

// ---------- The AI on our server ----------
// look() finds the true answer; the AI says it as the coach would, understands free questions, and makes small talk.
// It never judges a position: what it says is checked against the facts before the student sees it.
const EASY =
  /like i.?(a)?m (a |an )?(\d+|five|six|seven|eight|nine|ten|kid|child|baby|beginner|new|stupid|dumb)|for (a )?(kid|child|beginner)|\beasier\b|\bsimpl(er|y|e words)\b|\btoo (hard|long|complicated)|\bshorter\b|بشكل ابسط|ببساطة|أبسط|ابسط|أسهل|اسهل/i;
const HERE = 'I am here for this opening. Ask me about a move, the plan, the threats, or who is better.';
/** The last checked answer: what "I did not understand" is about. */
let told: string | null = null;

const tidy = (s: string) =>
  s
    .replace(/<think>[\s\S]*?(<\/think>|$)/g, '')
    .replace(/^\s*#+\s*/gm, '')
    .replace(/^\s*[-*•]\s+/gm, '')
    .trim();
const run = async (request: CoachRequest) => tidy(await brain.run(request));
const plainly = (text: string, arabic: boolean) => (arabic ? arabicOf(text) : Promise.resolve(text));
const again = async (): Promise<Answer> => (told ? { text: told } : look('explain'));

async function understand(text: string): Promise<Answer> {
  const kind = ((await run({ job: 'kind', text })).match(/PLAN|THREAT|WHO|LINE|LAST|NEXT|SIMPLE|TALK/) || ['TALK'])[0],
    c = state.context!;
  if (kind === 'TALK') return { text: '', talk: true };
  if (kind === 'SIMPLE') return { ...(await again()), easy: true };
  const question: Record<string, string> = {
    PLAN: 'what is the plan',
    THREAT: 'what are the threats',
    WHO: c.hidden ? 'what is the plan' : 'who is better',
    LINE: 'show me the line',
    LAST: 'why did they play that',
    NEXT: c.hidden ? 'give me a hint' : c.next ? 'what comes next' : 'what is the best move',
  };
  return look(question[kind]);
}
/** What was said before, in the language of this question. */
function past() {
  const h = state.history,
    ar = ARABIC.test(h[h.length - 1]?.content || '') || isArabic;
  return h
    .slice(0, -1)
    .slice(-4)
    .filter(x => ARABIC.test(x.content) === ar)
    .map(x => ({ role: x.role, content: x.content.slice(0, 300) }));
}
/** What the AI may know: the checked answer and the notes of the lesson around it. In a quiz never the hidden move. */
function knownFacts(a: Answer) {
  const c = state.context!,
    { op } = current();
  return [
    a.text,
    c.prev?.why && `Last move: ${c.prev.san}. ${c.prev.why}`,
    c.next &&
      !c.hidden &&
      `${c.next.mine ? 'The lesson move for the student now: ' : 'The usual next move of the opponent: '}${c.next.san}. ${c.next.why || ''}`,
    op?.intro && `About the opening: ${op.intro}`,
  ]
    .filter(Boolean)
    .join('\n');
}
/** The answer in the coach's own words. If the AI adds a move or changes the verdict twice: the checked answer itself. */
async function inOwnWords(text: string, a: Answer, arabic: boolean, easy: boolean) {
  const cur = current(),
    facts = knownFacts(a),
    line = cur.moves.map((m, i) => moveLabel(i, m.san)).join(' ');
  const request: CoachRequest = {
    job: 'answer',
    text,
    facts,
    coach: currentCoach().id,
    opening: cur.opName,
    line,
    side: cur.side === 'black' ? 'Black' : 'White',
    arabic,
    easy,
    hidden: !!state.context?.hidden,
    past: past(),
  };
  try {
    for (let tries = 0; tries < 2; tries++) {
      const out = await run(request);
      if (faithful(out, `${facts} ${line}`, a.text, arabic)) return out;
    }
  } catch {
    /* the server is busy: the checked answer */
  }
  return plainly(a.text, arabic);
}
async function smallTalk(text: string) {
  const cur = current(),
    arabic = ARABIC.test(text) || isArabic;
  const out = await run({
    job: 'talk',
    text,
    coach: currentCoach().id,
    opening: cur.opName,
    about: cur.op?.intro || '',
    arabic,
    past: past(),
  });
  return out && !out.match(MOVES) ? out : plainly(HERE, arabic);
}
async function speak(text: string, a: Answer): Promise<Answer & { shown?: boolean }> {
  const arabic = ARABIC.test(text) || isArabic || (currentCoach().id === 'karim' && !/[a-z]{3}/i.test(text.replace(SAN, ''))),
    easy = EASY.test(text);
  try {
    const b = !a.loose ? a : easy && told ? await again() : await understand(text);
    if (b.talk) return { text: await smallTalk(text) };
    if (b.exact) return { ...b, text: await plainly(b.text, arabic) }; // a hint, or a rule of the game: word for word
    if (!b.loose) told = b.text;
    show(b); // the board shows it at once, the words follow
    return { ...b, text: await inOwnWords(text, b, arabic, easy || !!b.easy), shown: true };
  } catch {
    return { ...a, text: await plainly(a.text, arabic) };
  }
}

// ---------- The copy inside Claude ----------
interface ClaudeResult {
  text?: string;
}
type Sample = (input: { role: string; content: string }[], options: Record<string, unknown>) => Promise<ClaudeResult>;
let claude: Sample | null = null,
  abort: AbortController | null = null;
if (brain.inClaude) {
  const host = (window as unknown as { claude: { use?: (what: string) => Promise<Sample | null> } }).claude;
  host
    .use?.('sample')
    .then(s => {
      if (s) {
        claude = s;
        document.documentElement.classList.add('cc-ready');
        set({});
      }
    })
    .catch(() => {});
}
const evalText = (score: number, turn: string) => {
  const side = turn === 'w' ? 'White' : 'Black';
  return Math.abs(score) > 90000
    ? `${score > 0 ? 'mate for' : 'mate against'} ${side}`
    : `${score >= 0 ? '+' : ''}${(score / 100).toFixed(1)} for ${side}`;
};
async function topMoves(pos: Position, ms: number, n = 3) {
  const r = await engine().run(pos, ms, { multipv: n }),
    legal = C.legal(pos);
  return r.moves.slice(0, n).map(x => {
    const m = legal.find(l => l.from === x.from && l.to === x.to),
      after = m && C.apply(pos, m);
    const reply = after && x.reply && C.legal(after).find(l => l.from === x.reply!.from && l.to === x.reply!.to);
    return {
      san: m ? C.san(pos, m) : '?',
      eval: evalText(x.score, pos.turn),
      reply: after && reply ? C.san(after, reply) : null,
      depth: r.depth,
    };
  });
}
function pieces(pos: Position) {
  const list = (white: boolean) =>
    pos.b
      .flatMap((p, i) =>
        p !== '.' && (p === p.toUpperCase()) === white ? [(p.toUpperCase() === 'P' ? '' : p.toUpperCase()) + C.name(i)] : [],
      )
      .join(' ');
  return `White: ${list(true)}\nBlack: ${list(false)}`;
}
const SCREEN: Record<CoachContext['mode'], string> = {
  lesson: 'a lesson that shows each move with its reason',
  quiz: 'a quiz: the student must find the move',
  explore: 'free exploring of every move',
  punish: 'punish-the-mistake practice',
  drill: 'a drill of positions the student got wrong before',
  play: 'playing on against the computer after the lesson',
  fix: "training on a mistake from the student's own game",
  puzzle:
    'a puzzle (a real position from a Lichess game): the student must find the best move. The move list starts from the puzzle position, not the start of the game',
};
async function describe() {
  const c = state.context!,
    cur = current(),
    pos = cur.pos,
    legal = C.legal(pos),
    turn = pos.turn === 'w' ? 'White' : 'Black';
  const out = [
    `Opening: ${cur.opName}. The student plays ${cur.side === 'black' ? 'Black' : 'White'}.`,
    `Screen: ${SCREEN[c.mode]}.`,
    `Moves so far: ${cur.moves.map((m, i) => moveLabel(i, m.san)).join(' ') || '(start position)'}`,
    `FEN: ${fen(pos).replace(/ 0 1$/, '')}`,
    pieces(pos),
    `${turn} to move.${legal.length ? ` Legal moves: ${legal.map(m => C.san(pos, m)).join(' ')}` : ' No legal moves: the game is over.'}`,
  ];
  if (c.prev) out.push(`Last move ${c.prev.san}, lesson reason: ${c.prev.why}`);
  if (c.next) {
    out.push(
      c.hidden
        ? `The answer the student must find (do NOT reveal it unless they ask for it straight out; give hints about the idea instead): ${c.next.san}. Reason: ${c.next.why}`
        : `Lesson move now${c.next.mine ? ' for the student' : ' for the opponent'}: ${c.next.san}. Reason: ${c.next.why}`,
    );
  }
  if (c.played) out.push(`In the student's real game they played ${c.played} here, which was a mistake.`);
  if (c.note) out.push(c.note);
  if (legal.length) {
    const top = await topMoves(pos, 1500);
    out.push(
      `${engineName()} (side to move, depth ${top[0]?.depth ?? '?'}): ${top.map(x => `${x.san} (${x.eval}${x.reply ? `, best reply ${x.reply}` : ''})`).join('; ')}`,
    );
  }
  return `${out.join('\n')}\n`;
}
const MOVE_LIST = { type: 'array', items: { type: 'string' } };
function tools() {
  return [
    {
      name: 'check_line',
      description:
        "Play moves from the current position, or from an earlier move with instead_of (SAN, may be empty) and run the site chess engine on the position that results. Returns the moves played, any capture, whether it is check or mate, and Stockfish's best moves with their evaluation (side to move) and best replies. Use it before claiming a line wins or loses material.",
      inputSchema: {
        type: 'object',
        properties: { moves: { ...MOVE_LIST, description: 'Moves in SAN from the start point, e.g. ["Bf5","exf5"]' }, ...FROM },
        required: ['moves'],
      },
      async execute(input: { moves?: string[]; instead_of?: string }) {
        const from = base(input);
        if (from.error !== undefined) return from;
        const r = play(input.moves || [], from.pos);
        if (r.bad) return { error: `Illegal move ${r.bad} at step ${r.at! + 1}.`, legal_moves_there: r.legal!.join(' ') };
        const over = !C.legal(r.pos).length;
        return {
          starts: from.replaced ? `instead of ${from.replaced}` : 'from the current position',
          note: from.note || undefined,
          line: r.moves.map((m, i) => moveLabel(from.ply + i, m.san)).join(' '),
          captures: r.moves
            .filter(m => m.before.b[m.m.to] !== '.')
            .map(m => `${m.san} takes a ${PIECE_NAME[m.before.b[m.m.to].toLowerCase()]}`),
          side_to_move: r.pos.turn === 'w' ? 'White' : 'Black',
          game_over: over ? (C.inCheck(r.pos) ? 'checkmate' : 'stalemate') : null,
          pieces: pieces(r.pos),
          best_moves: over ? [] : await topMoves(r.pos, 2000),
          engine: engineName(),
        };
      },
    },
    {
      name: 'show_line',
      description:
        "Play a line of moves on the student's board, one move at a time, starting from the current position or, with instead_of, from an earlier move of the game (to show what happens if a different move is played there). The student can step through it and then go back to their own position. Use it to show what happens.",
      inputSchema: {
        type: 'object',
        properties: {
          moves: { ...MOVE_LIST, description: 'Moves in SAN from the start point, at most 8.' },
          title: { type: 'string', description: 'A short name for the line, e.g. "What if 5.e5 instead of 5.Nc3"' },
          ...FROM,
        },
        required: ['moves'],
      },
      execute(input: { moves?: string[]; title?: string; instead_of?: string }) {
        const from = base(input);
        if (from.error !== undefined) return from;
        const r = play((input.moves || []).slice(0, 8), from.pos);
        if (r.bad)
          return { error: `Illegal move ${r.bad} at step ${r.at! + 1}. Nothing was shown.`, legal_moves_there: r.legal!.join(' ') };
        startDemo({
          pos: from.pos,
          moves: r.moves,
          title: input.title || (from.replaced ? `Instead of ${from.replaced}` : 'Coach line'),
          ply: from.ply,
        });
        return {
          shown: r.moves.map((m, i) => moveLabel(from.ply + i, m.san)).join(' '),
          starts: from.replaced ? `instead of ${from.replaced}` : 'from the current position',
          note: from.note || undefined,
        };
      },
    },
    {
      name: 'draw_arrows',
      description:
        "Draw arrows on the board as it is shown now (the student's position, or the end of a line you showed). Colours: green for a good move or plan, red for a threat or mistake, blue for an idea.",
      inputSchema: {
        type: 'object',
        properties: {
          arrows: {
            type: 'array',
            items: {
              type: 'object',
              properties: { from: { type: 'string' }, to: { type: 'string' }, color: { type: 'string', enum: ['green', 'red', 'blue'] } },
              required: ['from', 'to'],
            },
          },
        },
        required: ['arrows'],
      },
      execute: (input: { arrows?: { from: string; to: string; color?: string }[] }) => ({ drawn: drawArrows(input.arrows || []) }),
    },
  ];
}
async function askClaude(text: string, said: string) {
  const full = /^another hint$/i.test(text)
    ? 'Give me another hint, a bit more direct, but still not the answer.'
    : /^show the answer$/i.test(text)
      ? 'Show me the answer, please, and explain it.'
      : undefined;
  const turn: Turn = { role: 'user', content: full && !isArabic ? full : said, q: text, full, situation: '' };
  set({ history: [...state.history, turn], busy: true, live: '', open: true });
  setMood('think');
  situate();
  let reply: string;
  try {
    turn.situation = await describe().catch(() => '');
    const persona = rules(currentCoach().persona),
      turns = state.history.slice(-12);
    while (turns.length && turns[0].role !== 'user') turns.shift();
    const input = turns.map((x, i) => ({
      role: x.role,
      content:
        x.role === 'assistant'
          ? x.content
          : (i === 0 ? `${persona}\n\n` : '') +
            (i === turns.length - 1 ? `The board now:\n${x.situation}\nThe student asks: ` : '') +
            (x.full || x.content),
    }));
    abort = new AbortController();
    const res = await claude!(input, {
      tools: tools(),
      modelTier: 'default',
      cache: false,
      signal: abort.signal,
      onText: (x: ClaudeResult) => set({ live: x.text || '' }),
    });
    reply = res?.text || '…';
  } catch (error) {
    const e = error as { code?: string; name?: string; text?: string };
    const why =
      e.code === 'rate_limited'
        ? 'Claude is busy right now. Wait a minute and ask again.'
        : e.code === 'not_granted'
          ? 'The coach needs your permission to use Claude. Ask again and allow it.'
          : e.name === 'AbortError'
            ? 'Stopped.'
            : 'Something went wrong talking to Claude. Try again.';
    reply = (e.text ? `${e.text}\n\n` : '') + why;
  }
  abort = null;
  setMood('happy');
  set({ busy: false, live: null, history: state.history.length ? [...state.history, { role: 'assistant', content: reply }] : [] });
}
