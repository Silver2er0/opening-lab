/* The mistake bank, and the drill that goes through its positions one by one. */
import { useEffect, useState } from 'react';
import { Hello } from '../components/Hello';
import { Icon } from '../components/Icon';
import { MiniBoard } from '../components/MiniBoard';
import { PlayScreen } from '../components/PlayScreen';
import { answered } from '../core/buddy';
import * as C from '../core/chess';
import { levels, opening } from '../core/levels';
import { mistakeAnswer, mistakes, weakSpots, type Mistake } from '../core/user';
import { useUser } from '../hooks/useUser';
import { daysAgo } from '../lib/dates';
import { label, openingExists, playSans, splitSans } from '../lib/chessText';
import type { Card } from '../lib/speech';

export function Mistakes({ op: wanted }: { op?: string }) {
  useUser();
  const op = wanted && openingExists(wanted) ? wanted : undefined,
    all = mistakes(),
    list = op ? all.filter(m => m.op === op) : all,
    drill = op ? `op-${op}` : 'all';
  const counts = new Map<string, number>();
  all.forEach(m => counts.set(m.op, (counts.get(m.op) || 0) + 1));
  return (
    <div className="wrap">
      <div className="page-head mk-head">
        <div>
          <Hello title="Mistake bank">Wrong moves from your quizzes land here. Play each one right twice in a row and it leaves.</Hello>
        </div>
        {list.length > 0 && <a className="btn btn-primary" href={`#drill-${drill}-0`}>{`Drill all ${list.length}`}</a>}
      </div>
      {all.length > 0 && (
        <div className="chips-row" role="group" aria-label="Filter by opening">
          <a className="pill-link" href="#mistakes" aria-current={op ? undefined : 'true'}>{`All ${all.length}`}</a>
          {[...counts].map(([id, n]) => (
            <a
              key={id}
              className="pill-link"
              href={`#mistakes-${id}`}
              aria-current={op === id ? 'true' : undefined}
            >{`${opening(id).name} ${n}`}</a>
          ))}
        </div>
      )}
      {list.length ? (
        <div className="mk-grid">
          {list.map((m, j) => (
            <MistakeCard key={m.key} m={m} href={`#drill-${drill}-${j}`} />
          ))}
        </div>
      ) : (
        <p className="cat-empty">The bank is empty. Wrong moves in quizzes are saved here so you can fix them.</p>
      )}
    </div>
  );
}
function MistakeCard({ m, href }: { m: Mistake; href: string }) {
  const o = opening(m.op),
    pos = playSans(splitSans(m.sans)),
    level = levels(m.op)[m.level];
  if (!pos) return null;
  return (
    <article className="mk-card">
      <MiniBoard pos={pos} flipped={o.userSide === 'black'} label={`Position from ${o.name}`} />
      <div className="mk-body">
        <span className="mk-op">{`${o.name}${level ? `, ${level.name}` : ''}`}</span>
        <strong>{m.ply ? `After ${label(m.ply - 1, m.sans.split(' ').pop()!)}, your move` : 'Your first move'}</strong>
        <span className="mk-wrong">{`You played ${m.wrong}`}</span>
        <span className="mk-meta">{`Missed ${m.times === 1 ? 'once' : m.times === 2 ? 'twice' : `${m.times} times`}. Last time ${daysAgo(m.last).toLowerCase()}.${m.streak ? ` Right ${m.streak} of 2.` : ''}`}</span>
        <details className="mk-ans">
          <summary>Show the answer</summary>
          <p>
            <b>{label(m.ply || 0, m.right)}</b>
            {`. ${m.why || ''}`}
          </p>
        </details>
        <a className="btn" href={href}>
          Try it
        </a>
      </div>
    </article>
  );
}

