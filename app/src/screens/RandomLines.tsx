/* Random full lines: the opponent can play any move your repertoire covers, so you never know which line is coming.
   Positions you miss, and lines you have not met yet, come up more often. */
import { useEffect, useMemo, useState } from 'react';
import { PlayScreen } from '../components/PlayScreen';
import { react } from '../core/buddy';
import * as C from '../core/chess';
import { opening } from '../core/levels';
import type { Move, TreeNode } from '../core/types';
import { useDelay } from '../hooks/useTimers';
import { isBad, label, lineText, pace, plural, RATING, readJson, rememberOpening, userIndex, writeJson } from '../lib/chessText';
import { engineLabel, judge, verdictText, verdictTitle, type Verdict } from '../lib/judge';
import { pickWeighted } from '../lib/positions';
import type { Card } from '../lib/speech';
import { inRepertoire, wrongCard } from './Positions';

const KEY = 'openingLab.mix.v1';
interface Memory {
  miss: Record<string, number>;
  pick: Record<string, number>;
  lines: Record<string, number>;
  games: number;
}
const remember = (op: string, change?: (m: Memory) => void): Memory => {
  const all = readJson<Record<string, Memory>>(KEY, {}),
    mine = (all[op] ||= { miss: {}, pick: {}, lines: {}, games: 0 });
  if (change) {
    change(mine);
    writeJson(KEY, all);
  }
  return mine;
};
const countLines = (n: TreeNode): number => (n.replies.length ? n.replies.reduce((a, r) => a + countLines(r), 0) : 1);
/** Misses anywhere below a move, so the opponent steers toward your weak lines. */
const missesBelow = (m: Memory, n: TreeNode, path: string[]): number => {
  const here = [...path, n.san];
  return (m.miss[here.join(' ')] || 0) + n.replies.reduce((a, r) => a + missesBelow(m, r, here), 0);
};

type Good = { kind: 'correct' | 'fixed'; node: TreeNode; ply: number };
type Feedback =
  | Good
  | { kind: 'theirs'; node: TreeNode; ply: number; before: Good | null }
  | { kind: 'checking'; san: string }
  | { kind: 'also'; san: string; verdict: Verdict }
  | { kind: 'wrong'; san: string; played: Move; sibling?: TreeNode; verdict?: Verdict | null };

