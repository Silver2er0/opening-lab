/* What the coach says about the board. A screen describes what happened as cards; speech() picks the one that matters now
   and turns it into the white bubble. The other cards stay under it. Texts may hold **bold** moves. */
import type { ReactNode } from 'react';
import type { Color, Rating } from '../core/types';
import type { IconName } from '../data/icons';
import { RATING } from './chessText';

export interface Card {
  /** correct and done are green, wrong is red, also and tip are orange. */
  tone?: 'correct' | 'done' | 'wrong' | 'also' | 'tip';
  /** It is your turn: this card holds the task. */
  turn?: boolean;
  icon?: IconName;
  label?: string;
  top?: string;
  move?: string;
  chip?: Rating | string;
  chips?: ReactNode;
  tag?: string;
  why?: string[];
  hint?: string[];
  wait?: string;
  extra?: ReactNode;
}
export type Mark = 'ok' | 'bad' | 'tip' | 'w' | 'b' | 'wait';
export interface Speech {
  mark: Mark | null;
  title: string;
  tag: string;
  why: string[];
  foot: string;
  used: Set<Card>;
}
export type PlayMode = 'learn' | 'quiz' | 'review' | 'explore' | 'punish' | 'mix' | 'positions' | 'drill' | 'fix' | 'play' | 'puzzle';

const isMove = (t = '') => /^\d+\s*(\.|…)/.test(t);
const chipText = (c?: Rating | string) => (c ? RATING[c as Rating] || c : '');

export function speech(cards: Card[], mode: PlayMode, sideToMove: Color, waiting = '', hello = ''): Speech {
  const turn = cards.find(c => c.turn),
    others = cards.filter(c => !c.turn),
    used = new Set<Card>();
  let main = others[others.length - 1] || turn;
  const punishment = (c?: Card) => /punishment/i.test(c?.top || '');
  if (turn && (mode === 'explore' || punishment(turn) || (mode === 'punish' && turn.why?.length))) main = turn;
  if (!main) return { mark: waiting ? 'wait' : null, title: waiting || hello, tag: '', why: [], foot: '', used };

  let mark: Mark | null =
    main.label?.startsWith('Checking ') || (main.wait && !main.why?.length && !main.move)
      ? 'wait'
      : main.tone === 'wrong' && !main.turn
        ? 'bad'
        : main.tone === 'correct' || main.tone === 'done'
          ? 'ok'
          : main.tone === 'also' || main.tone === 'tip'
            ? 'tip'
            : null;
  const why = [...(main.why || [])],
    chip = chipText(main.chip),
    top = main.top || '';
  let title: string,
    tag = '',
    foot = '';
  if (main.label) {
    title = main.label;
    if (main.move) why.unshift(`**${main.move}**`);
  } else if (isMove(main.move)) {
    title = main.move!;
    tag = top === 'You played' ? chip : top + (chip && !/^(Best move|Good|Only move|Engine)/.test(chip) ? `, ${chip.toLowerCase()}` : '');
  } else {
    title = top || main.move || '';
    if (main.move && top) why.unshift(main.move);
  }
  if (main.tag) tag = main.tag;
  if (tag === 'Your move' && !mark) foot = 'Follow the arrow.';
  if (main.wait && mark !== 'wait') foot = main.wait;
  if (main.turn && main.hint?.length && !foot) foot = main.hint[0];
  if (mode === 'punish' && main === turn && main.why?.length && !punishment(main)) {
    mark = 'bad';
    title = 'Not that one';
  }
  if (punishment(main) && !mark) mark = 'tip';
  if (turn && main !== turn) {
    if (mode === 'learn')
      foot =
        mark === 'bad' || mark === 'tip' || mark === 'wait'
          ? ''
          : `${/mistake/i.test(turn.top || '') ? 'Play the mistake to see the trap: ' : 'Your move: '}${turn.move}. Follow the arrow.`;
    else if (mark !== 'wait') foot = [turn.move || (turn.why?.[0] || turn.top || '').replace(/\*\*/g, ''), ...(turn.hint || [])].join(' ');
    used.add(turn);
  }
  used.add(main);
  mark ??= main.turn || !/played/.test(top + (main.label || '')) ? sideToMove : sideToMove === 'w' ? 'b' : 'w';
  return { mark, title, tag, why, foot, used };
}
