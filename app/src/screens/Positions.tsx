/* Random positions: jump into any position of your lines and find your move. The ones you miss come back more often. */
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { PlayScreen } from '../components/PlayScreen';
import { answered } from '../core/buddy';
import * as C from '../core/chess';
import { levels, opening, status } from '../core/levels';
import type { Move, TreeNode } from '../core/types';
import { addMistake } from '../core/user';
import { useNextKey } from '../hooks/useNextKey';
import { label, lineText, otherSide, plural, RATING, readJson, rememberOpening, splitSans, userIndex, writeJson } from '../lib/chessText';
import { engineLabel, judge, verdictText, verdictTitle, type Verdict } from '../lib/judge';
import { pickWeighted, positionPool, type PoolPosition } from '../lib/positions';
import type { Card } from '../lib/speech';

const KEY = 'openingLab.positions.v1';
interface Seen {
  /** misses, times shown, last time */ m?: number;
  s?: number;
  t?: number;
}
type Memory = Record<string, Record<string, Seen>>;
type Feedback =
  | { kind: 'right' | 'alt' | 'fixed'; node: TreeNode; played: Move }
  | { kind: 'checking'; san: string }
  | { kind: 'also'; san: string; verdict: Verdict }
  | { kind: 'wrong'; san: string; played: Move; sibling?: TreeNode; verdict?: Verdict | null };
export const inRepertoire = (n: TreeNode) => n.rating === 'best' || n.rating === 'good' || n.rating === 'gambit';

