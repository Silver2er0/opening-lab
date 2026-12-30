/* The quiz: play the line from memory. Three mistakes and the line is not passed. A line you learned earlier may come back as a surprise. */
import { useEffect, useState } from 'react';
import { Icon, Stars } from '../components/Icon';
import { PlayScreen } from '../components/PlayScreen';
import { answered } from '../core/buddy';
import * as C from '../core/chess';
import { levels, opening, record, reviewPool, starsFor } from '../core/levels';
import type { Move, Step, TreeNode } from '../core/types';
import { addMistake, mistakeAnswer, mistakes, visit } from '../core/user';
import { useDelay } from '../hooks/useTimers';
import {
  isBad,
  label,
  lastMoveOf,
  otherLines,
  otherSide,
  ownMoves,
  pace,
  plural,
  positionAfter,
  RATING,
  rememberOpening,
  sansUpTo,
  userIndex,
} from '../lib/chessText';
import { engineLabel, judge, verdictText, verdictTitle, type Verdict } from '../lib/judge';
import type { Card } from '../lib/speech';

interface Round {
  i: number;
  review: boolean;
}
interface RoundResult extends Round {
  mistakes: number;
  stars: number;
}
type Feedback =
  | { kind: 'correct' | 'fixed'; step: Step }
  | { kind: 'checking'; san: string }
  | { kind: 'also'; san: string; where?: { i: number; name: string }; verdict?: Verdict; lesson?: string }
  | { kind: 'wrong'; san: string; step: Step; played: Move; sibling?: TreeNode; verdict?: Verdict | null };

function roundsFor(opId: string, which: number | 'review'): Round[] {
  if (which === 'review') {
    const pool = reviewPool(opId, -1),
      due = pool.filter(x => x.st.due);
    return (due.length ? due.slice(0, 5) : pool.slice(0, 3)).map(x => ({ i: x.i, review: true }));
  }
  const lvl = levels(opId)[which],
    extra = reviewPool(opId, which)[0];
  if (!lvl || lvl.watch) return [];
  return [{ i: which, review: false }, ...(extra ? [{ i: extra.i, review: true }] : [])];
}

export function Quiz({ op: opId, which }: { op: string; which: number | 'review' }) {
  const op = opening(opId);
  const [rounds, setRounds] = useState(() => roundsFor(op.id, which)),
    [results, setResults] = useState<RoundResult[]>([]),
    [game, setGame] = useState(0);
  useEffect(() => {
    rememberOpening(op.id);
    if (which !== 'review') visit(op.id, { view: 'quiz', i: which });
    if (!rounds.length) location.hash = `#levels-${op.id}`;
  }, [op.id, which, rounds.length]);
  if (!rounds.length) return null;
  const again = (list: Round[]) => {
    setRounds(list.map(({ i, review }) => ({ i, review })));
    setResults([]);
    setGame(game + 1);
  };
  if (results.length === rounds.length) return <Results op={op.id} results={results} again={again} />;
  return (
    <RoundPlay key={`${game}-${results.length}`} op={op.id} rounds={rounds} at={results.length} onDone={r => setResults([...results, r])} />
  );
}

