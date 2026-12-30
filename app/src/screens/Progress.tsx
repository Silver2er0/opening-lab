/* How well you know one opening: numbers, a map of its lines, weak spots and the last four weeks. */
import { useEffect } from 'react';
import { OpeningSelect } from '../components/Openings';
import { Piece } from '../components/Piece';
import { dueCount, levels, opening, status } from '../core/levels';
import type { TreeNode } from '../core/types';
import { accuracy, lastDays, streak, weakSpots } from '../core/user';
import { useUser } from '../hooks/useUser';
import { label, lineText, plural, rememberOpening, sideName, userIndex } from '../lib/chessText';

export function Progress({ op: opId }: { op: string }) {
  useUser();
  const op = opening(opId),
    list = levels(op.id),
    user = userIndex(op),
    states = list.map((_, i) => status(op.id, i));
  useEffect(() => rememberOpening(op.id), [op.id]);
  const mine = new Set<TreeNode>(),
    known = new Set<TreeNode>();
  list.forEach((lvl, i) =>
    lvl.steps.forEach((s, j) => {
      if (j % 2 === user) {
        mine.add(s.node);
        if (states[i].passed) known.add(s.node);
      }
    }),
  );
  const month = accuracy(op.id, 30),
    ever = accuracy(op.id),
    due = dueCount(op.id),
    weakLevels = new Set(weakSpots(op.id, 50).map(w => w.level)),
    weak = weakSpots(op.id, 3);
  const days = lastDays(28),
    daysOn = days.filter(Boolean).length,
    run = streak(),
    three = states.filter(s => s.stars === 3).length;
  return (
    <div className="wrap">
      <div className="page-head">
        <OpeningSelect view="progress" op={op.id} />
        <div className="title-row">
          <h1>How well do I know it?</h1>
          <span className="meta side">
            <Piece piece={user ? 'k' : 'K'} />
            <span>{`${op.name}, you play ${sideName(op)}`}</span>
          </span>
        </div>
      </div>
      <div className="stat-grid">
        <Stat title="Levels passed" value={`${states.filter(s => s.passed).length} of ${list.length}`}>{`${three} with three stars`}</Stat>
        <Stat title="Moves you know" value={`${known.size} of ${mine.size}`}>
          Your moves in passed levels
        </Stat>
        <Stat title="Quiz accuracy" value={month === null ? '–' : `${month}%`}>
          {month === null ? 'Take a quiz to see it' : `Last 30 days${ever !== null && ever !== month ? `, all time ${ever}%` : ''}`}
        </Stat>
        <Stat title="Due for review" value={plural(due, 'line')}>
          {due ? <a href={`#review-${op.id}`}>Review now</a> : 'Nothing due'}
        </Stat>
      </div>
      <div className="prog-cols">
        <section className="box map" aria-labelledby="map-h">
          <div className="box-head">
            <h2 id="map-h">Repertoire map</h2>
            <span className="legend">
              <span>
                <i className="m-solid" />
                <span>Solid</span>
              </span>
              <span>
                <i className="m-shaky" />
                <span>Shaky</span>
              </span>
              <span>
                <i className="m-none" />
                <span>Not learned</span>
              </span>
            </span>
          </div>
          {list.map((lvl, i) => {
            const st = states[i],
              missed = weakLevels.has(i),
              begun = st.learned || st.passed,
              look = !begun ? 'none' : st.passed && st.stars >= 2 && !st.due && !missed ? 'solid' : 'shaky';
            const text = !begun
              ? 'Not learned'
              : st.passed
                ? `${plural(st.stars, 'star')}${st.due ? ', due' : ''}${missed ? ', missed moves' : ''}`
                : 'Learned, quiz not passed';
            return (
              <a key={lvl.key} className={`map-row m-${look}`} href={`#${st.learned ? 'quiz' : 'learn'}-${op.id}-${i}`}>
                <span className="map-dot" aria-hidden="true" />
                <span className="map-main">
                  <b>{lvl.name}</b>
                  <span>{`${lineText(lvl.steps.slice(0, 8).map(s => s.node.san))}${lvl.steps.length > 8 ? ' …' : ''}`}</span>
                </span>
                <span className="map-st">{text}</span>
              </a>
            );
          })}
        </section>
        <div className="prog-side">
          <section className="box" aria-labelledby="weak-h">
            <h2 id="weak-h">Weak spots</h2>
            {weak.length ? (
              <>
                <p className="sub">The moves you get wrong most often.</p>
                <ol className="weak">
                  {weak.map(w => (
                    <li key={w.sans}>
                      <b>{label(w.ply || 0, w.right || '?')}</b>
                      {`${w.ply ? ` after ${label(w.ply - 1, w.sans.split(' ').pop()!)}` : ''}. `}
                      <span>{`Right ${w.ok} of ${w.ok + w.bad} times.`}</span>
                    </li>
                  ))}
                </ol>
                <a className="btn btn-primary" href={`#drill-weak-${op.id}-0`}>
                  Practise these
                </a>
              </>
            ) : (
              <p className="sub">No weak spots yet. Moves you miss in quizzes show up here.</p>
            )}
          </section>
          <section className="box" aria-labelledby="act-h">
            <h2 id="act-h">Last 4 weeks</h2>
            <div className="days" role="img" aria-label={`Practised on ${daysOn} of the last 28 days`}>
              {days.map((d, i) => (
                <span key={i} className={d ? 'on' : ''} />
              ))}
            </div>
            <p className="sub">{`Practised on ${daysOn} of 28 days${run ? `, ${run}-day streak now` : ''}.`}</p>
          </section>
        </div>
      </div>
    </div>
  );
}
const Stat = ({ title, value, children }: { title: string; value: string; children: React.ReactNode }) => (
  <div className="stat">
    <span>{title}</span>
    <strong>{value}</strong>
    <span>{children}</span>
  </div>
);
