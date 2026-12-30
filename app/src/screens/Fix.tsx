/* Training on positions from your own games. spec: <habit>-<start>[-slow][-d<day of the plan>] */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Icon } from '../components/Icon';
import { PlayScreen } from '../components/PlayScreen';
import { fixAnswer, HABITS, latest, planDone, summary, type HabitItem, type HabitKey, type Report } from '../core/analyze';
import * as C from '../core/chess';
import type { Move } from '../core/types';
import { useDelay } from '../hooks/useTimers';
import { findSan, label, PIECE_NAME, plainSan, playSans, plural, sameMove, splitSans } from '../lib/chessText';
import { gameLink, gameName, isFixed } from '../lib/games';
import type { Card } from '../lib/speech';

function readSpec(rep: Report, [, key, from, slow, day]: RegExpExecArray) {
  const { items, top } = summary(rep);
  let list: HabitItem[];
  if (key === 'all') {
    const seen = new Map<string, HabitItem>();
    [...top, ...(Object.keys(HABITS) as HabitKey[])].forEach(k =>
      items[k].forEach(x => {
        if (!isFixed(x.key) && !seen.has(x.key)) seen.set(x.key, x);
      }),
    );
    list = [...seen.values()];
  } else {
    const all = items[key as HabitKey] || [],
      open = all.filter(x => !isFixed(x.key));
    list = +from > 0 ? [...all.slice(+from), ...all.slice(0, +from)] : open.length ? open : all;
  }
  return {
    key,
    slow: !!slow,
    day: day ? +day : null,
    back: day || key === 'all' ? '#plan' : `#habit-${key}`,
    list: list.filter(x => playSans(splitSans(x.m.sans))).slice(0, 10),
  };
}
export function Fix({ spec }: { spec: string }) {
  const [rep] = useState(latest),
    match = /^([a-zA-Z]+)-(\d+)(-slow)?(?:-d(\d))?$/.exec(spec),
    [set] = useState(() => (rep && match ? readSpec(rep, match) : null));
  const [i, setI] = useState(0),
    [score, setScore] = useState({ right: 0, done: 0 });
  useEffect(() => {
    if (!set) location.hash = rep ? '#report' : '#games';
  }, [set, rep]);
  const finished = !!set && score.done >= set.list.length;
  useEffect(() => {
    if (finished && rep && set?.day) planDone(rep, set.day);
  }, [finished, rep, set]);
  if (!set) return null;
  const { list, back, key, slow } = set;
  if (!list.length) {
    return (
      <div className="wrap mx">
        <div className="crumb">
          <a href={back}>
            <Icon name="back" />
            Back
          </a>
        </div>
        <div className="box mx-sec">
          <h1 className="mx-h1">Nothing left to fix here</h1>
          <p className="sub">You found a good move twice in a row in every position. Check new games to find the next habit.</p>
          <a className="btn btn-go" href="#games">
            Check new games
          </a>
        </div>
      </div>
    );
  }
  return (
    <FixPosition
      key={i}
      item={list[i]}
      habit={key}
      slow={slow}
      back={{ href: back, label: key === 'all' ? 'Positions to fix' : HABITS[key as HabitKey].short }}
      score={score}
      note={`Position ${i + 1} of ${list.length}`}
      percent={done => (100 * (i + (done ? 1 : 0))) / list.length}
      onAnswer={ok => setScore(s => ({ right: s.right + (ok ? 1 : 0), done: s.done + 1 }))}
      next={
        i < list.length - 1 ? (
          <button className="btn btn-go grow" type="button" autoFocus onClick={() => setI(i + 1)}>
            Next position
            <Icon name="next" />
          </button>
        ) : (
          <a className="btn btn-go grow" href={back}>{`Finish: ${score.right} of ${score.done} right`}</a>
        )
      }
    />
  );
}
interface PositionProps {
  item: HabitItem;
  habit: string;
  slow: boolean;
  back: { href: string; label: string };
  score: { right: number; done: number };
  note: string;
  percent: (done: boolean) => number;
  onAnswer: (ok: boolean) => void;
  next: ReactNode;
}
function FixPosition({ item: { m, g, key }, habit, slow, back, score, note, percent, onAnswer, next }: PositionProps) {
  const sans = splitSans(m.sans),
    { pos, last, best } = useMemo(() => {
      const p = playSans(splitSans(m.sans))!,
        list = splitSans(m.sans),
        before = list.length ? playSans(list.slice(0, -1)) : null;
      return {
        pos: p,
        last: before ? findSan(before, list[list.length - 1]) || null : null,
        best: m.best ? findSan(p, m.best) : undefined,
      };
    }, [m]);
  const [state, setState] = useState<{ ok: boolean; move: Move; san: string; cleared: boolean } | null>(null),
    [left, setLeft] = useState(slow ? 10 : 0),
    waiting = !state && left > 0;
  useDelay(() => setLeft(left - 1), waiting ? 1000 : null, [left]);
  function onMove(from: number, to: number) {
    const move = { from, to },
      san = C.san(pos, move),
      ok = m.goods.some(x => plainSan(x) === plainSan(san)),
      r = fixAnswer(key, ok);
    onAnswer(ok);
    setState({ ok, move, san, cleared: ok && !!r.cleared && r.streak === 2 });
  }
  const mine = HABITS[habit as HabitKey]?.prompt || HABITS[m.cat].prompt || HABITS.other.prompt!,
    link = gameLink(g, m.ply);
  const story = `In the game you played ${label(m.ply, m.played)}${m.cat === 'hang' && m.reply ? `, and ${m.reply} took your ${PIECE_NAME[m.lost!]}.` : m.cat === 'mate' ? ', which allowed checkmate.' : m.reply ? `, and your opponent answered ${m.reply}.` : '.'}`;
  const card: Card = !state
    ? {
        turn: true,
        top: `${g.color === 'white' ? 'White' : 'Black'} to move, as in your game against ${g.opp}`,
        move: mine,
        why: [
          waiting
            ? `Look first. What can be taken? What does your opponent threaten? You can move in ${plural(left, 'second')}.`
            : m.cat === 'book'
              ? 'This is the position where you left your lesson.'
              : 'This is the position where you went wrong.',
        ],
      }
    : state.ok
      ? {
          tone: 'correct',
          icon: 'check',
          label: state.cleared ? 'Right twice in a row: fixed' : 'Good move',
          move: label(m.ply, state.san),
          why: [
            `${m.best && plainSan(state.san) !== plainSan(m.best) ? `${m.best} is the top move, and yours works too. ` : ''}${m.cat === 'book' ? m.why || 'That is your lesson move.' : story}`,
          ],
        }
      : {
          tone: 'wrong',
          icon: 'x',
          label: plainSan(state.san) === plainSan(m.played) ? 'That is the move from your game' : `Not this one: ${state.san}`,
          why: [
            `The move here is **${label(m.ply, m.best || '')}**. ${m.cat === 'book' ? m.why || 'It is the move from your lesson.' : story}`,
          ],
        };
  return (
    <PlayScreen
      mode="fix"
      back={back}
      title={`${gameName(g)}, move ${m.move}`}
      startFlipped={g.color === 'black'}
      shake={state && !state.ok ? 1 : 0}
      cards={[card]}
      sans={sans}
      note={note}
      score={{ num: score.right, sub: `of ${score.done} right`, percent: percent(!!state) }}
      cover={
        waiting ? (
          <div className="mx-wait">
            <span>{left}</span>
            <small>Look first</small>
          </div>
        ) : null
      }
      board={{
        pos: state?.ok ? C.apply(pos, state.move) : pos,
        last: state?.ok ? state.move : last,
        interactive: !state && !waiting,
        onMove,
        arrows:
          state && !state.ok
            ? [
                ...(best ? [{ from: best.from, to: best.to, kind: 'good' as const }] : []),
                ...(best && sameMove(best, state.move) ? [] : [{ ...state.move, kind: 'bad' as const }]),
              ]
            : [],
      }}
      mark={state ? { sq: state.move.to, ok: state.ok } : null}
      context={{
        mode: 'fix',
        op: g.book?.op,
        openingName: gameName(g),
        userColor: g.color,
        sans: state?.ok ? [...sans, state.san] : sans,
        hidden: !state,
        played: m.played,
        next:
          state?.ok || !m.best
            ? null
            : { san: m.best, why: `${m.why || ''}${m.goods.length > 1 ? ` Other good moves: ${m.goods.join(', ')}.` : ''}`, mine: true },
      }}
      actions={
        state && (
          <>
            {next}
            {link && (
              <a className="btn" href={link} target="_blank" rel="noopener">
                Open the game
              </a>
            )}
          </>
        )
      }
    />
  );
}
