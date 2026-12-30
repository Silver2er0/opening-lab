/* One habit: how to fix it, and every position from your games where it happened. */
import { useEffect, useState } from 'react';
import { HABITS, latest, summary, type GameRow, type HabitItem, type HabitKey, type Report } from '../core/analyze';
import { Icon } from '../components/Icon';
import { label, percent, PIECE_NAME } from '../lib/chessText';
import { day, gameLink, gameMeta, gameName, habitText, isFixed, MistakeBoard, SPEED } from '../lib/games';
import { BarRow } from './Check';

const RESULT = { win: ['won', 'Won', 'won'], loss: ['lost', 'Lost', 'lost'], draw: ['drawn', 'Draw', 'draw'] } as const;
const capital = (s: string) => s[0].toUpperCase() + s.slice(1);

export function HabitPage({ habit }: { habit: string }) {
  const rep = latest(),
    key = habit as HabitKey,
    H = HABITS[key],
    [filter, setFilter] = useState(''),
    [all, setAll] = useState(false);
  useEffect(() => {
    if (!rep || !H) location.hash = rep ? '#report' : '#games';
  }, [rep, H]);
  if (!rep || !H) return null;
  const S = summary(rep),
    items = S.items[key],
    rank = S.top.indexOf(key),
    openings = new Map<string, number>();
  items.forEach(x => openings.set(gameName(x.g), (openings.get(gameName(x.g)) || 0) + 1));
  const chosen = filter ? items.filter(x => gameName(x.g) === filter) : items,
    shown = all || filter ? chosen : chosen.slice(0, 12),
    hang = key === 'hang';
  return (
    <div className="wrap mx">
      <div className="crumb">
        <a href="#report">
          <Icon name="back" />
          Back to the report
        </a>
      </div>
      <div className="mx-hab-head">
        <div>
          <span className={`mx-rank c-${H.tone}`}>{rank >= 0 ? `Habit ${rank + 1} of ${S.top.length}` : 'Smaller pattern'}</span>
          <h1 className="page-title">{H.title}</h1>
          <p className="mx-lede">{habitText(key, S)}</p>
        </div>
        {H.fix && (
          <section className="mx-fix" aria-labelledby="fx-h">
            <h2 id="fx-h">{hang ? 'The fix: a 3-second check' : 'The fix'}</h2>
            {hang && <p>Before you let go of the piece, ask:</p>}
            <ol>
              {H.fix.map(f => (
                <li key={f}>{f}</li>
              ))}
            </ol>
          </section>
        )}
      </div>
      <div className="prog-cols">
        <section aria-labelledby="ps-h" className="mx-poswrap">
          <div className="box-head">
            <h2 id="ps-h" className="mx-h2">
              {items.length ? 'From your games' : 'Your games'}
            </h2>
            {openings.size > 1 && (
              <div className="chips-row" role="group" aria-label="Filter by opening">
                <button
                  type="button"
                  className="mx-chip"
                  aria-pressed={!filter}
                  onClick={() => setFilter('')}
                >{`All ${items.length}`}</button>
                {[...openings]
                  .sort((a, b) => b[1] - a[1])
                  .map(([n, c]) => (
                    <button
                      key={n}
                      type="button"
                      className="mx-chip"
                      aria-pressed={n === filter}
                      onClick={() => setFilter(n)}
                    >{`${n} ${c}`}</button>
                  ))}
              </div>
            )}
          </div>
          {items.length ? (
            <div className="mk-grid mx-grid">
              {shown.map(x => (
                <PositionCard key={x.key} item={x} href={`#fix-${key}-${items.indexOf(x)}`} />
              ))}
            </div>
          ) : (
            <GameList habit={key} rep={rep} />
          )}
          {shown.length < chosen.length && (
            <button className="btn" type="button" onClick={() => setAll(true)}>{`Show ${chosen.length - shown.length} more`}</button>
          )}
        </section>
        {items.length > 0 && (
          <aside className="mx-side">
            {hang && <LostPieces items={items} />}
            {key === 'fast' && <Thinking items={items} />}
            {H.drill && (
              <section className="box mx-practise">
                <h2>{`Practise all ${items.length}`}</h2>
                <p>{`Each position comes back until you find a good move twice in a row.${H.slow ? ' The board waits 10 seconds before you can move.' : ''}`}</p>
                <a className="btn btn-go" href={`#fix-${key}-0${H.slow ? '-slow' : ''}`}>
                  Start practising
                </a>
              </section>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
function PositionCard({ item, href }: { item: HabitItem; href: string }) {
  const { m, g } = item,
    link = gameLink(g, m.ply),
    better = m.best && m.best !== m.played ? m.best : null;
  const then =
    m.cat === 'hang' && m.reply
      ? `Then ${m.reply} takes your ${PIECE_NAME[m.lost!]}.`
      : m.cat === 'mate'
        ? 'It allows checkmate.'
        : m.cat !== 'book' && m.reply
          ? `Your opponent answers ${m.reply}.`
          : '';
  return (
    <article className="mk-card mx-pos">
      <MistakeBoard item={item} />
      <div className="mk-body">
        <span className="mk-op">{`${gameName(g)}, move ${m.move}. ${SPEED[g.speed] || ''}, ${RESULT[g.result][0]}${g.date ? `, ${day(g.date)}` : ''}`}</span>
        <p className="mx-p">
          <b className="c-red">{`You played ${label(m.ply, m.played)}.`}</b>
          {` ${then}`}
        </p>
        {better && (
          <p className="mx-p">
            <b className="c-blue">{`Better: ${label(m.ply, better)}.`}</b>
            {` ${m.why || ''}`}
          </p>
        )}
        {isFixed(item.key) && (
          <span className="mx-cleared">
            <Icon name="check" />
            <span>Fixed: right twice in a row</span>
          </span>
        )}
        <div className="mx-card-acts">
          <a className="btn" href={href}>
            Try this position
          </a>
          {link && (
            <a
              className="mx-link"
              href={link}
              target="_blank"
              rel="noopener"
            >{`Open the game on ${/chess\.com/.test(link) ? 'Chess.com' : 'Lichess'}`}</a>
          )}
        </div>
      </div>
    </article>
  );
}
/** Habits without a position to train (king in the centre, time): the games themselves. */
function GameList({ habit, rep }: { habit: HabitKey; rep: Report }) {
  const has = (g: GameRow) => (habit === 'kingCentre' ? g.kingCentre : habit === 'time' ? g.lostOnTime : habit === 'slip' && g.slipped);
  return (
    <section className="box games-list">
      <h2>The games</h2>
      {rep.games.filter(has).map((g, i) => (
        <div key={i} className="g-row">
          <span className={`g-res r-${RESULT[g.result][2]}`}>{RESULT[g.result][1]}</span>
          <div className="g-main">
            <b>{gameName(g)}</b>
            <span>{`${gameMeta(g)}${g.date ? `, ${day(g.date)}` : ''}`}</span>
          </div>
          {gameLink(g) && (
            <a className="btn" href={gameLink(g)} target="_blank" rel="noopener">
              Open the game
            </a>
          )}
        </div>
      ))}
    </section>
  );
}
function LostPieces({ items }: { items: HabitItem[] }) {
  const count = (p: string) => items.filter(x => x.m.lost === p).length,
    pieces = ['b', 'n', 'r', 'q'].filter(count),
    most = Math.max(1, ...pieces.map(count)),
    pawns = items.filter(x => x.m.by === 'p').length;
  return (
    <>
      <section className="box">
        <h2>Which pieces you lose</h2>
        <div className="mx-bars">
          {pieces.map(p => (
            <BarRow key={p} name={capital(PIECE_NAME[p])} value={count(p)} width={percent(count(p), most)} tone="red" />
          ))}
        </div>
      </section>
      {pawns > 0 && (
        <section className="box">
          <h2>What takes them</h2>
          <p>
            <b>{`${pawns} of ${items.length}`}</b>
            {' were taken by a pawn. Before moving a piece forward, look at the pawns in front of it.'}
          </p>
        </section>
      )}
    </>
  );
}
function Thinking({ items }: { items: HabitItem[] }) {
  const mean = (f: (x: HabitItem) => number) => items.reduce((a, x) => a + f(x), 0) / items.length;
  return (
    <section className="box">
      <h2>Your clock in these moves</h2>
      <dl className="mx-dl">
        <div>
          <dt>Time you thought</dt>
          <dd>{`${mean(x => x.m.spent || 0).toFixed(1)} s`}</dd>
        </div>
        <div>
          <dt>Time you had left</dt>
          <dd>{`${Math.round(mean(x => x.m.left || 0))} s`}</dd>
        </div>
      </dl>
    </section>
  );
}
