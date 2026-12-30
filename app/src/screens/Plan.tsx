import { useEffect } from 'react';
import { Icon } from '../components/Icon';
import { compare, latest, planState, previous, summary } from '../core/analyze';
import { setSetting } from '../core/user';
import { useSettings } from '../hooks/useUser';
import { day, habitTag, planDate, planDays, planHref, planToday } from '../lib/games';
import { Compare } from './Report';

/** Seven days of training, made from your report. */
export function Plan() {
  const rep = latest(),
    remind = useSettings().reportRemind !== false;
  useEffect(() => {
    if (!rep) location.hash = '#games';
  }, [rep]);
  if (!rep) return null;
  const days = planDays(summary(rep)),
    today = planToday(rep),
    done = planState(rep).done,
    before = previous(rep),
    change = compare(rep, before);
  return (
    <div className="wrap mx">
      <div className="crumb">
        <a href="#report">
          <Icon name="back" />
          Back to the report
        </a>
      </div>
      <div className="mx-head">
        <div>
          <h1 className="page-title">Your plan for the next 7 days</h1>
          <p className="mx-lede">About 15 minutes a day. Every position comes from your own games, worst habit first.</p>
        </div>
      </div>
      <div className="prog-cols">
        <section className="box mx-plan" aria-label="Day by day">
          <ol>
            {days.map((d, i) => {
              const finished = !!done[i + 1],
                now = i === today,
                [tag, tone] =
                  d.tag === 'review'
                    ? ['Review', 'teal']
                    : d.tag === 'check'
                      ? ['Check again', 'grey']
                      : d.tag === 'book'
                        ? ['Opening', 'blue']
                        : habitTag(d.tag);
              return (
                <li key={i} className={`${now ? 'today' : ''}${finished ? ' done' : ''}`}>
                  <div className="mx-day">
                    <strong>{`Day ${i + 1}`}</strong>
                    <span>{now ? 'Today' : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(planDate(rep, i)).getDay()]}</span>
                  </div>
                  <div className="mx-dbody">
                    <span className={`mx-tag t-${tone}`}>{tag}</span>
                    <strong>{d.title}</strong>
                    <span>{d.note}</span>
                  </div>
                  <div className="mx-dact">
                    <span>
                      {finished && <Icon name="check" />}
                      <span>{finished ? 'Done' : `About ${d.mins} min`}</span>
                    </span>
                    <a className={`btn${now && !finished ? ' btn-go' : ''}`} href={planHref(d, i)}>
                      {finished ? 'Again' : 'Start'}
                    </a>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
        <aside className="mx-side">
          {days.some(d => d.href.endsWith('-slow')) && (
            <section className="mx-slow">
              <h2>New drill: slow down</h2>
              <p>
                In positions from your games, the board makes you wait 10 seconds before you can move. Use the time to check what can be
                taken and what your opponent threatens.
              </p>
            </section>
          )}
          {before && change && change.length > 0 && <Compare change={change} before={before} />}
          <section className="box">
            <h2>{`Check again on ${day(rep.at + 14 * 864e5)}`}</h2>
            <p className="sub">Your new games are compared with this report, so you can see which habits are fading.</p>
            <label className="check">
              <input type="checkbox" checked={remind} onChange={e => setSetting('reportRemind', e.target.checked)} />
              <span>Remind me on the home page</span>
            </label>
          </section>
        </aside>
      </div>
    </div>
  );
}