interface DrillItem {
  op: string;
  sans: string;
  right: string;
  why: string;
  ply: number;
  key: string | null;
}
/** spec: all-3 (from the third mistake), op-petrov-0, or weak-petrov-0 for the weak spots of one opening. */
function readSpec(spec: string): { items: DrillItem[]; start: number; back: { href: string; label: string } } {
  const [, , op, weak, n] = /^(all|op-(.+)|weak-(.+))-(\d+)$/.exec(spec) || [];
  const items: DrillItem[] = weak
    ? weakSpots(weak, 5).map(w => ({ op: w.op, sans: w.sans, right: w.right || '', why: w.why || '', ply: w.ply || 0, key: null }))
    : mistakes(op).map(({ op: o, sans, right, why, ply, key }) => ({ op: o, sans, right, why, ply, key }));
  return {
    items: items.filter(x => x.right && playSans(splitSans(x.sans))),
    start: +(n || 0),
    back: weak
      ? { href: `#progress-${weak}`, label: `Weak spots, ${opening(weak).name}` }
      : { href: `#mistakes${op ? `-${op}` : ''}`, label: 'Mistake bank' },
  };
}
export function Drill({ spec }: { spec: string }) {
  const [{ items, start, back }] = useState(() => readSpec(spec)),
    [i, setI] = useState(Math.min(start, items.length - 1)),
    [score, setScore] = useState({ right: 0, done: 0 });
  useEffect(() => {
    if (!items.length) location.hash = back.href;
  }, [items, back.href]);
  if (!items.length) return null;
  const more = i < items.length - 1;
  return (
    <DrillPosition
      key={i}
      item={items[i]}
      back={back}
      note={`Position ${i + 1} of ${items.length}`}
      percent={(done: boolean) => (100 * (i + (done ? 1 : 0))) / items.length}
      score={score}
      onAnswer={ok => setScore(s => ({ right: s.right + (ok ? 1 : 0), done: s.done + 1 }))}
      action={
        more ? (
          <button className="btn btn-go grow" type="button" autoFocus onClick={() => setI(i + 1)}>
            Next position
            <Icon name="next" />
          </button>
        ) : (
          <a className="btn btn-go grow" href={back.href}>{`Finish: ${score.right} of ${score.done} right`}</a>
        )
      }
    />
  );
}
function DrillPosition({
  item: it,
  back,
  note,
  percent,
  score,
  onAnswer,
  action,
}: {
  item: DrillItem;
  back: { href: string; label: string };
  note: string;
  percent: (done: boolean) => number;
  score: { right: number; done: number };
  onAnswer: (ok: boolean) => void;
  action: React.ReactNode;
}) {
  const o = opening(it.op),
    sans = splitSans(it.sans),
    [pos] = useState(() => playSans(sans)!),
    right = C.legal(pos).find(x => C.san(pos, x) === it.right)!;
  const [state, setState] = useState<{ ok: true; cleared: boolean } | { ok: false; played: string; to: number } | null>(null),
    [shake, setShake] = useState(0);
  function onMove(from: number, to: number) {
    const ok = from === right.from && to === right.to,
      r = it.key ? mistakeAnswer(it.key, ok) : null;
    answered(it.op, it.sans, ok, { right: it.right, why: it.why, ply: it.ply, level: 0 });
    onAnswer(ok);
    setState(ok ? { ok, cleared: !!(r && r.cleared) } : { ok, played: C.san(pos, { from, to }), to });
    if (!ok) setShake(s => s + 1);
  }
  const card: Card = !state
    ? {
        turn: true,
        top: 'Your move',
        move: it.ply ? `After ${label(it.ply - 1, sans[sans.length - 1])}` : 'Opening move',
        why: ['Play the move from your lessons.'],
      }
    : state.ok
      ? {
          tone: 'correct',
          icon: 'check',
          label: state.cleared ? 'Right twice in a row: cleared from the bank' : 'Correct',
          move: label(it.ply, it.right),
          why: [it.why],
        }
      : {
          tone: 'wrong',
          icon: 'x',
          label: `Not this time: you played ${state.played}`,
          why: [`The move is **${label(it.ply, it.right)}**. ${it.why}`],
        };
  return (
    <PlayScreen
      mode="drill"
      back={back}
      title={o.name}
      startFlipped={o.userSide === 'black'}
      shake={shake}
      cards={[card]}
      sans={sans}
      note={note}
      score={{ num: score.right, sub: `of ${score.done} right`, percent: percent(!!state) }}
      board={{
        pos: state?.ok ? C.apply(pos, right) : pos,
        last: state?.ok ? right : null,
        interactive: !state,
        onMove,
        arrows: state && !state.ok ? [{ ...right, kind: 'good' }] : [],
      }}
      mark={state ? { sq: state.ok ? right.to : state.to, ok: state.ok } : null}
      actions={state && action}
      context={{
        mode: 'drill',
        op: it.op,
        sans: state?.ok ? [...sans, it.right] : sans,
        next: state?.ok ? null : { san: it.right, why: it.why, mine: true },
        hidden: !state,
      }}
    />
  );
}
