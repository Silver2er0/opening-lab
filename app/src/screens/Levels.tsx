/* One opening: its lines as a list, a preview next to it, practice, reviews and the whole repertoire as a tree. */
import { useEffect, useRef, useState } from 'react';
import { Hello } from '../components/Hello';
import { Icon, Stars } from '../components/Icon';
import type { IconName } from '../data/icons';
import { MiniBoard } from '../components/MiniBoard';
import { FavButton, OpeningSelect } from '../components/Openings';
import { DAY, levels, opening, OPENINGS, reviewPool, status } from '../core/levels';
import type { Level, LevelStatus, Opening } from '../core/types';
import { mistakes, visit } from '../core/user';
import { otherSide, plural, rememberOpening, sideName, userIndex } from '../lib/chessText';
import { positionPool } from '../lib/positions';
import { Repertoire } from './Repertoire';

/** Courses that belong together: what to do when the opponent leaves your main line early. */
const ALSO: Record<string, [id: string, text: string]> = {
  petrov: ['vs-kings-gambit', 'White plays 2. f4 instead of 2. Nf3? Learn your answer to the King’s Gambit'],
  'vs-kings-gambit': ['petrov', 'White plays 2. Nf3? That is your Petrov'],
  'ruy-lopez': ['vs-caro-kann', 'Black answers 1. e4 with 1…c6? Learn your answer to the Caro-Kann'],
  'vs-caro-kann': ['ruy-lopez', 'Black plays 1…e5? That is your Ruy Lopez'],
};
const dayText = (t: number) => {
  const d = Math.round((t - Date.now()) / DAY);
  return d <= 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${d} days`;
};

export function Levels({ op: opId, toTree = false }: { op: string; toTree?: boolean }) {
  const op = opening(opId),
    list = levels(op.id),
    states = list.map((_, i) => status(op.id, i));
  const passed = states.filter(s => s.passed).length,
    done = passed === list.length,
    learned = states.some(s => s.learned);
  const [picked, setPicked] = useState(() =>
    Math.max(
      0,
      states.findIndex(s => !s.passed),
    ),
  );
  const box = useRef<HTMLElement>(null),
    rows = useRef<HTMLOListElement>(null);
  useEffect(() => {
    rememberOpening(op.id);
    visit(op.id);
  }, [op.id]);
  useEffect(() => {
    if (toTree) document.getElementById('rep')?.scrollIntoView();
  }, [toTree]);
  useEffect(() => {
    const el = rows.current!,
      on = el.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (on && on.offsetTop > el.clientHeight) el.scrollTop = on.offsetTop - el.clientHeight / 2;
  }, []);
  // press a row to see it on the right, press it again to open it
  function press(i: number) {
    if (i === picked) {
      box.current!.querySelector<HTMLAnchorElement>('.btn-go')?.click();
      return;
    }
    setPicked(i);
    if (box.current!.getBoundingClientRect().top < 0) box.current!.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
  const practice = <Practice op={op} done={done} learned={learned} levels={list.length} />,
    also = ALSO[op.id],
    bank = mistakes(op.id).length;
  return (
    <div className="wrap lv">
      <div className="lv-grid">
        <section className="lv-left" aria-label="Lines">
          <Hello title={op.name}>
            {`${list.length} lines. You play ${sideName(op)}. ${passed ? '' : 'Pick one and I teach you.'}`}
            {passed > 0 && (
              <>
                <b>{`${passed} of ${list.length}`}</b>
                {' passed.'}
              </>
            )}
          </Hello>
          <div className="lv-tools">
            <OpeningSelect view="levels" op={op.id} />
            <FavButton op={op} big />
          </div>
          <ol className="lv-list" aria-label="Levels" ref={rows}>
            {list.map((lvl, i) => (
              <li key={lvl.key}>
                <button type="button" className="lv-row" aria-pressed={i === picked} onClick={() => press(i)}>
                  <span className="lv-n">{i + 1}</span>
                  <span className="lv-name">{lvl.name}</span>
                  <RowTag lvl={lvl} st={states[i]} />
                </button>
              </li>
            ))}
          </ol>
        </section>
        <aside className="lv-prev" ref={box} aria-live="polite">
          <Preview op={op} lvl={list[picked]} st={states[picked]} i={picked} />
        </aside>
      </div>
      <div className="lv-more">
        {also && OPENINGS.some(o => o.id === also[0]) && (
          <a className="also-link" href={`#levels-${also[0]}`}>
            <Icon name="next" />
            <span>{also[1]}</span>
          </a>
        )}
        {done && practice}
        <Review op={op.id} />
      </div>
      {!done && practice}
      <Repertoire op={op} />
      <div className="extra-drills">
        <a className="drill" href={`#explore-${op.id}`}>
          <strong>Every possible move</strong>
          <span>{`See every move ${otherSide(op)} can play, your best answer to each, and why.`}</span>
        </a>
        <a className="drill" href={`#punish-${op.id}`}>
          <strong>Punish mistakes</strong>
          <span>The computer plays a real mistake in this opening. Find the move that wins for you.</span>
        </a>
        <a className="drill" href={`#progress-${op.id}`}>
          <strong>Progress and weak spots</strong>
          <span>Which lines you know well, which are shaky, and the moves you miss most.</span>
        </a>
        <a className="drill" href={`#mistakes-${op.id}`}>
          <strong>Mistake bank</strong>
          <span>{bank ? `${bank} positions you got wrong, ready to drill.` : 'Positions you get wrong in quizzes collect here.'}</span>
        </a>
      </div>
    </div>
  );
}
function RowTag({ lvl, st }: { lvl: Level; st: LevelStatus }) {
  if (st.due) return <span className="lv-tag due">Review</span>;
  if (lvl.watch) return <span className="lv-tag">{st.seen ? 'Trap, seen' : 'Trap'}</span>;
  if (st.passed) return <Stars n={st.stars} />;
  return st.learned ? <span className="lv-tag go">Quiz next</span> : null;
}
function Preview({ op, lvl, st, i }: { op: Opening; lvl: Level; st: LevelStatus; i: number }) {
  const user = userIndex(op),
    count = lvl.steps.filter((_, j) => j % 2 === user).length,
    id = `${op.id}-${i}`;
  const main = lvl.watch
    ? ['learn', st.seen ? 'Watch again' : 'Watch the trap']
    : !st.learned
      ? ['learn', 'Learn this line']
      : ['quiz', !st.passed ? 'Take the quiz' : st.due ? 'Review now' : 'Test me'];
  return (
    <>
      <MiniBoard pos={lvl.finalPos} flipped={user === 1} label={`The position at the end of ${lvl.name}`} />
      <div className="lv-info">
        <h2>{lvl.name}</h2>
        <p className="sub">{`Level ${i + 1}, ${lvl.watch ? 'a trap to watch' : `you learn ${count} moves`}${st.due ? ', due for review' : ''}`}</p>
        <p className="lv-line">{lvl.steps.map((s, j) => (j % 2 ? s.node.san : `${j / 2 + 1}. ${s.node.san}`)).join(' ')}</p>
        <div className="lv-acts">
          <a className="btn btn-go" href={`#${main[0]}-${id}`}>
            {main[1]}
          </a>
          {main[0] === 'quiz' && (
            <a className="btn" href={`#learn-${id}`}>
              Learn again
            </a>
          )}
        </div>
      </div>
    </>
  );
}
function Review({ op }: { op: string }) {
  const pool = reviewPool(op, -1),
    due = pool.filter(x => x.st.due).length;
  if (!pool.length)
    return (
      <div className="review">
        <div>
          <strong>Reviews start after your first quiz</strong>
          <span>Lines you pass come back here so they stick.</span>
        </div>
      </div>
    );
  return (
    <div className={`review${due ? ' is-due' : ''}`}>
      <div>
        <strong>{due ? `${due}${due === 1 ? ' line is' : ' lines are'} due for review` : 'No reviews due'}</strong>
        <span>
          {due
            ? 'A quick replay keeps them fresh. Each pass pushes the next review further out.'
            : `Next review ${dayText(pool[0].st.dueAt)}. You can practise anyway.`}
        </span>
      </div>
      <a className={`btn${due ? ' btn-primary' : ''}`} href={`#review-${op}`}>
        {due ? 'Review now' : 'Practise passed lines'}
      </a>
    </div>
  );
}
function Practice({ op, done, learned, levels: n }: { op: Opening; done: boolean; learned: boolean; levels: number }) {
  const count = positionPool(op, !done && learned).length;
  const option = (href: string, icon: IconName, title: string, text: string) => (
    <a className="practice-opt" href={href}>
      <span className="po-ic" aria-hidden="true">
        <Icon name={icon} />
      </span>
      <span>
        <strong>{title}</strong>
        <span>{text}</span>
      </span>
    </a>
  );
  return (
    <section className={`practice${done ? ' is-done' : ''}`} aria-labelledby="pr-h">
      <div className="practice-head">
        {done && (
          <span className="practice-badge">
            <Icon name="check" />
            <span>Course complete</span>
          </span>
        )}
        <h2 id="pr-h">{done ? 'Keep it sharp' : 'Practise what you have learned'}</h2>
        <p>
          {done
            ? `You passed all ${n} levels. A few minutes a day and you will never forget a line.`
            : learned
              ? 'Mix up the lines you have learned so far, in a random order.'
              : 'Learn a level first, then practise it here in a random order.'}
        </p>
      </div>
      <div className="practice-opts">
        {option(
          `#positions-${op.id}`,
          'target',
          'Random positions',
          `Jump straight into a random position from your lines and find your move. ${plural(count, 'position')}; the ones you miss come back more often.`,
        )}
        {option(
          `#mix-${op.id}`,
          'shuffle',
          'Random full lines',
          `Play from move 1. ${otherSide(op)} can pick any line your repertoire covers, so you never know which one is coming.`,
        )}
      </div>
    </section>
  );
}
