/* The report: the habits that cost you games, when mistakes happen, your clock, your openings. */
import { useEffect, useReducer } from 'react';
import {
  compare,
  currentJob,
  HABITS,
  latest,
  previous,
  summary,
  type HabitItem,
  type HabitKey,
  type OpeningStat,
  type Report as ReportData,
  type Summary,
  type Week,
} from '../core/analyze';
import { opening } from '../core/levels';
import { lineText, percent, playSans, plural, sideName, splitSans, findSan } from '../lib/chessText';
import * as C from '../core/chess';
import { day, habitText, MistakeBoard, SITE } from '../lib/games';
import { BarRow } from './Check';
import { moveCode } from './Explore';

const WORDS = ['No', 'One', 'Two', 'Three'];
export function Report() {
  const rep = latest(),
    job = currentJob(),
    running = !!job && !!rep && job.state === 'running' && job.meta.id === rep.id,
    [, repaint] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    if (!rep) location.hash = '#games';
  }, [rep]);
  useEffect(
    () =>
      running
        ? job!.on(j => {
            if (j.state === 'done') repaint();
          })
        : undefined,
    [running, job],
  );
  if (!rep) return null;
  const S = summary(rep),
    games = rep.games.length,
    k = S.top.length,
    cost = S.union.length,
    R = S.results,
    dates = rep.games.map(g => g.date).filter(d => d != null);
  const title = !games
    ? 'No games checked yet'
    : !k
      ? 'No mistake keeps coming back'
      : cost
        ? `${WORDS[k]}${k === 1 ? ' habit cost you ' : ' habits cost you '}${plural(cost, 'game')}`
        : `${WORDS[k]}${k === 1 ? ' habit keeps' : ' habits keep'} coming back`;
  const lede = `You won ${R.win}, drew ${R.draw} and lost ${R.loss}.${cost ? ` In ${cost} of these games, one of the habits below decided the result. Fix them first.` : k ? ' These are the mistakes you make most often.' : ' Check more games to find patterns.'}`;
  const used = new Set<string>(),
    before = previous(rep),
    change = compare(rep, before);
  return (
    <div className="wrap mx">
      {running && (
        <div className="mx-banner">
          <div>
            <strong>{`Still checking: ${job!.done} of ${job!.total} games done`}</strong>
            <span>This report grows as the rest finish.</span>
          </div>
          <a className="btn" href="#check">
            See the progress
          </a>
        </div>
      )}
      <div className="mx-head">
        <div>
          <span className="sub">{`${rep.user} on ${SITE[rep.site]}, ${plural(games, 'game')}${dates.length ? `, ${day(Math.min(...dates))} to ${day(Math.max(...dates))}` : ''}`}</span>
          <h1 className="page-title">{title}</h1>
          <p className="mx-lede">{lede}</p>
        </div>
        <div className="actionbar">
          {k > 0 && (
            <a className="btn btn-go" href="#plan">
              Start my training plan
            </a>
          )}
          <a className="btn" href="#games">
            Check other games
          </a>
        </div>
      </div>
      {k > 0 && (
        <section aria-labelledby="hb-h" className="mx-sec">
          <h2 id="hb-h" className="mx-h2">
            Your habits, most costly first
          </h2>
          <div className="mx-cards">
            {S.top.map((h, i) => {
              // each card shows a different position if it can
              const example = S.items[h].find(x => !used.has(x.key)) || S.items[h][0];
              if (example) used.add(example.key);
              return <HabitCard key={h} habit={h} S={S} rank={i} example={example} />;
            })}
          </div>
        </section>
      )}
      {S.total >= 5 && <When S={S} games={games} />}
      <div className="mx-three mx-sec">
        <Stages S={S} />
        {S.clock.any && <Clock S={S} />}
        {S.weeks.length >= 2 && <Weeks weeks={S.weeks} />}
      </div>
      <section className="box mx-sec mx-table" aria-labelledby="op-h">
        <h2 id="op-h">Your openings</h2>
        <div className="mx-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">Opening</th>
                <th scope="col" className="tnum">
                  Games
                </th>
                <th scope="col" className="tnum">
                  Your score
                </th>
                <th scope="col">Where it goes wrong</th>
                <th scope="col">
                  <span className="visually-hidden">Action</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {S.openings.map(o => (
                <OpeningRow key={o.key} o={o} />
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {S.surprises.length > 0 && (
        <section className="box mx-sec" aria-labelledby="su-h">
          <h2 id="su-h">Moves your opponents surprised you with</h2>
          <p className="sub">These left your lessons. See the best answer to each.</p>
          {S.surprises.map(x => (
            <div key={x.op + x.sans} className="opp-row">
              <div>
                <b>{lineText(splitSans(x.sans))}</b>
                <span>{`${opening(x.op).name}, ${plural(x.n, 'game')}${x.lost ? `, lost ${x.lost}` : ''}`}</span>
              </div>
              <a className="btn" href={exploreHref(x.op, splitSans(x.sans))}>
                See my best answer
              </a>
            </div>
          ))}
        </section>
      )}
      {S.smaller.length > 0 && (
        <section className="mx-sec" aria-labelledby="sm-h">
          <h2 id="sm-h" className="mx-h2">
            Smaller patterns
          </h2>
          <div className="mx-small">
            {S.smaller.map(h => (
              <a key={h} className="mx-sm" href={`#habit-${h}`}>
                <strong>{S.stat[h].count}</strong>
                <span className="t">{HABITS[h].short}</span>
                <span className="sub">{habitText(h, S)}</span>
              </a>
            ))}
          </div>
        </section>
      )}
      {before && change && change.length > 0 && <Compare change={change} before={before} />}
    </div>
  );
}
function exploreHref(op: string, sans: string[]) {
  let pos = C.start();
  const path: string[] = [];
  for (const s of sans) {
    const m = findSan(pos, s);
    if (!m) break;
    path.push(moveCode(m));
    pos = C.apply(pos, m);
  }
  return `#explore-${op}-m-${path.join('-')}`;
}
function HabitCard({ habit, S, rank, example }: { habit: HabitKey; S: Summary; rank: number; example?: HabitItem }) {
  const H = HABITS[habit],
    items = S.items[habit],
    count = S.stat[habit].count;
  return (
    <article className="mx-card">
      {example && playSans(splitSans(example.m.sans)) ? (
        <div className="mx-card-board">
          <MistakeBoard item={example} />
        </div>
      ) : (
        <div className="mx-card-num">
          <strong>{count}</strong>
          <span>{H.short.toLowerCase()}</span>
        </div>
      )}
      <div className="mx-card-body">
        <span className={`mx-rank c-${H.tone}`}>{['1. Costs you the most', '2. Next most costly', '3. Also costly'][rank]}</span>
        <h3>{H.title}</h3>
        <p>{habitText(habit, S, example)}</p>
        <div className="mx-card-acts">
          <a className="btn" href={`#habit-${habit}`}>{`See all ${Math.max(count, items.length)}`}</a>
          {H.drill && items.length > 0 && (
            <a className="mx-link" href={`#fix-${habit}-0`}>
              Train them
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
function When({ S, games }: { S: Summary; games: number }) {
  const { band: b, bookEnd: end } = S,
    most = Math.max(1, ...S.hist);
  return (
    <section className="box mx-sec" aria-labelledby="wh-h">
      <div className="box-head">
        <div>
          <h2 id="wh-h">When your mistakes happen</h2>
          <p className="sub">{`${end ? `Your lessons cover you until move ${end} on average. ` : ''}Most of your big mistakes come at moves ${b.from} to ${b.to}.${end && b.from > end ? ' That is where to study next.' : ''}`}</p>
        </div>
        <span className="sub">{`Big mistakes by move number, all ${plural(games, 'game')}`}</span>
      </div>
      <div className="mx-when">
        <div className="mx-band" style={{ left: `${(b.from - 1) * 2}%`, width: `${(b.to - b.from + 1) * 2}%` }}>
          <span>{`Moves ${b.from} to ${b.to}: ${b.share}% of your mistakes`}</span>
        </div>
        {!!end && <div className="mx-bookend" style={{ left: `${Math.min(49, end) * 2}%` }} />}
        <div className="mx-hist" role="img" aria-label={`Big mistakes by move number. The most come at moves ${b.from} to ${b.to}.`}>
          {S.hist.map((n, i) => (
            <span
              key={i}
              className={i + 1 >= b.from && i + 1 <= b.to ? 'hot' : ''}
              style={{ height: `${Math.max(2, Math.round((n / most) * 100))}%` }}
            />
          ))}
        </div>
        <div className="mx-axis">
          <span>Move 1</span>
          <span>10</span>
          <span>20</span>
          <span>30</span>
          <span>40</span>
          <span>50+</span>
        </div>
      </div>
      {!!end && (
        <p className="mx-legend">
          <span className="mx-dash" aria-hidden="true" />
          <span>Where your lessons usually end</span>
        </p>
      )}
    </section>
  );
}
function Stages({ S }: { S: Summary }) {
  const { opening: a, middlegame: b, endgame: c } = S.phases,
    most = Math.max(a, b, c, 1),
    worst = b >= a && b >= c ? 'middlegame' : c >= a ? 'endgame' : 'opening';
  return (
    <section className="box" aria-labelledby="ph-h">
      <h2 id="ph-h">Big mistakes per game, by stage</h2>
      <div className="mx-bars">
        {(
          [
            ['Opening, moves 1 to 12', a],
            ['Middlegame', b],
            ['Endgame', c],
          ] as const
        ).map(([name, n]) => (
          <BarRow key={name} name={name} value={(n / S.n).toFixed(1)} width={percent(n, most)} tone="ink" />
        ))}
      </div>
      <p className="sub">{S.total ? `The ${worst} is where your games go wrong.` : 'No big mistakes found.'}</p>
    </section>
  );
}
function Clock({ S: { clock: c } }: { S: Summary }) {
  const advice =
    c.left20 != null && c.left20 >= 40 && (c.fastShare || 0) >= 50
      ? 'You are not short of time. You have time to check before moving.'
      : c.lostOnTime >= 2
        ? 'Time trouble costs you games. Play your opening moves faster: you know them.'
        : 'Use your time on the moves after your lessons end.';
  return (
    <section className="box" aria-labelledby="ck-h">
      <h2 id="ck-h">You and the clock</h2>
      <dl className="mx-dl">
        {c.fastShare != null && (
          <div>
            <dt>Big mistakes made in under 5 seconds</dt>
            <dd>{`${c.fastShare}%`}</dd>
          </div>
        )}
        <div>
          <dt>Games lost on time</dt>
          <dd>{c.lostOnTime}</dd>
        </div>
        {c.left20 != null && (
          <div>
            <dt>Time left at move 20, on average</dt>
            <dd>{`${c.left20}%`}</dd>
          </div>
        )}
      </dl>
      <p className="sub">{advice}</p>
    </section>
  );
}
function Weeks({ weeks }: { weeks: Week[] }) {
  const rates = weeks.map(w => w.mistakes / w.games),
    high = Math.max(0.5, ...rates),
    a = rates[0].toFixed(1),
    b = rates[rates.length - 1].toFixed(1);
  const points = rates.map((v, i) => [10 + i * (280 / (rates.length - 1)), Math.round(105 - (v / high) * 90)]);
  return (
    <section className="box" aria-labelledby="tr-h">
      <h2 id="tr-h">Week by week</h2>
      <p>
        {'Big mistakes per game went from '}
        <strong>{a}</strong>
        {' to '}
        <strong>{b}</strong>
        {+b < +a ? '. Keep going.' : '.'}
      </p>
      <svg className="mx-trend" viewBox="0 0 300 120" role="img" aria-label={`Big mistakes per game, week by week, from ${a} to ${b}`}>
        <line x1="0" y1="110" x2="300" y2="110" />
        <polyline points={points.map(p => p.join(',')).join(' ')} />
        {points.map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="4" />
        ))}
      </svg>
      <div className="mx-axis2">
        <span>{`Week of ${day(weeks[0].t)}`}</span>
        <span>{`Week of ${day(weeks[weeks.length - 1].t)}`}</span>
      </div>
    </section>
  );
}
function OpeningRow({ o }: { o: OpeningStat }) {
  const op = o.op ? opening(o.op) : null,
    side = op
      ? `As ${sideName(op)}`
      : o.color
        ? `As ${o.color === 'white' ? 'White' : 'Black'}, not in your lessons`
        : 'Not in your lessons';
  const leaves = Object.entries(o.left)
      .sort((a, b) => b[1] - a[1])[0]?.[0]
      .split('|'),
    [habit, stat] = Object.entries(o.cats).sort((a, b) => b[1].n - a[1].n)[0] || [];
  const where = leaves
    ? `You leave the lesson at move ${Math.floor(+leaves[0] / 2) + 1} with ${leaves[1]}. Your lesson move is ${leaves[2]}.`
    : stat
      ? `${HABITS[habit as HabitKey].short}, around move ${[...stat.moves].sort((a, b) => a - b)[Math.floor(stat.moves.length / 2)]}`
      : 'No big mistakes here';
  return (
    <tr>
      <th scope="row">
        {op ? op.name : o.name}
        <span>{side}</span>
      </th>
      <td className="tnum">{o.games}</td>
      <td className="tnum">
        <b>{`${percent(o.pts, o.games)}%`}</b>
      </td>
      <td>{where}</td>
      <td>{op ? <a href={leaves ? '#fix-book-0' : `#levels-${op.id}`}>Train it</a> : <a href="#openings">Find a lesson</a>}</td>
    </tr>
  );
}
export function Compare({ change, before }: { change: NonNullable<ReturnType<typeof compare>>; before: ReportData }) {
  return (
    <section className="box mx-sec" aria-labelledby="cm-h">
      <div>
        <h2 id="cm-h">Since your last check</h2>
        <p className="sub">{`${day(before.at)} compared with now, per 10 games`}</p>
      </div>
      <table className="mx-cmp">
        <thead>
          <tr>
            <th scope="col">Habit</th>
            <th scope="col" className="tnum">
              Before
            </th>
            <th scope="col" className="tnum">
              Now
            </th>
          </tr>
        </thead>
        <tbody>
          {change.map(c => (
            <tr key={c.key}>
              <th scope="row">{HABITS[c.key].short}</th>
              <td className="tnum">{c.before}</td>
              <td className={`tnum ${c.now < c.before ? 'better' : c.now > c.before ? 'worse' : ''}`}>{c.now}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="sub">Green means fewer than before. Red means more.</p>
    </section>
  );
}