function RoundPlay({ op: opId, rounds, at, onDone }: { op: string; rounds: Round[]; at: number; onDone: (r: RoundResult) => void }) {
  const op = opening(opId),
    list = levels(opId),
    round = rounds[at],
    lvl = list[round.i],
    user = userIndex(op),
    len = lvl.steps.length;
  const [k, setK] = useState(0),
    [missed, setMissed] = useState(0),
    [marks, setMarks] = useState<string[]>([]),
    [fb, setFb] = useState<Feedback | null>(null);
  const [hint, setHint] = useState(false),
    [shake, setShake] = useState(0),
    [done, setDone] = useState<RoundResult | null>(null);
  const step = lvl.steps[k],
    yours = k < len && k % 2 === user,
    wrong = fb?.kind === 'wrong',
    prev = lvl.steps[k - 1];
  const mark = (what: string) =>
    setMarks(m => {
      const next = [...m];
      next[k] = what;
      return next;
    });

  useDelay(
    () => {
      if (k < len) return setK(k + 1);
      record(op.id, lvl, missed);
      const result = { ...round, mistakes: missed, stars: starsFor(missed) };
      if (at < rounds.length - 1) setDone(result);
      else onDone(result);
    },
    done || yours ? null : pace(700),
    [k, !!done],
  );

  async function onMove(from: number, to: number) {
    if (fb?.kind === 'checking') return;
    const played = { from, to },
      sans = sansUpTo(lvl, k).join(' '),
      info = { right: step.node.san, why: step.node.why, ply: k, level: round.i };
    if (from === step.from && to === step.to) {
      if (!wrong) {
        if (marks[k] !== 'miss') mark('ok');
        answered(op.id, sans, true, info);
        const old = mistakes(op.id).find(m => m.sans === sans);
        if (old) mistakeAnswer(old.key, true);
      }
      setFb({ kind: wrong ? 'fixed' : 'correct', step });
      setHint(false);
      return setK(k + 1);
    }
    const san = C.san(step.before, played),
      sibling = step.siblings.find(n => C.sq(n.from) === from && C.sq(n.to) === to);
    if (sibling && !isBad(sibling.rating))
      return setFb({ kind: 'also', san, where: otherLines(op.id, round.i, k).find(o => o.san === sibling.san) });
    let verdict: Verdict | null = null;
    if (!sibling) {
      // not in the repertoire at all: let Stockfish decide whether it is really a mistake
      setFb({ kind: 'checking', san });
      verdict = await judge(step.before, played, step);
      if (verdict?.verdict === 'good') return setFb({ kind: 'also', san, verdict, lesson: step.node.san });
    }
    if (!wrong) {
      setMissed(n => n + 1);
      mark('miss');
      answered(op.id, sans, false, info);
      addMistake({ op: op.id, sans, wrong: san, ...info });
    }
    setFb({ kind: 'wrong', san, step, played, sibling, verdict });
    setShake(s => s + 1);
  }

  const cards: Card[] = [],
    good = fb && (fb.kind === 'correct' || fb.kind === 'fixed') ? fb : null,
    tries = Math.max(0, 3 - missed),
    next = rounds[at + 1];
  const goodCard = (): Card => ({
    tone: 'correct',
    icon: 'check',
    label: `${good!.kind === 'correct' ? 'Correct, ' : 'Now you have it, '}${label(lvl.steps.indexOf(good!.step), good!.step.node.san)}`,
    why: [good!.step.node.why],
  });
  if (done) {
    cards.push({
      tone: 'done',
      icon: 'check',
      label: `Line complete, ${plural(missed, 'mistake')}`,
      why: [
        next.review
          ? `Surprise review: Level ${next.i + 1}, ${list[next.i].name}. You learned this one earlier. Can you still play it?`
          : `Next: Level ${next.i + 1}.`,
      ],
    });
  } else if (fb?.kind === 'checking') cards.push({ icon: 'info', label: `Checking ${label(k, fb.san)} with ${engineLabel()}…` });
  else if (fb?.kind === 'wrong') {
    cards.push({
      tone: 'wrong',
      icon: 'x',
      label: fb.sibling
        ? `That is ${label(k, fb.sibling.san)}, a ${RATING[fb.sibling.rating].toLowerCase()}`
        : fb.verdict
          ? verdictTitle(label(k, fb.san), fb.verdict)
          : 'Not the move in this line',
      why: [
        ...(fb.sibling ? [fb.sibling.why] : fb.verdict ? [verdictText(fb.san, step.node.san, fb.verdict)] : []),
        `The move is **${label(k, step.node.san)}**. ${step.node.why}`,
        'Play it to go on: follow the green arrow.',
      ],
    });
  } else if (fb?.kind === 'also') {
    cards.push({
      tone: 'also',
      icon: 'info',
      label: `${label(k, fb.san)} is also a good move`,
      why: [
        `${fb.verdict ? `${verdictText(fb.san, fb.lesson!, fb.verdict)} ` : ''}${fb.where ? `It is covered in Level ${fb.where.i + 1}, ${fb.where.name}. ` : ''}This level is about a different move. Try again, no mistake counted.`,
      ],
    });
  } else if (yours) {
    if (good) cards.push(goodCard());
    cards.push({
      top: prev ? `${otherSide(op)} played ${label(k - 1, prev.node.san)}` : 'You start',
      why: [hint ? 'The orange square is the piece to move. Where does it go?' : 'What do you play here?'],
    });
  } else if (k < len) cards.push(good ? goodCard() : { top: 'Your opponent is moving…' });
  else cards.push({ tone: 'done', icon: 'check', label: 'End of the line' });

  const sans = sansUpTo(lvl, k);
  return (
    <PlayScreen
      mode="quiz"
      back={{ href: `#levels-${op.id}`, label: op.name }}
      title={lvl.name}
      level={round.i + 1}
      startFlipped={op.userSide === 'black'}
      shake={shake}
      cards={cards}
      sans={sans}
      board={{
        pos: positionAfter(lvl, k),
        last: lastMoveOf(lvl, k),
        interactive: yours && !done,
        onMove,
        marks: hint && step ? { [step.from]: 'hint' } : undefined,
        arrows: wrong
          ? [
              { from: step.from, to: step.to, kind: 'good' },
              { ...fb.played, kind: 'bad' },
            ]
          : [],
      }}
      mark={wrong ? { sq: fb.played.to, ok: false } : prev && good && (k - 1) % 2 === user ? { sq: prev.to, ok: true } : null}
      score={{
        num: `${ownMoves(k, user)} of ${ownMoves(len, user)}`,
        sub: 'moves in the quiz',
        next: round.i + 1 < list.length ? round.i + 2 : null,
      }}
      steps={lvl.steps.map((_, j) => marks[j] || (j < k ? 'on' : ''))}
      note={
        <>
          {rounds.length > 1 && <span>{`Line ${at + 1} of ${rounds.length} `}</span>}
          <span className="tk-tries" role="img" aria-label={`${tries} of 3 tries left`}>
            <span>Tries</span>{' '}
            {[0, 1, 2].map(j => (
              <i key={j} className={j < tries ? 'on' : ''} />
            ))}
          </span>
        </>
      }
      context={{
        mode: 'quiz',
        op: op.id,
        sans,
        next: step ? { san: step.node.san, why: step.node.why, mine: yours } : null,
        hidden: !wrong && yours,
      }}
      actions={
        done ? (
          <button className="btn btn-primary grow" type="button" autoFocus onClick={() => onDone(done)}>
            Continue
            <Icon name="next" />
          </button>
        ) : yours && !wrong ? (
          <>
            <a className="btn" href={`#learn-${op.id}-${round.i}`}>
              Learn it again
            </a>
            <button
              className="btn btn-go grow"
              type="button"
              disabled={hint}
              title="A hint counts as a mistake"
              onClick={() => {
                setHint(true);
                setMissed(missed + 1);
                mark('miss');
              }}
            >
              <Icon name="bulb" />
              Give me a hint
            </button>
          </>
        ) : null
      }
    >
      {round.review && !done && (
        <p>
          <span className="chip r-gambit">Review: do you still remember this line?</span>
        </p>
      )}
    </PlayScreen>
  );
}