export function Positions({ op: opId }: { op: string }) {
  const op = opening(opId),
    user = userIndex(op);
  const [pool, learnedOnly] = usePool(op.id),
    recent = useRef<string[]>([]);
  const pick = () => {
    const memory = readJson<Memory>(KEY, {})[op.id] || {},
      now = Date.now();
    const p = pickWeighted(pool, ({ key }) => {
      if (recent.current.includes(key) && pool.length > recent.current.length) return 0;
      const s = memory[key] || {},
        days = s.t ? (now - s.t) / 864e5 : 30;
      return ((1 + 3 * Math.min(5, s.m || 0)) * (1 + Math.min(3, days / 3))) / (1 + 0.4 * (s.s || 0));
    });
    recent.current = [...recent.current, p.key].slice(-Math.max(1, Math.min(6, pool.length - 1)));
    return p;
  };
  const [p, setP] = useState<PoolPosition | null>(() => (pool.length ? pick() : null)),
    [fb, setFb] = useState<Feedback | null>(null),
    [hint, setHint] = useState(false);
  const [score, setScore] = useState({ right: 0, wrong: 0 }),
    [shake, setShake] = useState(0);
  useEffect(() => {
    rememberOpening(op.id);
    if (!pool.length) location.hash = `#levels-${op.id}`;
  }, [op.id, pool.length]);
  const done = fb?.kind === 'right' || fb?.kind === 'alt' || fb?.kind === 'fixed',
    wrong = fb?.kind === 'wrong';
  const next = () => {
    setP(pick());
    setFb(null);
    setHint(false);
  };
  useNextKey(done, next);
  if (!p) return null;

  const { step, prev, ply: k } = p,
    asking = !done && !wrong && fb?.kind !== 'checking';
  function record(ok: boolean) {
    const all = readJson<Memory>(KEY, {}),
      mine = (all[op.id] ||= {}),
      s = (mine[p!.key] ||= {});
    s.s = (s.s || 0) + 1;
    s.t = Date.now();
    if (!ok) s.m = (s.m || 0) + 1;
    else if (s.m) s.m = Math.max(0, s.m - 0.5);
    writeJson(KEY, all);
    answered(op.id, p!.key, ok, { right: step.node.san, why: step.node.why, ply: k, level: p!.level });
    setScore(x => (ok ? { ...x, right: x.right + 1 } : { ...x, wrong: x.wrong + 1 }));
  }
  async function onMove(from: number, to: number) {
    const played = { from, to },
      san = C.san(step.before, played),
      here = (n: TreeNode) => C.sq(n.from) === from && C.sq(n.to) === to;
    const hit = [step.node, ...step.siblings.filter(inRepertoire)].find(here);
    if (hit) {
      if (!wrong) record(true);
      return setFb({ kind: wrong ? 'fixed' : hit === step.node ? 'right' : 'alt', node: hit, played });
    }
    const sibling = step.siblings.find(here);
    let verdict: Verdict | null = null;
    if (!sibling && !wrong) {
      setFb({ kind: 'checking', san });
      verdict = await judge(step.before, played, step);
      if (verdict?.verdict === 'good') return setFb(now => (now?.kind === 'checking' ? { kind: 'also', san, verdict: verdict! } : now));
    }
    if (!wrong) {
      record(false);
      addMistake({ op: op.id, sans: p!.key, wrong: san, right: step.node.san, why: step.node.why, ply: k, level: p!.level });
    }
    setFb({ kind: 'wrong', san, played, sibling, verdict });
    setShake(s => s + 1);
  }

  const cards: Card[] = [];
  if (prev)
    cards.push({ icon: 'info', label: `${otherSide(op)} just played ${label(k - 1, prev.node.san)}`, why: asking ? [] : [prev.node.why] });
  if (asking && fb?.kind !== 'also')
    cards.push({
      turn: true,
      top: 'Your move',
      why: [hint ? 'The orange square is the piece to move. Where does it go?' : 'What does your repertoire play here?'],
    });
  else if (fb?.kind === 'checking') cards.push({ icon: 'info', label: `Checking ${label(k, fb.san)} with ${engineLabel()}…` });
  else if (fb?.kind === 'also')
    cards.push({
      tone: 'also',
      icon: 'info',
      label: verdictTitle(label(k, fb.san), fb.verdict),
      why: [verdictText(fb.san, step.node.san, fb.verdict), 'No mistake counted. Now find the move your repertoire plays.'],
    });
  else if (fb?.kind === 'wrong') cards.push(wrongCard(fb, k, step.node));
  else if (fb) {
    const more = p.lines.length - 2;
    cards.push({
      tone: 'correct',
      icon: 'check',
      label: `${label(k, fb.node.san)}${fb.kind === 'fixed' ? ', now you have it' : fb.kind === 'alt' ? ' is also in your repertoire' : ' is right'}`,
      why: [fb.node.why, `From ${p.lines.slice(0, 2).join(', ')}${more > 0 ? ` and ${more} more` : ''}.`],
    });
  }
  const sans = splitSans(p.key),
    total = score.right + score.wrong;
  return (
    <PlayScreen
      mode="positions"
      back={{ href: `#levels-${op.id}`, label: op.name }}
      title="Random positions"
      startFlipped={user === 1}
      shake={shake}
      cards={cards}
      note={`${pool.length} positions`}
      board={{
        pos: done ? C.apply(step.before, fb.played) : step.before,
        last: done ? fb.played : prev,
        interactive: !done && fb?.kind !== 'checking',
        onMove,
        marks: hint && asking ? { [step.from]: 'hint' } : undefined,
        arrows: wrong
          ? [
              { from: step.from, to: step.to, kind: 'good' },
              { ...fb.played, kind: 'bad' },
            ]
          : [],
      }}
      mark={done ? { sq: fb.played.to, ok: true } : wrong ? { sq: fb.played.to, ok: false } : null}
      score={{ num: score.right, sub: `right, ${score.wrong} wrong`, percent: total ? (100 * score.right) / total : 0 }}
      context={{
        mode: 'quiz',
        op: op.id,
        sans,
        next: { san: step.node.san, why: step.node.why, mine: true },
        prev: prev ? { san: prev.node.san, why: prev.node.why } : null,
        hidden: asking || fb?.kind === 'checking',
      }}
      actions={
        done ? (
          <>
            <a className="btn" href={`#mix-${op.id}`}>
              Play a full line
            </a>
            <button className="btn btn-go grow" type="button" onClick={next}>
              Next position
              <Icon name="next" />
            </button>
          </>
        ) : (
          <>
            <button className="btn" type="button" onClick={next}>
              Skip
            </button>
            <button className="btn btn-go grow" type="button" disabled={!asking} onClick={() => setHint(true)}>
              Give me a hint
            </button>
          </>
        )
      }
    >
      <p className="mix-moves" aria-label="Moves so far">
        {lineText(sans) || 'Starting position'}
      </p>
      <p className="sub">{`${plural(pool.length, 'position')} from ${learnedOnly ? 'the lines you have learned' : 'every line of this opening'}. The ones you miss come back more often.`}</p>
    </PlayScreen>
  );
}
function usePool(opId: string): [PoolPosition[], boolean] {
  const [value] = useState((): [PoolPosition[], boolean] => {
    const states = levels(opId).map((_, i) => status(opId, i)),
      only = !states.every(s => s.passed) && states.some(s => s.learned);
    return [positionPool(opening(opId), only), only];
  });
  return value;
}
/** The same red card for random positions and random lines. */
export const wrongCard = (fb: { san: string; sibling?: TreeNode; verdict?: Verdict | null }, ply: number, main: TreeNode): Card => ({
  tone: 'wrong',
  icon: 'x',
  label: fb.sibling
    ? `${label(ply, fb.sibling.san)} is a ${RATING[fb.sibling.rating].toLowerCase()}`
    : fb.verdict
      ? verdictTitle(label(ply, fb.san), fb.verdict)
      : 'Not your repertoire move',
  why: [
    ...(fb.sibling ? [fb.sibling.why] : fb.verdict ? [verdictText(fb.san, main.san, fb.verdict)] : []),
    `Your move here is **${label(ply, main.san)}** (green arrow): ${main.why} Play it to continue.`,
  ],
});
