/* My openings: what to do today, your openings and the ones you tried. New visitors see the welcome page. */
import { useState } from 'react';
import { Board } from '../components/Board';
import { Hello } from '../components/Hello';
import { Icon } from '../components/Icon';
import { InstallBanner } from '../components/InstallBanner';
import { MiniBoard } from '../components/MiniBoard';
import { Catalog, FavButton, Meter, openingPosition, passedCount } from '../components/Openings';
import { latest, planState, summary } from '../core/analyze';
import { dueCount, levels, opening, OPENINGS } from '../core/levels';
import { accuracy, favs, lastLesson, mistakes, settings, streak, tried } from '../core/user';
import { useDelay } from '../hooks/useTimers';
import { useUser } from '../hooks/useUser';
import { label, lastMoveOf, lastOpening, openingExists, positionAfter, RATING, sideName } from '../lib/chessText';
import { daysAgo } from '../lib/dates';
import { planDays, planHref, planToday } from '../lib/games';

export function Home() {
  useUser();
  const mine = favs().filter(openingExists),
    past = tried().filter(t => openingExists(t.id));
  if (!mine.length && !past.length) return <Welcome />;
  const run = streak();
  return (
    <div className="wrap dash">
      <section aria-label="Today">
        <div className="dash-hello">
          <Hello title="Today">
            {run > 1
              ? `${run} days in a row. Keep it going with one short session.`
              : run
                ? 'You practised today. Come back tomorrow to start a streak.'
                : 'One short session a day is enough to remember your lines.'}
          </Hello>
        </div>
        <div className="today-grid">
          <Today first={mine[0] || past[0].id} />
        </div>
      </section>
      <section aria-labelledby="fav-h">
        <div className="dash-head">
          <h2 id="fav-h">My openings</h2>
          <span className="sub">Tap the star on any opening to add it here.</span>
        </div>
        <div className="fav-grid">
          {mine.map(id => (
            <FavCard key={id} id={id} />
          ))}
          <a className="fav-add" href="#openings">
            <span className="fav-plus" aria-hidden="true">
              +
            </span>
            <strong>Add an opening</strong>
            <span>{`Pick from all ${OPENINGS.length}`}</span>
          </a>
        </div>
      </section>
      {past.length > 0 && (
        <section aria-labelledby="tried-h">
          <div className="dash-head">
            <h2 id="tried-h">Openings you’ve tried</h2>
            <span className="sub">Most recent first.</span>
          </div>
          <div className="table-box">
            <table className="tried">
              <thead>
                <tr>
                  {['Opening', 'You play', 'Last practised', 'Levels passed', 'Quiz accuracy'].map(h => (
                    <th key={h} scope="col">
                      {h}
                    </th>
                  ))}
                  <th scope="col">
                    <span className="visually-hidden">Favourite</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {past.map(t => {
                  const o = opening(t.id),
                    acc = accuracy(t.id);
                  return (
                    <tr key={t.id}>
                      <th scope="row">
                        <a href={`#levels-${o.id}`}>{o.name}</a>
                      </th>
                      <td>{sideName(o)}</td>
                      <td>{daysAgo(t.at)}</td>
                      <td className="tnum">{`${passedCount(o)} of ${levels(o.id).length}`}</td>
                      <td className="tnum">{acc === null ? '–' : `${acc}%`}</td>
                      <td className="c-star">
                        <FavButton op={o} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <InstallBanner />
    </div>
  );
}

interface CardProps {
  kind: string;
  tone: string;
  title: string;
  text: string;
  href: string;
  action: string;
  main?: boolean;
}
const TodayCard = ({ kind, tone, title, text, href, action, main }: CardProps) => (
  <div className="today-card">
    <span className={`tc-kind k-${tone}`}>{kind}</span>
    <strong>{title}</strong>
    <span className="tc-text">{text}</span>
    <a className={`btn${main ? ' btn-primary' : ''}`} href={href}>
      {action}
    </a>
  </div>
);
function Today({ first }: { first: string }) {
  const due = OPENINGS.map(o => ({ o, n: dueCount(o.id) }))
      .filter(x => x.n)
      .sort((a, b) => b.n - a.n),
    total = due.reduce((n, x) => n + x.n, 0),
    last = lastLesson(),
    bank = mistakes().length;
  const where = last?.where && openingExists(last.id) ? last.where : null,
    lvl = where && levels(last!.id)[where.i],
    quiz = where?.view === 'quiz';
  return (
    <>
      <ReportCard />
      {total ? (
        <TodayCard
          main
          kind="Review due"
          tone="due"
          title={`${total}${total === 1 ? ' line is due' : ' lines are due'}`}
          text={`From ${due
            .slice(0, 2)
            .map(x => x.o.name)
            .join(' and ')}${due.length > 2 ? ' and more' : ''}.`}
          href={`#review-${due[0].o.id}`}
          action="Review now"
        />
      ) : (
        <TodayCard
          kind="Reviews"
          tone="done"
          title="Nothing due"
          text="Lines you pass come back here on the right day."
          href={`#levels-${first}`}
          action="Learn a new level"
        />
      )}
      {lvl ? (
        <TodayCard
          kind="Continue"
          tone="go"
          title={`${opening(last!.id).name}, level ${where!.i + 1}`}
          text={lvl.name}
          href={`#${quiz ? 'quiz' : 'learn'}-${last!.id}-${where!.i}`}
          action={quiz ? 'Continue quiz' : 'Continue lesson'}
        />
      ) : (
        <TodayCard
          kind="Start"
          tone="go"
          title={opening(first).name}
          text="Begin with level 1."
          href={`#learn-${first}-0`}
          action="Start lesson"
        />
      )}
      {bank ? (
        <TodayCard
          kind="Mistake bank"
          tone="bank"
          title={`${bank}${bank === 1 ? ' position to fix' : ' positions to fix'}`}
          text="Moves you got wrong in quizzes. Get each right twice to clear it."
          href="#mistakes"
          action="Drill them"
        />
      ) : (
        <TodayCard
          kind="Punish"
          tone="pun"
          title="Mistakes from your openings"
          text="The computer blunders, you find the winning reply."
          href={`#punish-${first}`}
          action="Start"
        />
      )}
    </>
  );
}
/** Today's training from your last game report, or a reminder to check again after two weeks. */
function ReportCard() {
  const rep = latest();
  if (!rep || rep.partial || !rep.mistakes.length) return null;
  if (settings().reportRemind !== false && Date.now() > rep.at + 14 * 864e5)
    return (
      <TodayCard
        main
        kind="Check again"
        tone="due"
        title="Two weeks since your mistake report"
        text="Check your new games and see which habits are fading."
        href="#games"
        action="Check my games"
      />
    );
  const S = summary(rep);
  if (!S.top.length) return null;
  const i = planToday(rep),
    d = planDays(S)[i],
    done = !!planState(rep).done[i + 1];
  return (
    <TodayCard
      main={!done}
      kind="Your training plan"
      tone="go"
      title={`Day ${i + 1}: ${d.title}`}
      text={done ? 'Done for today. Come back tomorrow, or do it again.' : d.note}
      href={planHref(d, i)}
      action={done ? 'Do it again' : 'Start'}
    />
  );
}
function FavCard({ id }: { id: string }) {
  const o = opening(id),
    n = levels(id).length,
    passed = passedCount(o),
    due = dueCount(id),
    href = `#levels-${id}`;
  return (
    <article className="fav-card">
      <a className="fav-board" href={href} tabIndex={-1} aria-hidden="true">
        <MiniBoard pos={openingPosition(o)} flipped={o.userSide === 'black'} label="" />
      </a>
      <div className="fav-body">
        <div className="fav-top">
          <h3>
            <a href={href}>{o.name}</a>
          </h3>
          <FavButton op={o} />
        </div>
        <span className="fav-side">{`You play ${sideName(o)}, ${o.moves}`}</span>
        <div className="fav-prog">
          <Meter value={passed / n} />
          <span>{`${passed} of ${n}`}</span>
        </div>
        <span className={`fav-due${due ? ' is-due' : ''}`}>
          {due ? `${due}${due === 1 ? ' line due today' : ' lines due today'}` : 'Nothing due'}
        </span>
        <div className="fav-acts">
          <a className="btn btn-primary" href={href}>
            Continue
          </a>
          <a className="fav-link" href={`#tree-${id}`}>
            Whatever they play
          </a>
        </div>
      </div>
    </article>
  );
}

function Welcome() {
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div>
            <h1>Know every line of your opening, and why each move is played.</h1>
            <p className="lede">
              Pick an opening. The computer plays your opponent and shows you every move you should make, with the reason. Then it quizzes
              you, and brings old lines back so you remember them at the board.
            </p>
            <div className="actions">
              <a className="btn btn-primary" href="#openings">
                Choose your opening
              </a>
              <a className="btn" href={`#levels-${lastOpening()}`}>
                Continue learning
              </a>
            </div>
          </div>
          <Demo />
        </div>
      </section>
      <section className="section" id="choose">
        <div className="wrap">
          <h2>Choose an opening</h2>
          <p className="sub">{`${OPENINGS.length} openings for White and for Black, each with its main line, common sidelines and traps.`}</p>
          <Catalog />
        </div>
      </section>
      <section className="section">
        <div className="wrap">
          <h2>How a level works</h2>
          <ol className="flow">
            <li>
              <span className="node" />
              <h3>Learn</h3>
              <p>
                The computer plays your opponent and explains each reply. On your turn an arrow shows the move and why, and you play it.
              </p>
            </li>
            <li>
              <span className="node" />
              <h3>Quiz</h3>
              <p>
                Now play the line from memory, no arrows. The computer replies. Make three mistakes and you replay the level until you have
                it.
              </p>
            </li>
            <li>
              <span className="node" />
              <h3>Review</h3>
              <p>
                Lines you passed come back after 1, 3, 7, 16 and 35 days, and surprise questions from earlier levels appear mid-training.
              </p>
            </li>
          </ol>
        </div>
      </section>
      <footer className="foot">
        <div className="wrap">Tempo keeps your progress in this browser. Chess pieces by Colin M.L. Burnett, CC BY-SA 3.0.</div>
      </footer>
    </>
  );
}
/** The Italian Game, playing itself move by move. */
function Demo() {
  const lvl = levels('italian')[0],
    n = lvl.steps.length,
    [k, setK] = useState(0),
    [paused, setPaused] = useState(false),
    s = lvl.steps[k - 1],
    last = lastMoveOf(lvl, k);
  useDelay(() => setK(k >= n ? 0 : k + 1), paused ? null : k === 0 ? 1600 : k >= n ? 4500 : 2800, [k, paused]);
  return (
    <div className="demo">
      <div className="board-frame">
        <Board pos={positionAfter(lvl, k)} last={last} arrows={last ? [last] : []} />
      </div>
      <div className="demo-caption" aria-live="polite">
        <span className="demo-move">{s ? label(k - 1, s.node.san) : ''}</span>
        <span className="demo-name">{s ? RATING[s.node.rating] : 'Italian Game'}</span>
        <span className="demo-why">{s ? s.node.why : 'Watch the main line, one move at a time.'}</span>
        <button
          type="button"
          className="demo-pause"
          aria-label={paused ? 'Play the demo' : 'Pause the demo'}
          onClick={() => setPaused(!paused)}
        >
          <Icon name={paused ? 'play' : 'pause'} />
        </button>
      </div>
    </div>
  );
}
