/* A guided lesson: the computer plays the other side and explains its moves; on your turn an arrow shows the move and why,
   and you play it. After your move the lesson waits, so you can read; it goes on by itself or when you press Next. */
import { useEffect, useRef, useState } from 'react';
import { react } from '../core/buddy';
import * as C from '../core/chess';
import { levels, markLearned, opening } from '../core/levels';
import { practised, visit } from '../core/user';
import { Icon } from '../components/Icon';
import { PlayScreen } from '../components/PlayScreen';
import { useDelay, useLatest } from '../hooks/useTimers';
import { useCoachChat } from '../hooks/useCoachChat';
import { useSettings } from '../hooks/useUser';
import {
  isBad,
  label,
  lastMoveOf,
  otherLines,
  ownMoves,
  pace,
  positionAfter,
  rememberOpening,
  sansUpTo,
  sideName,
  userIndex,
} from '../lib/chessText';
import { engineLabel, judge, verdictText, verdictTitle, type Verdict } from '../lib/judge';
import type { Card } from '../lib/speech';
import type { TreeNode } from '../core/types';

type Note =
  { kind: 'also' | 'wrong'; sibling?: TreeNode } | { kind: 'checking'; san: string } | { kind: 'judged'; san: string; verdict: Verdict };

export function Learn({ op: opId, index }: { op: string; index: number }) {
  const op = opening(opId),
    list = levels(op.id),
    lvl = list[index],
    len = lvl.steps.length,
    user = userIndex(op);
  const [k, setK] = useState(0),
    [note, setNote] = useState<Note | null>(null),
    [shake, setShake] = useState(0);
  const { autoNext } = useSettings();
  useEffect(() => {
    rememberOpening(op.id);
    visit(op.id, { view: 'learn', i: index });
  }, [op.id, index]);

  const step = lvl.steps[k],
    prev = lvl.steps[k - 1],
    finished = k >= len,
    yours = !finished && k % 2 === user;
  const waiting = k > 0 && !finished && !yours && (k - 1) % 2 === user;
  const who = (ply: number) => (ply % 2 === user ? 'You' : ply % 2 === 0 ? 'White' : 'Black');
  const go = (to: number) => {
    setNote(null);
    setK(to);
  };
  useDelay(() => go(k + 1), !finished && !yours && !waiting ? pace(k === 0 ? 700 : 1100) : null, [k]);
  useEffect(() => {
    if (finished) react('done');
  }, [finished]);

  async function onMove(from: number, to: number) {
    if (from === step.from && to === step.to) {
      react('good');
      return go(k + 1);
    }
    const sibling = step.siblings.find(n => C.sq(n.from) === from && C.sq(n.to) === to);
    if (sibling) {
      const kind = isBad(sibling.rating) ? 'wrong' : 'also';
      react(kind === 'also' ? 'also' : 'mistake');
      setShake(s => s + 1);
      return setNote({ kind, sibling });
    }
    const san = C.san(step.before, { from, to });
    setNote({ kind: 'checking', san });
    const verdict = await judge(step.before, { from, to }, step);
    // only if the student is still at this move
    setNote(now => (now?.kind === 'checking' && now.san === san ? (verdict ? { kind: 'judged', san, verdict } : { kind: 'wrong' }) : now));
    if (verdict?.verdict !== 'good') setShake(s => s + 1);
  }

  // ---------- what the coach says ----------
  const moveCard = (ply: number): Card => ({
    top: ply % 2 === user ? 'You played' : `${who(ply)} played`,
    chip: lvl.steps[ply].node.rating,
    move: label(ply, lvl.steps[ply].node.san),
    why: [lvl.steps[ply].node.why],
  });
  const cards: Card[] = [],
    bad = yours && isBad(step.node.rating);
  if (k === 0 && !yours)
    cards.push({
      top: `You play ${sideName(op)}`,
      why: ['White moves first. Watch the board: the computer plays White’s moves and explains them, and tells you what to play.'],
    });
  if (prev && (k - 1) % 2 !== user) cards.push(moveCard(k - 1));
  if (yours) {
    if (note?.kind === 'checking') cards.push({ icon: 'info', label: `Checking ${label(k, note.san)} with ${engineLabel()}…` });
    else if (note?.kind === 'judged') {
      const good = note.verdict.verdict === 'good';
      cards.push({
        tone: good ? 'also' : 'wrong',
        icon: good ? 'info' : 'x',
        label: verdictTitle(label(k, note.san), note.verdict),
        why: [verdictText(note.san, step.node.san, note.verdict), 'In this level, play the move shown by the arrow.'],
      });
    } else if (note?.kind === 'also')
      cards.push({
        tone: 'also',
        icon: 'info',
        label: `${label(k, note.sibling!.san)} is also playable`,
        why: [`${note.sibling!.why} In this level, play the move shown by the arrow.`],
      });
    else if (note)
      cards.push({
        tone: 'wrong',
        icon: 'x',
        label: note.sibling ? `${label(k, note.sibling.san)} is a mistake here` : 'That is not the move',
        why: [...(note.sibling ? [note.sibling.why] : []), 'Play the move shown by the arrow.'],
      });
    cards.push({
      turn: true,
      tone: bad ? 'wrong' : undefined,
      top: bad ? 'Play the mistake to see the trap' : 'Your move',
      chip: step.node.rating,
      move: label(k, step.node.san),
      why: [step.node.why],
      hint: [`Play it on the board, following the ${bad ? 'red' : 'blue'} arrow.`],
    });
  } else if (waiting) cards.push({ ...moveCard(k - 1), tone: 'correct' });
  else if (finished) {
    if ((k - 1) % 2 === user) cards.push(moveCard(k - 1));
    cards.push({
      tone: 'done',
      icon: 'check',
      label: 'You have seen the whole line',
      why: [
        lvl.watch
          ? 'Now you know the trap. Never play that mistake in your games.'
          : 'Next, play it from memory. The computer will play the other side, and no arrows will help you.',
      ],
    });
  }

  const sans = sansUpTo(lvl, k);
  return (
    <PlayScreen
      mode="learn"
      back={{ href: `#levels-${op.id}`, label: op.name }}
      title={lvl.name}
      level={index + 1}
      startFlipped={op.userSide === 'black'}
      shake={shake}
      board={{
        pos: positionAfter(lvl, k),
        last: lastMoveOf(lvl, k),
        arrows: yours ? [{ from: step.from, to: step.to, kind: bad ? 'bad' : 'move' }] : [],
        interactive: yours,
        onMove,
      }}
      mark={prev && (k - 1) % 2 === user && (waiting || finished) ? { sq: prev.to, ok: true } : null}
      score={{
        num: `${ownMoves(k, user)} of ${ownMoves(len, user)}`,
        sub: lvl.watch ? 'moves played' : 'moves learned',
        next: index + 1 < list.length ? index + 2 : null,
      }}
      steps={lvl.steps.map((_, j) => (j < k ? 'on' : ''))}
      cards={cards}
      sans={sans}
      context={{
        mode: 'lesson',
        op: op.id,
        sans,
        next: step ? { san: step.node.san, why: step.node.why, mine: yours } : null,
        prev: prev ? { san: prev.node.san, why: prev.node.why } : null,
      }}
      actions={
        finished ? (
          <>
            <button className="btn" type="button" onClick={() => go(0)}>
              <Icon name="restart" />
              Watch again
            </button>
            {!lvl.watch && (
              <a className="btn" href={`#play-${op.id}-${index}`}>
                <Icon name="cpu" />
                Play it out
              </a>
            )}
            <button
              className="btn btn-go grow"
              type="button"
              onClick={() => {
                markLearned(op.id, lvl);
                practised();
                location.hash = lvl.watch ? `#levels-${op.id}` : `#quiz-${op.id}-${index}`;
              }}
            >
              {lvl.watch ? 'Got it, mark as seen' : 'Start the quiz'}
              <Icon name="next" />
            </button>
          </>
        ) : (
          <>
            <button className="btn" type="button" disabled={k <= (user ? 1 : 0)} onClick={() => go(Math.max(user, yours ? k - 2 : k - 1))}>
              <Icon name="back" />
              Take back
            </button>
            {yours && (
              <button className="btn btn-go grow" type="button" onClick={() => go(k + 1)}>
                Play it for me
              </button>
            )}
            {waiting && (
              <NextButton key={k} text={`Next: ${who(k)}’s move`} why={prev.node.why} timed={autoNext !== false} onNext={() => go(k + 1)} />
            )}
          </>
        )
      }
    >
      {prev && (k - 1) % 2 !== user && <WhatIf op={op.id} index={index} ply={k - 1} who={who(k - 1)} />}
    </PlayScreen>
  );
}

