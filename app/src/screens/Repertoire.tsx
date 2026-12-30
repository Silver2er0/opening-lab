/* "Whatever they play": every reply in the book and your answer to each, as a tree you can open. */
import type { ReactNode } from 'react';
import { Chip } from '../components/PlayScreen';
import { levels } from '../core/levels';
import type { Opening, TreeNode } from '../core/types';
import { label, otherSide, userIndex } from '../lib/chessText';

export function Repertoire({ op }: { op: Opening }) {
  const list = levels(op.id),
    user = userIndex(op),
    side = otherSide(op),
    leaf = new Map(list.map((l, i) => [l.steps[l.steps.length - 1].node, i]));
  const levelLink = (n: TreeNode) => {
    const i = leaf.get(n);
    return i === undefined ? null : <a className="rep-lvl" href={`#learn-${op.id}-${i}`}>{`Level ${i + 1}: ${list[i].name}`}</a>;
  };
  const firstLeaf = (n: TreeNode): TreeNode => (n.replies.length ? firstLeaf(n.replies[0]) : n);
  const link = (path: TreeNode[]) => `#explore-${op.id}${path.length ? `-m-${path.map(n => n.from + n.to).join('-')}` : ''}`;

  /** One stretch without a choice for the opponent, then every reply they have. */
  function branch(kids: TreeNode[], ply: number, path: TreeNode[], skipFirst = false): ReactNode {
    let chain: { n: TreeNode; ply: number }[] = [];
    const others: { n: TreeNode; ply: number }[] = [];
    while (kids.length && (ply % 2 === user || kids.length === 1)) {
      if (ply % 2 === user) others.push(...kids.slice(1).map(n => ({ n, ply })));
      chain.push({ n: kids[0], ply });
      path = [...path, kids[0]];
      kids = kids[0].replies;
      ply++;
    }
    if (skipFirst) chain = chain.slice(1);
    return (
      <>
        {chain.length > 0 && (
          <p className="rep-line">
            {chain.map(c => (
              <span key={c.ply}>
                <span className={c.ply % 2 === user ? 'you' : 'them'}>{label(c.ply, c.n.san)}</span>{' '}
              </span>
            ))}
          </p>
        )}
        {others.map(o => (
          <p key={`${o.ply}${o.n.san}`} className="rep-alt">
            {`Also in your lessons: ${label(o.ply, o.n.san)}, `}
            {levelLink(firstLeaf(o.n))}
          </p>
        ))}
        {!kids.length ? (
          <p className="rep-end">
            {levelLink(path[path.length - 1])}
            <a className="rep-ex" href={link(path)}>
              Explore from here
            </a>
          </p>
        ) : (
          <>
            <p className="rep-q">{`If ${side} plays…`}</p>
            <ul className="rep">
              {kids.map(k => {
                const r = k.replies[0];
                return (
                  <li key={k.san}>
                    <details>
                      <summary>
                        <span className="them">{label(ply, k.san)}</span>
                        <Chip rating={k.rating} />
                        {r && (
                          <>
                            <span className="rep-arrow" aria-hidden="true">
                              →
                            </span>
                            <span className="you">{label(ply + 1, r.san)}</span>
                            <span className="rep-why">{r.why}</span>
                          </>
                        )}
                      </summary>
                      <div className="rep-body">
                        {r ? branch(k.replies, ply + 1, [...path, k], true) : <p className="rep-end">{levelLink(k)}</p>}
                      </div>
                    </details>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </>
    );
  }
  const count = (kids: TreeNode[], ply: number): number =>
    kids.reduce((n, k) => n + (ply % 2 !== user ? 1 : 0) + count(k.replies, ply + 1), 0);
  return (
    <section className="repertoire" id="rep" aria-labelledby="rep-h">
      <h2 id="rep-h">Whatever they play</h2>
      <p className="sub">
        {`All ${count(op.tree, 0)} ${side} moves your lessons cover, and your answer to each. Open a move to see how the game goes on. For any other move, `}
        <a href={`#explore-${op.id}`}>Every possible move</a>
        {' shows the engine’s best answer.'}
      </p>
      {branch(op.tree, 0, [])}
    </section>
  );
}
