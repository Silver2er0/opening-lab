/* Puzzles: the three types, the ten levels of a type, and the puzzle itself. The puzzle file is big, so it loads with this screen. */
import { Fragment, useEffect, useState } from 'react';
import { Hello } from '../components/Hello';
import { Icon } from '../components/Icon';
import { MiniBoard } from '../components/MiniBoard';
import { PlayScreen } from '../components/PlayScreen';
import { react } from '../core/buddy';
import * as C from '../core/chess';
import type { Move, Position } from '../core/types';
import { PUZZLES, type PuzzleRow } from '../data/puzzles';
import { useNextKey } from '../hooks/useNextKey';
import { useDelay } from '../hooks/useTimers';
import {
  averageRating,
  currentLevel,
  dayStreak,
  hasPassed,
  ideaOf,
  isPuzzleType,
  isSolved,
  LEVEL_NAMES,
  loadProgress,
  LOOK,
  neededToPass,
  readFen,
  readMove,
  saveResult,
  solutionText,
  solvedIn,
  THEMES,
  TYPES,
  type Outcome,
  type PuzzleType,
} from '../lib/puzzles';
import type { Card } from '../lib/speech';

const TYPE_IDS = Object.keys(TYPES) as PuzzleType[];
const Bar = ({ part, of }: { part: number; of: number }) => (
  <div className="pz-bar">
    <span style={{ width: `${of ? Math.round((part / of) * 100) : 0}%` }} />
  </div>
);
const Preview = ({ puzzle, label }: { puzzle?: PuzzleRow; label: string }) => {
  const pos = puzzle ? readFen(puzzle[1]) : C.start();
  return <MiniBoard pos={pos} flipped={pos.turn === 'b'} label={label} />;
};

export function PuzzlesHome() {
  const s = loadProgress(),
    streak = dayStreak(s);
  return (
    <div className="wrap">
      <div className="page-head">
        <Hello title="Puzzles">
          {'Real positions from real games. Your rating is '}
          <b>{s.rating}</b>
          {`${s.n ? ` after ${s.n} puzzles` : ''}${streak > 1 ? `. You solved puzzles ${streak} days in a row` : ''}.`}
        </Hello>
      </div>
      <div className="pz-grid">
        {TYPE_IDS.map(id => {
          const T = TYPES[id],
            lv = currentLevel(s, PUZZLES[id]),
            list = PUZZLES[id][lv],
            all = PUZZLES[id].flat(),
            done = solvedIn(s, all);
          return (
            <article key={id} className="pz-card" data-tint={T.tint}>
              <div className="pz-mini">
                <Preview puzzle={list.find(p => !isSolved(s, p)) || list[0]} label={`${T.name} puzzle`} />
              </div>
              <div className="pz-card-head">
                <h2>{T.name}</h2>
                <span className="pz-lv">{`Level ${lv + 1} of 10`}</span>
              </div>
              <p className="sub">{T.blurb}</p>
              <p className="pz-ideas">
                <strong>Inside:</strong>
                {` ${T.ideas}`}
              </p>
              <Bar part={done} of={all.length} />
              <p className="pz-count">{`${done} of ${all.length} puzzles solved`}</p>
              <div className="pz-actions">
                <a className="btn btn-primary" href={`#puzzle-${id}-${lv + 1}`}>
                  {done ? `Continue level ${lv + 1}` : 'Start level 1'}
                </a>
                <a className="btn" href={`#puzzles-${id}`}>
                  All 10 levels
                </a>
              </div>
            </article>
          );
        })}
      </div>
      {s.miss.length > 0 && (
        <p className="pz-more">
          <a className="btn" href="#puzzle-misses-1">
            <Icon name="back" />
            {`Review my misses (${s.miss.length})`}
          </a>
        </p>
      )}
      <p className="sub pz-credit">Puzzles from the Lichess puzzle database (free to use, CC0).</p>
    </div>
  );
}