/** Next, with a bar that fills while you read. When it is full the lesson goes on by itself. */
function NextButton({ text, why, timed, onNext }: { text: string; why: string; timed: boolean; onNext: () => void }) {
  const { speed } = useSettings(),
    [paused, setPaused] = useState(readingPaused),
    next = useLatest(onNext),
    { open } = useCoachChat();
  const total = Math.round(
    Math.min(16000, Math.max(3500, 1600 + why.split(/\s+/).length * 330)) * { slow: 1.5, normal: 1, fast: 0.65 }[speed],
  );
  const left = useRef(total);
  useEffect(() => {
    if (!timed || paused) return;
    const began = Date.now(),
      room = left.current;
    // never jump while you write to the coach or read the chat
    const tick = () => {
      if (open || /^(TEXTAREA|INPUT)$/.test(document.activeElement?.tagName || '')) t = setTimeout(tick, 1000);
      else next();
    };
    let t = setTimeout(tick, room);
    return () => {
      clearTimeout(t);
      left.current = Math.max(0, room - (Date.now() - began));
    };
  }, [timed, paused, open, next]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.closest('.board')) return;
      if (e.key !== 'ArrowRight' && !((e.key === 'Enter' || e.key === ' ') && el.tagName !== 'BUTTON' && el.tagName !== 'A')) return;
      e.preventDefault();
      next();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [next]);
  const pauseText = paused ? 'Go on by itself' : 'Pause';
  return (
    <>
      <button
        id="nextmove"
        className={`btn btn-go grow${timed ? ' is-timed' : ''}${paused ? ' is-paused' : ''}`}
        type="button"
        style={{ '--read': `${total}ms` } as React.CSSProperties}
        onClick={onNext}
      >
        <span className="read-fill" aria-hidden="true" />
        <span className="read-t">
          <span>{text}</span>
          <Icon name="next" />
        </span>
      </button>
      {timed && (
        <button
          className="btn read-pause"
          type="button"
          aria-pressed={paused}
          title={paused ? 'Go on by itself' : 'Pause, I am still reading'}
          onClick={() => {
            readingPaused = !paused;
            setPaused(!paused);
          }}
        >
          <Icon name={paused ? 'play' : 'pause'} />
          <span className="visually-hidden">{pauseText}</span>
        </button>
      )}
    </>
  );
}
/** Once you pause, the lesson stays paused until you press play again. */
let readingPaused = false;

/** The other moves the opponent could have played here, and where you learn the answer. */
function WhatIf({ op, index, ply, who }: { op: string; index: number; ply: number; who: string }) {
  const lvl = levels(op)[index],
    others = otherLines(op, index, ply),
    path = lvl.steps
      .slice(0, ply)
      .map(s => C.name(s.from) + C.name(s.to))
      .join('-');
  return (
    <details className="whatif" key={ply}>
      <summary>
        <h2>{`If ${who} plays something else instead`}</h2>
      </summary>
      {others.length > 0 && (
        <ul>
          {others.map(o => (
            <li key={o.san}>
              <b>{label(ply, o.san)}</b>
              {`: you learn the answer in Level ${o.i + 1}, ${o.name}`}
            </li>
          ))}
        </ul>
      )}
      <a className="btn" href={`#explore-${op}-m-${path}`}>
        <Icon name="next" />
        {`See all ${C.legal(lvl.steps[ply].before).length} possible moves and your best answer to each`}
      </a>
    </details>
  );
}
