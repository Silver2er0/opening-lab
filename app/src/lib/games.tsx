/* Words and small pictures shared by the My games screens. */
import { MiniBoard } from '../components/MiniBoard';
import * as C from '../core/chess';
import {
  fixes,
  HABITS,
  type FoundMistake,
  type GameRow,
  type HabitItem,
  type HabitKey,
  type Report,
  type Site,
  type Summary,
} from '../core/analyze';
import { opening } from '../core/levels';
import { findSan, label, PIECE_NAME, playSans, plural, splitSans } from './chessText';

export const SITE: Record<Site, string> = { lichess: 'Lichess', chesscom: 'Chess.com', file: 'your file' };
export const SPEED: Record<string, string> = {
  bullet: 'Bullet',
  blitz: 'Blitz',
  rapid: 'Rapid',
  classical: 'Classical and daily',
  unknown: 'No time control',
};
const TAG: Record<HabitKey, string> = {
  hang: 'Piece lost',
  free: 'Missed',
  mate: 'Mate',
  missedmate: 'Missed mate',
  other: 'Mistake',
  book: 'Opening',
  fast: 'Too fast',
  slip: 'Slipped',
  kingCentre: 'King',
  time: 'Clock',
};
export const Tag = ({ habit }: { habit: HabitKey }) => <span className={`mx-tag t-${HABITS[habit].tone}`}>{TAG[habit]}</span>;
export const habitTag = (k: string): [text: string, tone: string] => [
  TAG[k as HabitKey] || 'Practice',
  (HABITS[k as HabitKey] || HABITS.other).tone,
];

export const day = (t: number) => {
  const d = new Date(t),
    old = d.getFullYear() !== new Date().getFullYear();
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', ...(old ? { year: 'numeric' } : {}) });
};
export const gameName = (g: GameRow) => (g.book ? opening(g.book.op).name : g.opening.split(':')[0] || 'Unknown opening');
export const gameMeta = (g: GameRow) =>
  `${gameName(g)}, ${(SPEED[g.speed] || g.speed).toLowerCase()}, against ${g.opp}${g.oppR ? ` (${g.oppR})` : ''}`;
export const gameLink = (g: GameRow, ply?: number) =>
  g.url ? g.url + (/lichess\.org/.test(g.url) && ply != null ? `#${ply + 1}` : '') : '';
export const isFixed = (key: string) => !!fixes()[key]?.cleared;
const MAX_ITEMS = 10;

/** The position after the mistake, with the mistake in red and the better move in blue. */
export function MistakeBoard({ item: { m, g } }: { item: HabitItem }) {
  const before = playSans(splitSans(m.sans));
  if (!before) return null;
  const bad = findSan(before, m.played),
    good = m.best && m.best !== m.played ? findSan(before, m.best) : undefined,
    marks: Record<number, string> = {};
  if (good) marks[good.from] = marks[good.to] = 'm-good';
  if (bad) marks[bad.from] = marks[bad.to] = 'm-bad';
  return (
    <MiniBoard
      pos={bad ? C.apply(before, bad) : before}
      flipped={g.color === 'black'}
      marks={marks}
      label={`${gameName(g)}, move ${m.move}. You played ${m.played}${m.best ? `. Better was ${m.best}` : ''}`}
    />
  );
}
export function mistakeText(m: FoundMistake) {
  const what =
    m.cat === 'hang'
      ? `your ${PIECE_NAME[m.lost!]} could be taken${m.by === 'p' ? ' by a pawn' : ''}`
      : m.cat === 'free'
        ? `you could have won material with ${m.best}`
        : m.cat === 'mate'
          ? `${m.played} allowed checkmate`
          : m.cat === 'missedmate'
            ? `you had checkmate with ${m.best}`
            : `${m.played} was a big mistake, ${m.best} was better`;
  return `Move ${m.move}: ${what}${m.fast && m.spent != null ? `, after ${plural(Math.round(m.spent), 'second')} of thought` : ''}`;
}
/** A habit in one or two sentences, with an example from your games. */
export function habitText(k: HabitKey, S: Summary, example?: HabitItem) {
  const { count, cost: lost } = S.stat[k],
    cost = lost.length,
    m = example?.m;
  switch (k) {
    case 'hang':
      return `${plural(count, 'time')} in ${plural(S.n, 'game')}.${cost ? ` You lost ${cost} of those games.` : ''}${m?.reply ? ` Here, ${label(m.ply, m.played)} lets ${m.reply} take your ${PIECE_NAME[m.lost!]}.` : ''}`;
    case 'fast':
      return `${count} of your ${S.total} big mistakes took under 5 seconds, with time still on your clock.${m ? ` ${label(m.ply, m.played)} took ${plural(Math.max(1, Math.round(m.spent || 0)), 'second')}.` : ''}`;
    case 'slip':
      return `In ${plural(count, 'game')} you were clearly winning and did not win.${m ? ` Here, ${label(m.ply, m.played)} let it go.` : ''}`;
    case 'free':
      return `${plural(count, 'time')} your opponent left something unprotected and you did not take it.${m?.best ? ` Here, ${label(m.ply, m.best)} wins material.` : ''}`;
    case 'mate':
      return `${plural(count, 'time')} your move allowed checkmate.${cost ? ` It decided ${plural(cost, 'game')}.` : ''}`;
    case 'missedmate':
      return `${plural(count, 'time')} you had checkmate and played something else.`;
    case 'book':
      return `In ${plural(count, 'game')} you played a different move from your lesson.${m ? ` Here you played ${label(m.ply, m.played)}. Your lesson move is ${m.best}.` : ''}`;
    case 'kingCentre':
      return `In ${plural(count, 'game')} you had not castled by move 12.${cost ? ` You lost ${cost} of them.` : ''}`;
    case 'time':
      return `You lost ${plural(count, 'game')} on time.`;
    default:
      return `${plural(count, 'big mistake')} that fit no other pattern.`;
  }
}