export function RandomLines({ op: opId }: { op: string }) {
  const op = opening(opId),
    user = userIndex(op),
    total = useMemo(() => op.tree.reduce((n, r) => n + countLines(r), 0), [op]);
  const [nodes, setNodes] = useState<TreeNode[]>([]),
    [fb, setFb] = useState<Feedback | null>(null),
    [hint, setHint] = useState(false),
    [misses, setMisses] = useState(0),
    [shake, setShake] = useState(0);
  const [score, setScore] = useState({ right: 0, wrong: 0, games: 0 });
  useEffect(() => rememberOpening(op.id), [op.id]);

  const ply = nodes.length,
    lastNode = nodes[ply - 1],
    kids = lastNode ? lastNode.replies : op.tree,
    path = nodes.map(n => n.san),
    mine = ply % 2 === user;
  const { pos, last } = useMemo(() => {
    let p = C.start(),
      m: Move | null = null;
    for (const n of nodes) {
      m = { from: C.sq(n.from), to: C.sq(n.to) };
      p = C.apply(p, m);
    }
    return { pos: p, last: m };
  }, [nodes]);
  const options = kids.filter(inRepertoire),
    done = !kids.length || (mine && !options.length),
    main = !done && mine ? options[0] : undefined,
    wrong = fb?.kind === 'wrong';
  const play = (n: TreeNode, next: Feedback) => {
    setNodes([...nodes, n]);
    setFb(next);
    setHint(false);
  };
  const newGame = () => {
    setNodes([]);
    setFb(null);
    setHint(false);
    setMisses(0);
  };

  useDelay(
    () => {
      const m = remember(op.id),
        key = path.join(' ');
      // every line about equally likely, more often where you made mistakes, less often where you have just been
      const n = pickWeighted(
        kids,
        x => (countLines(x) * (1 + 2 * Math.min(5, missesBelow(m, x, path)))) / (1 + 0.5 * (m.pick[`${key}>${x.san}`] || 0)),
      );
      remember(op.id, x => {
        const id = `${key}>${n.san}`;
        x.pick[id] = (x.pick[id] || 0) + 1;
      });
      play(n, { kind: 'theirs', node: n, ply, before: fb?.kind === 'correct' || fb?.kind === 'fixed' ? fb : null });
    },
    !done && !mine ? pace(ply ? 800 : 400) : null,
    [nodes],
  );
  useEffect(() => {
    if (!done || !ply) return;
    setScore(s => ({ ...s, games: s.games + 1 }));
    remember(op.id, m => {
      m.games = (m.games || 0) + 1;
      if (lastNode?.line) m.lines[lastNode.line] = (m.lines[lastNode.line] || 0) + 1;
    });
    // oxlint-disable-next-line react/exhaustive-deps
  }, [done]);

  async function onMove(from: number, to: number) {
    if (!main || fb?.kind === 'checking') return;
    const here = (n: TreeNode) => C.sq(n.from) === from && C.sq(n.to) === to,
      hit = options.find(here),
      played = { from, to };
    if (hit) {
      if (!wrong) setScore(s => ({ ...s, right: s.right + 1 }));
      react('good');
      return play(hit, { kind: wrong ? 'fixed' : 'correct', node: hit, ply });
    }
    const sibling = kids.find(here),
      san = C.san(pos, played);
    let verdict: Verdict | null = null;
    if (sibling) react('mistake');
    else {
      setFb({ kind: 'checking', san });
      verdict = await judge(pos, played, { from: C.sq(main.from), to: C.sq(main.to) });
      if (verdict?.verdict === 'good') return setFb(now => (now?.kind === 'checking' ? { kind: 'also', san, verdict: verdict! } : now));
    }
    if (!wrong) {
      setScore(s => ({ ...s, wrong: s.wrong + 1 }));
      setMisses(n => n + 1);
      remember(op.id, m => {
        const key = path.join(' ');
        m.miss[key] = (m.miss[key] || 0) + 1;
      });
    }
    setFb(now => (sibling || now?.kind === 'checking' ? { kind: 'wrong', san, played, sibling, verdict } : now));
    setShake(s => s + 1);
  }

  const cards: Card[] = [];
  if (fb?.kind === 'theirs') {
    if (fb.before) cards.push({ tone: 'correct', icon: 'check', label: `${label(fb.before.ply, fb.before.node.san)} is right` });
    const bad = isBad(fb.node.rating);
    cards.push({
      tone: bad ? 'wrong' : undefined,
      icon: 'info',
      label: `They played ${label(fb.ply, fb.node.san)}${bad ? `, a ${RATING[fb.node.rating].toLowerCase()}. Punish it!` : ''}`,
      why: [fb.node.why],
    });
  } else if (fb?.kind === 'correct' || fb?.kind === 'fixed')
    cards.push({
      tone: 'correct',
      icon: 'check',
      label: `${label(fb.ply, fb.node.san)}${fb.kind === 'correct' ? ' is right' : ', now you have it'}`,
      why: [fb.node.why],
    });
  else if (fb?.kind === 'checking') cards.push({ icon: 'info', label: `Checking ${label(ply, fb.san)} with ${engineLabel()}…` });
  else if (fb?.kind === 'also')
    cards.push({
      tone: 'also',
      icon: 'info',
      label: verdictTitle(label(ply, fb.san), fb.verdict),
      why: [
        verdictText(fb.san, main!.san, fb.verdict),
        `No mistake counted. Your repertoire plays ${main!.san}, so play that to continue.`,
      ],
    });
  else if (fb?.kind === 'wrong') cards.push(wrongCard(fb, ply, main!));
  if (done) {
    const met = Object.keys(remember(op.id).lines).length;
    cards.push({
      tone: 'correct',
      icon: 'check',
      label: `End of the line${lastNode?.line ? `: ${lastNode.line}` : ''}`,
      why: [
        `${misses ? `You made ${plural(misses, 'mistake')} in this game; this line will come back more often.` : 'No mistakes in this game.'} You have met ${met} of the ${total} lines in this repertoire.`,
      ],
    });
  } else if (mine && (!fb || ['theirs', 'correct', 'fixed'].includes(fb.kind)))
    cards.push({
      turn: true,
      top: 'Your move',
      why: [hint ? 'The orange square is the piece to move. Where does it go?' : 'What does your repertoire play here?'],
    });

  const answers = score.right + score.wrong,
    goodNow = fb?.kind === 'correct' || fb?.kind === 'fixed';
  return (
    <PlayScreen
      mode="mix"
      back={{ href: `#levels-${op.id}`, label: op.name }}
      title="Random full lines"
      startFlipped={user === 1}
      shake={shake}
      cards={cards}
      note={score.games ? `${plural(score.games, 'game')} played` : ''}
      board={{
        pos,
        last,
        interactive: !done && mine,
        onMove,
        marks: hint && main ? { [C.sq(main.from)]: 'hint' } : undefined,
        arrows:
          wrong && main
            ? [
                { from: C.sq(main.from), to: C.sq(main.to), kind: 'good' },
                { ...fb.played, kind: 'bad' },
              ]
            : last
              ? [last]
              : [],
      }}
      mark={wrong ? { sq: fb.played.to, ok: false } : goodNow && last ? { sq: last.to, ok: true } : null}
      score={{ num: score.right, sub: `right, ${score.wrong} wrong`, percent: answers ? (100 * score.right) / answers : 0 }}
      context={{
        mode: 'quiz',
        op: op.id,
        sans: path,
        next: main ? { san: main.san, why: main.why, mine: true } : null,
        prev: lastNode && mine ? { san: lastNode.san, why: lastNode.why } : null,
        hidden: !wrong && !!main,
      }}
      actions={
        done ? (
          <>
            <a className="btn" href={`#levels-${op.id}`}>
              All levels
            </a>
            <button className="btn btn-go grow" type="button" onClick={newGame}>
              Next game
            </button>
          </>
        ) : mine ? (
          <>
            <button className="btn" type="button" onClick={newGame}>
              New game
            </button>
            <button className="btn btn-go grow" type="button" disabled={hint} onClick={() => setHint(true)}>
              Give me a hint
            </button>
          </>
        ) : null
      }
    >
      <p className="sub">
        {'Your opponent can play '}
        <b>any</b>
        {' move your repertoire covers, so you never know which line is coming. Lines you miss come back more often.'}
      </p>
      <p className="mix-moves" aria-label="Moves so far">
        {lineText(path) || 'Starting position'}
      </p>
      {!done && !mine && <p className="sub">Your opponent is choosing a move…</p>}
    </PlayScreen>
  );
}
