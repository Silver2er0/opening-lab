/* The check while it runs: how far it is, and what it has found so far. */
import { useEffect, useReducer } from 'react';
import { currentJob, HABITS, latest, save, summary, type HabitKey } from '../core/analyze';
import { percent, plural } from '../lib/chessText';
import { gameMeta, mistakeText, SITE, Tag } from '../lib/games';

export function Check() {
  const job = currentJob(),
    [, repaint] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    if (!job) {
      location.hash = latest() ? '#report' : '#games';
      return;
    }
    const started = job.state;
    let go: ReturnType<typeof setTimeout> | undefined;
    const off = job.on(j => {
      repaint();
      if (j.state === 'done' && started !== 'done')
        go = setTimeout(() => {
          if (location.hash === '#check') location.hash = '#report';
        }, 1200);
    });
    const tick = setInterval(repaint, 5000);
    return () => {
      off();
      clearInterval(tick);
      clearTimeout(go);
    };
  }, [job]);
  if (!job) return null;
  const { state, done, total, meta } = job,
    S = summary(job.report()),
    seconds = (Date.now() - job.started) / 1000,
    left = done ? (seconds / done) * (total - done) : null;
  const habits = (['hang', 'fast', 'free', 'slip', 'book', 'mate'] as HabitKey[]).filter(k => k !== 'fast' || S.clock.any),
    most = Math.max(1, ...habits.map(k => S.stat[k].count));
  const title =
    state === 'done'
      ? `All ${plural(total, 'game')} checked`
      : state === 'cancelled'
        ? `Check stopped after ${plural(done, 'game')}`
        : `Checking game ${Math.min(done + 1, total)} of ${total}`;
  return (
    <div className="wrap mx">
      <section className="box mx-prog" aria-labelledby="pg-h">
        <div className="mx-prog-top">
          <div>
            <span className="sub">{`${meta.user} on ${SITE[meta.site]}${job.deep ? ', deep check' : ', quick check'}`}</span>
            <h1 id="pg-h" className="mx-h1">
              {title}
            </h1>
          </div>
          <span className="mx-eta">
            {state !== 'running'
              ? ''
              : left == null
                ? 'Starting the engine…'
                : left < 50
                  ? 'Less than a minute left'
                  : `About ${plural(Math.round(left / 60) || 1, 'minute')} left`}
          </span>
        </div>
        <div className="mx-bar" role="progressbar" aria-label="Games checked" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
          <span style={{ width: `${percent(done, total)}%` }} />
        </div>
        <div className="actionbar">
          {state === 'running' ? (
            <>
              {done > 0 && (
                <button
                  className="btn"
                  type="button"
                  onClick={() => {
                    save(job.report());
                    location.hash = '#report';
                  }}
                >
                  See the report so far
                </button>
              )}
              <button
                className="btn btn-quiet"
                type="button"
                onClick={() => {
                  job.cancel();
                  if (job.done) save(job.report());
                }}
              >
                Stop
              </button>
              <span className="sub">The report fills in as each game finishes. You can keep training in another tab.</span>
            </>
          ) : (
            <a className="btn btn-go" href="#report">
              Open my report
            </a>
          )}
        </div>
      </section>
      <div className="mx-two">
        <section className="box" aria-labelledby="sf-h">
          <h2 id="sf-h">Patterns found so far</h2>
          <div className="mx-bars">
            {habits.map(k => (
              <BarRow key={k} name={HABITS[k].short} value={S.stat[k].count} width={percent(S.stat[k].count, most)} />
            ))}
          </div>
        </section>
        <section className="box mx-feed" aria-labelledby="fd-h">
          <h2 id="fd-h">Just found</h2>
          <ol>
            {job.feed.length ? (
              job.feed.map(({ g, m }) => (
                <li key={`${g.url}${g.date}${m.ply}`}>
                  <Tag habit={m.cat} />
                  <div>
                    <strong>{mistakeText(m)}</strong>
                    <span>{gameMeta(g)}</span>
                  </div>
                </li>
              ))
            ) : (
              <li className="sub">Nothing yet. Big mistakes show up here as they are found.</li>
            )}
          </ol>
        </section>
      </div>
    </div>
  );
}
export const BarRow = ({ name, value, width, tone = '' }: { name: string; value: string | number; width: number; tone?: string }) => (
  <div className="mx-barrow">
    <div>
      <span>{name}</span>
      <strong>{value}</strong>
    </div>
    <span className={`meter ${tone}`.trim()}>
      <span style={{ width: `${width}%` }} />
    </span>
  </div>
);