// ---------- The seven-day plan ----------
export interface PlanDay {
  tag: string;
  title: string;
  note: string;
  href: string;
  mins: number;
}
const startOfDay = (t: number) => new Date(t).setHours(0, 0, 0, 0);
export const planToday = (rep: Report) => Math.max(0, Math.min(6, Math.round((startOfDay(Date.now()) - startOfDay(rep.at)) / 864e5)));
export const planHref = (d: PlanDay, i: number) => (d.href.startsWith('#fix-') ? `${d.href}-d${i + 1}` : d.href);
/** Seven days built from the report, worst habit first. */
export function planDays({ items, top, stat, openings }: Summary): PlanDay[] {
  const used = new Set<HabitKey>(),
    can = (k?: HabitKey) => !!k && HABITS[k].drill && items[k].length > 0;
  const drill = (k: HabitKey, slow = false): PlanDay => {
    const n = Math.min(MAX_ITEMS, items[k].length);
    used.add(k);
    return {
      tag: k,
      href: `#fix-${k}-0${slow ? '-slow' : ''}`,
      mins: Math.max(5, Math.round(n * 1.3)),
      title: slow
        ? `Slow down: ${plural(n, 'position')}${k === 'fast' ? ' where you moved too fast' : ' from your games'}`
        : `${HABITS[k].short}, ${plural(n, 'position')}`,
      note: slow
        ? 'The board waits 10 seconds before you can move. Use the time for the check.'
        : 'Each one is a moment from your own games.',
    };
  };
  const rest = (): PlanDay | null => {
    const k = [...top, ...(['hang', 'free', 'mate', 'missedmate', 'slip', 'book', 'other'] as const)].find(x => can(x) && !used.has(x));
    return k ? drill(k) : null;
  };
  const weakest = openings.filter(o => o.op).sort((a, b) => a.pts / a.games - b.pts / b.games);
  const line = (o: (typeof weakest)[number] | undefined, title: string, note: string, mins: number) =>
    o ? { tag: 'book', title: `${opening(o.op!).name}: ${title}`, note, href: `#levels-${o.op}`, mins } : rest();
  const review = (note: string): PlanDay => ({
    tag: 'review',
    title: 'Everything you have not fixed yet',
    note,
    href: '#fix-all-0',
    mins: 10,
  });
  const days = [
    can(top[0]) ? drill(top[0], top[0] === 'fast') : rest(),
    stat.fast.count >= 2 && !used.has('fast') && can('fast') ? drill('fast', true) : rest(),
    can('book') && !used.has('book')
      ? drill('book')
      : line(weakest[0], 'play the line again', 'Your lowest score of your lesson openings. Replay the lessons and take the quiz.', 15),
    rest(),
    review('The positions you got wrong this week come back.'),
    line(weakest[1], 'take the quiz', 'Your second-weakest opening from your lessons.', 12),
    { tag: 'check', title: 'Check the games you played this week', note: 'See which habits are fading.', href: '#games', mins: 5 },
  ];
  return days.map(d => d || review('Positions from your games come back until you get them right twice.'));
}
export const planDate = (rep: Report, i: number) => startOfDay(rep.at) + i * 864e5;