function Results({ op, results, again }: { op: string; results: RoundResult[]; again: (r: Round[]) => void }) {
  const list = levels(op),
    main = results[0],
    reviewOnly = results.every(r => r.review),
    failed = results.filter(r => !r.stars);
  const next = !reviewOnly && !failed.length && main.i + 1 < list.length ? main.i + 1 : null;
  const title = failed.length
    ? reviewOnly || main.stars
      ? 'Almost. One line needs another go.'
      : 'Not yet. Let’s run it again.'
    : reviewOnly
      ? 'Reviews done'
      : `Level ${main.i + 1} passed`;
  return (
    <div className="wrap">
      <section className="result" aria-live="polite">
        {!reviewOnly && <Stars n={main.stars} className="big-stars" />}
        <h1>{title}</h1>
        <p className="sub">
          {failed.length
            ? 'You pass a line with two mistakes or fewer. Lines you miss come back until you know them.'
            : reviewOnly
              ? 'These lines will come back later, at a longer gap.'
              : 'This line will come back for review tomorrow, then at growing gaps.'}
        </p>
        <div className="result-rows">
          {results.map((r, j) => (
            <div key={j} className="result-row">
              <div>
                <b>{`Level ${r.i + 1}, ${list[r.i].name}`}</b>
                <span>{`${r.review ? 'Review, ' : ''}${plural(r.mistakes, 'mistake')}${r.stars ? '' : ', not passed'}`}</span>
              </div>
              <Stars n={r.stars} />
            </div>
          ))}
        </div>
        <div className="actionbar">
          {failed.length > 0 && (
            <>
              <button className="btn btn-primary" type="button" onClick={() => again(failed)}>
                <Icon name="restart" />
                Try again
              </button>
              <a className="btn" href={`#learn-${op}-${failed[0].i}`}>
                Learn it again first
              </a>
            </>
          )}
          {next != null && <a className="btn btn-go" href={`#learn-${op}-${next}`}>{`Next level: ${list[next].name}`}</a>}
          {!failed.length && !reviewOnly && (
            <a className="btn" href={`#play-${op}-${main.i}`}>
              <Icon name="cpu" />
              Play it out vs the computer
            </a>
          )}
          {!failed.length && (
            <button className="btn" type="button" onClick={() => again(results)}>
              <Icon name="restart" />
              {!reviewOnly && main.stars < 3 ? 'Try again for 3 stars' : 'Play it again'}
            </button>
          )}
          {!failed.length && !reviewOnly && (
            <a className="btn" href={`#learn-${op}-${main.i}`}>
              Learn it again
            </a>
          )}
          <a className="btn btn-quiet" href={`#levels-${op}`}>
            All levels
          </a>
        </div>
      </section>
    </div>
  );
}