export function PuzzleLevels({ type: wanted }: { type: string }) {
  const type = isPuzzleType(wanted) ? wanted : 'tactics',
    s = loadProgress(),
    T = TYPES[type],
    book = PUZZLES[type],
    [k, setK] = useState(() => currentLevel(s, book));
  const list = book[k],
    done = solvedIn(s, list),
    next = list.find(p => !isSolved(s, p)) || list[0],
    open = `#puzzle-${type}-${k + 1}`;
  return (
    <div className="wrap lv">
      <div className="lv-grid">
        <section className="lv-left" aria-label="Levels">
          <Hello title={T.name}>
            {'Your rating is '}
            <b>{s.rating}</b>
            {'. Pick a type and a level.'}
          </Hello>
          <div className="lv-tools">
            <div className="seg pz-tabs" role="tablist" aria-label="Puzzle type">
              {TYPE_IDS.map(id => (
                <a key={id} role="tab" href={`#puzzles-${id}`} aria-selected={id === type} data-tint={TYPES[id].tint}>
                  {TYPES[id].name}
                </a>
              ))}
            </div>
          </div>
          <ol className="lv-list" aria-label="Levels">
            {LEVEL_NAMES.map((name, i) => {
              const v = solvedIn(s, book[i]);
              return (
                <li key={i}>
                  <button
                    type="button"
                    className="lv-row"
                    aria-pressed={i === k}
                    onClick={() => (i === k ? (location.hash = open) : setK(i))}
                  >
                    <span className="lv-n">{i + 1}</span>
                    <span className="lv-name">{name}</span>
                    {hasPassed(s, book[i]) ? (
                      <span className="lv-tag go">Passed</span>
                    ) : (
                      v > 0 && <span className="lv-tag">{`${v} solved`}</span>
                    )}
                    <span className="lv-rate">{`about ${averageRating(book[i])}`}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
        <aside className="lv-prev" aria-live="polite">
          <Preview puzzle={next} label="The next puzzle in this level" />
          <div className="lv-info">
            <h2>{`Level ${k + 1}, ${LEVEL_NAMES[k].toLowerCase()}`}</h2>
            <p className="sub">{`${done} of ${list.length} solved. Solve ${neededToPass(list)} to pass.`}</p>
            <Bar part={done} of={list.length} />
            <p className="lv-line">{`${readFen(next[1]).turn === 'w' ? 'White' : 'Black'} to move in the next puzzle. ${T.blurb}`}</p>
            <div className="lv-acts">
              <a className="btn btn-go" href={open}>{`${done ? 'Continue level' : 'Start level'} ${k + 1}`}</a>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

interface Item {
  type: PuzzleType;
  level: number;
  puzzle: PuzzleRow;
}
const refOf = (x: Item) => `${x.type}:${x.level}:${x.puzzle[0]}`;
const missedItems = (): Item[] =>
  loadProgress().miss.flatMap(ref => {
    const [type, level, id] = ref.split(':'),
      puzzle = isPuzzleType(type) ? PUZZLES[type][+level]?.find(p => p[0] === id) : undefined;
    return puzzle ? [{ type: type as PuzzleType, level: +level, puzzle }] : [];
  });

/** One level, puzzle after puzzle; or your missed puzzles. */
export function Puzzle({ type, level }: { type: string; level: number }) {
  const misses = type === 'misses',
    lv = Math.max(0, Math.min(9, (level || 1) - 1));
  const [list, setList] = useState<Item[]>(() =>
    misses ? missedItems() : isPuzzleType(type) ? PUZZLES[type][lv].map(puzzle => ({ type, level: lv, puzzle })) : [],
  );
  const [i, setI] = useState(() => {
      const s = loadProgress();
      return misses
        ? 0
        : Math.max(
            0,
            list.findIndex(x => !isSolved(s, x.puzzle)),
          );
    }),
    [round, setRound] = useState(0);
  useEffect(() => {
    if (!misses && !isPuzzleType(type)) location.hash = '#puzzles';
  }, [misses, type]);
  useEffect(() => {
    react('puzzle');
  }, []);
  if (!list.length)
    return (
      <div className="wrap">
        <div className="page-head">
          <nav className="crumb">
            <a href="#puzzles">
              <Icon name="back" />
              Puzzles
            </a>
          </nav>
          <h1 className="page-title">My missed puzzles</h1>
          <p className="sub">No missed puzzles. Nice work!</p>
        </div>
      </div>
    );
  function next() {
    setRound(round + 1);
    if (misses) {
      const left = missedItems();
      if (!left.length) {
        location.hash = '#puzzles';
        return;
      }
      setList(left);
      setI(0);
    } else if (i + 1 < list.length) setI(i + 1);
    else location.hash = `#puzzles-${type}`;
  }
  return (
    <OnePuzzle
      key={`${i}-${round}`}
      item={list[i]}
      list={list}
      index={i}
      misses={misses}
      onNext={next}
      onAgain={() => setRound(round + 1)}
    />
  );
}

function OnePuzzle({
  item,
  list,
  index,
  misses,
  onNext,
  onAgain,
}: {
  item: Item;
  list: Item[];
  index: number;
  misses: boolean;
  onNext: () => void;
  onAgain: () => void;
}) {
  const [, fen, before, solution, rating, idea] = item.puzzle,
    T = TYPES[item.type],
    moves = solution.split(' ');
  const [start] = useState(() => readFen(fen)),
    me = start.turn;
  const [at, setAt] = useState<{ pos: Position; step: number; played: string[]; last: Move | null }>({
    pos: start,
    step: 0,
    played: [],
    last: null,
  });
  const [miss, setMiss] = useState<{ san: string; to: number; n: number } | null>(null),
    [wrong, setWrong] = useState(0),
    [hint, setHint] = useState(0),
    [end, setEnd] = useState<{ outcome: Outcome; change: number } | null>(null);
  const mine = at.pos.turn === me,
    want = moves[at.step] ? readMove(moves[at.step]) : null,
    playing = !end,
    solved = !!end && end.outcome !== 'x';
  const advance = (m: Move) => {
    const next = { pos: C.apply(at.pos, m), step: at.step + 1, played: [...at.played, C.san(at.pos, m)], last: m };
    setAt(next);
    return next;
  };
  useDelay(
    () => {
      if (want) advance(want);
    },
    playing && !mine && want ? 450 : null,
    [at.step],
  );
  function finish(outcome: Outcome) {
    setEnd({ outcome, change: saveResult(refOf(item), item.puzzle, outcome) });
    react(outcome === 'x' ? 'mistake' : outcome === 'c' ? 'done' : 'good');
  }
  function onMove(from: number, to: number) {
    const m = { from, to },
      after = C.apply(at.pos, m),
      mates = C.inCheck(after) && !C.legal(after).length;
    if (mates || (want && from === want.from && to === want.to)) {
      setMiss(null);
      if (advance(m).step >= moves.length || mates) finish(wrong || hint ? 's' : 'c');
      else react('good');
    } else {
      setWrong(wrong + 1);
      setMiss({ san: C.san(at.pos, m), to, n: wrong + 1 });
      react('mistake');
    }
  }
  useNextKey(!playing, onNext);

  const s = loadProgress(),
    rows = list.map(x => x.puzzle),
    v = misses ? 0 : solvedIn(s, rows),
    need = neededToPass(rows),
    side = me === 'w' ? 'White' : 'Black',
    why = idea ? ideaOf(idea) : '';
  const card: Card = playing
    ? {
        turn: true,
        top: miss ? `${miss.san} is not it` : at.step ? 'Good, keep going!' : `${side} to move`,
        why: [miss ? 'There is a stronger move. Try again.' : at.step ? `${at.played.join(' ')}. Now find the next move.` : T.task],
        hint: hint === 1 ? ['Hint: move the piece on the yellow square.'] : hint ? ['The arrow shows the move.'] : [],
      }
    : {
        tone: solved ? 'done' : 'tip',
        icon: solved ? 'check' : 'bulb',
        label: solved ? 'Solved!' : 'The answer',
        tag: solved ? (end.outcome === 'c' ? 'on the first try' : 'after a retry') : 'learn it for next time',
        why: [`**${solutionText(item.puzzle)}**`, ...(why ? [why] : [])],
      };
  const back = misses ? '#puzzles' : `#puzzles-${item.type}`,
    stop = (
      <a className="btn" href={back}>
        {misses ? 'Stop' : 'All levels'}
      </a>
    );
  return (
    <PlayScreen
      mode="puzzle"
      intro=""
      back={{ href: back, label: misses ? 'Puzzles' : `${T.name} levels` }}
      title={misses ? 'My missed puzzles' : T.name}
      level={misses ? undefined : item.level + 1}
      startFlipped={me === 'b'}
      shake={miss?.n || 0}
      cards={[card]}
      board={{
        pos: at.pos,
        last: at.last || readMove(before),
        interactive: playing && mine,
        onMove,
        marks: playing && mine && hint && want ? { [want.from]: 'hint' } : undefined,
        arrows: want && ((playing && mine && hint > 1) || end?.outcome === 'x') ? [want] : [],
      }}
      mark={
        solved && at.last
          ? { sq: at.last.to, ok: true }
          : playing && miss
            ? { sq: miss.to, ok: false }
            : playing && !mine && at.last
              ? { sq: at.last.to, ok: true }
              : null
      }
      score={{
        num: s.rating.toLocaleString('en-US'),
        add: end?.change,
        sub: 'your rating',
        percent: misses ? (100 * index) / list.length : 100 * Math.min(1, v / need),
        next: !misses && item.level < 9 ? item.level + 2 : null,
      }}
      context={{
        mode: 'puzzle',
        startPos: start,
        sans: at.played,
        userColor: me === 'w' ? 'white' : 'black',
        openingName: `${T.name} puzzle`,
        hidden: playing,
        look: LOOK[item.type],
        idea: why,
        next: playing && mine && want ? { san: C.san(at.pos, want), why, mine: true } : null,
        note: `Puzzle type: ${T.name}, rated ${rating}. ${playing ? 'The student is solving it. Give hints about the idea, not the move, unless they ask for the answer straight out.' : `Solution: ${solutionText(item.puzzle)}.`}`,
      }}
      actions={
        playing ? (
          <Fragment key="play">
            <button className="btn" type="button" onClick={() => finish('x')}>
              Show the answer
            </button>
            {stop}
            <button className="btn btn-go grow" type="button" disabled={!mine || hint >= 2} onClick={() => setHint(hint + 1)}>
              {hint ? 'Show the move' : 'Give me a hint'}
            </button>
          </Fragment>
        ) : (
          <Fragment key="done">
            <button className="btn" type="button" onClick={onAgain}>
              Try it again
            </button>
            {stop}
            <button className="btn btn-go grow" type="button" onClick={onNext}>
              {misses || index + 1 < list.length ? 'Next puzzle' : 'Back to levels'}
            </button>
          </Fragment>
        )
      }
    >
      <div className="pz-meta">
        <span className="chip">{misses ? T.name : `Puzzle ${index + 1} of ${list.length}`}</span>
        <span className="chip">{`Rated ${rating}`}</span>
        {!playing && idea && <span className="chip pz-theme">{THEMES[idea] || idea}</span>}
        {!misses && <span className="chip">{v >= need ? 'Level passed' : `${v} solved, ${need} to pass`}</span>}
      </div>
    </PlayScreen>
  );
}
