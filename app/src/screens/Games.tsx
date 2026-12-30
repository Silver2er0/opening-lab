/* My games: pick a source and a period, download the games, choose what to check. */
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Hello } from '../components/Hello';
import { Dots, Icon } from '../components/Icon';
import {
  checkUser,
  currentJob,
  estimate,
  fetchChessCom,
  fetchLichess,
  fromFile,
  latest,
  MAX_GAMES,
  namesInPgn,
  parsePgn,
  start,
  type FetchRange,
  type Game,
  type Site,
} from '../core/analyze';
import { inClaude } from '../core/brain';
import { setSetting, settings } from '../core/user';
import { plural } from '../lib/chessText';
import { daysAgo } from '../lib/dates';
import { day, SITE, SPEED } from '../lib/games';

const SOURCES: [Site, string, string][] = [
  ['lichess', 'Lichess', 'Fetched by username'],
  ['chesscom', 'Chess.com', 'Fetched by username'],
  ['file', 'Upload a file', 'Any site, or over the board'],
];
const PERIODS: [string, string][] = [
  ['7', 'Last 7 days'],
  ['30', 'Last month'],
  ['90', 'Last 3 months'],
  ['365', 'Last year'],
  ['custom', 'Choose dates'],
];
interface Found {
  games: Game[];
  site: Site;
  user: string;
  since: number;
  until: number;
}

export function Games() {
  const saved = settings(),
    job = currentJob(),
    last = latest(),
    alive = useRef(true),
    results = useRef<HTMLDivElement>(null);
  const [site, setSite] = useState<Site>(inClaude ? 'file' : (saved.gamesSite as Site) || 'lichess'),
    [period, setPeriod] = useState((saved.gamesPeriod as string) || '30');
  const [user, setUser] = useState((saved.gamesUser as string) || ''),
    [from, setFrom] = useState(''),
    [to, setTo] = useState(''),
    [file, setFile] = useState({ text: '', note: 'One file can hold hundreds of games.', names: [] as { name: string; games: number }[] }),
    [player, setPlayer] = useState('');
  const [error, setError] = useState(''),
    [blocked, setBlocked] = useState(''),
    [loading, setLoading] = useState<number | null>(null),
    [found, setFound] = useState<Found | null>(null);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => {
    if (found || loading === 0) results.current?.scrollIntoView({ behavior: 'smooth', block: found ? 'start' : 'nearest' });
  }, [found, loading]);
  const periods: [string, string][] = site === 'file' ? [['all', 'All games in the file'], ...PERIODS] : PERIODS,
    chosen = periods.some(p => p[0] === period) ? period : periods[0][0];

  function pickSite(next: Site) {
    setError('');
    setBlocked('');
    if (inClaude && next !== 'file') return setBlocked(SITE[next]);
    if (next === 'file' && site !== 'file') setPeriod('all');
    if (next !== 'file' && period === 'all') setPeriod('30');
    setSite(next);
  }
  function readText(text: string, name = '') {
    const games = parsePgn(text),
      names = namesInPgn(games).slice(0, 40);
    setFile({
      text,
      names,
      note: games.length
        ? `${name ? `${name}: ` : ''}${plural(games.length, 'game')} found`
        : 'No games found in that text. Is it a PGN file?',
    });
    setPlayer((names.find(n => n.name.toLowerCase() === user.toLowerCase()) || names[0])?.name || '');
  }
  function range(): (FetchRange & { until: number }) | null {
    if (chosen === 'all') return { since: 0, until: 0 };
    if (chosen !== 'custom') return { since: Date.now() - +chosen * 864e5, until: 0 };
    return from ? { since: Date.parse(`${from}T00:00:00Z`), until: to ? Date.parse(`${to}T23:59:59Z`) : 0 } : null;
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setFound(null);
    const r = range();
    if (!r) return setError('Choose the first day of the period.');
    setSetting('gamesSite', site);
    setSetting('gamesPeriod', chosen);
    if (site === 'file') {
      if (!file.text || !player) return setError('Choose a PGN file or paste your games first.');
      setSetting('gamesUser', player);
      return setFound({ games: fromFile(file.text, player, r), site, user: player, ...r });
    }
    const name = user.trim();
    if (!name) return setError(`Type your ${SITE[site]} username.`);
    setSetting('gamesUser', name);
    setLoading(0);
    try {
      const games = await (site === 'lichess' ? fetchLichess : fetchChessCom)(name, r, n => {
        if (alive.current) setLoading(n);
      });
      if (alive.current) setFound({ games, site, user: name, ...r });
    } catch (x) {
      if (alive.current)
        setError(`Could not download the games. ${(x as Error).message || 'Check your internet connection and try again.'}`);
    }
    if (alive.current) setLoading(null);
  }
  return (
    <div className="wrap mx">
      <div className="page-head">
        <Hello title="My games">
          Give me your username. I check your real games, find the mistakes you make again and again, and turn them into training.
        </Hello>
      </div>
      {job?.state === 'running' ? (
        <div className="mx-banner">
          <div>
            <strong>{`Checking ${plural(job.total, 'game')} for ${job.meta.user}`}</strong>
            <span>{`${job.done} done so far.`}</span>
          </div>
          <a className="btn btn-primary" href="#check">
            See the progress
          </a>
        </div>
      ) : (
        last && (
          <div className="mx-banner">
            <div>
              <strong>{`Your last report: ${last.user} on ${SITE[last.site]}`}</strong>
              <span>{`${plural(last.games.length, 'game')}, checked ${daysAgo(last.at).toLowerCase()}.`}</span>
            </div>
            <a className="btn btn-primary" href="#report">
              Open the report
            </a>
          </div>
        )
      )}
      <div className="mx-cols">
        <form className="box mx-form" noValidate onSubmit={e => void submit(e)}>
          <fieldset>
            <legend>Where are your games?</legend>
            <div className="mx-sources">
              {SOURCES.map(([k, name, text]) => (
                <button key={k} type="button" className="mx-source" aria-pressed={k === site} onClick={() => pickSite(k)}>
                  <strong>{name}</strong>
                  <span>{text}</span>
                </button>
              ))}
            </div>
          </fieldset>
          {site !== 'file' ? (
            <div>
              <label className="field">
                <span>{`${SITE[site]} username`}</span>
                <input
                  autoComplete="username"
                  spellCheck={false}
                  autoCapitalize="off"
                  value={user}
                  onChange={e => setUser(e.target.value)}
                />
              </label>
              <UserCheck site={site} user={user} />
            </div>
          ) : (
            <FileInput note={file.note} onText={readText}>
              {file.names.length > 0 && (
                <label className="field">
                  <span>Which player are you?</span>
                  <span className="select">
                    <select value={player} onChange={e => setPlayer(e.target.value)}>
                      {file.names.map(n => (
                        <option key={n.name} value={n.name}>{`${n.name} (${plural(n.games, 'game')})`}</option>
                      ))}
                    </select>
                  </span>
                </label>
              )}
            </FileInput>
          )}
          <fieldset>
            <legend>Time period</legend>
            <div className="mx-chips">
              {periods.map(([k, text]) => (
                <button key={k} type="button" className="mx-chip" aria-pressed={k === chosen} onClick={() => setPeriod(k)}>
                  {text}
                </button>
              ))}
            </div>
            {chosen === 'custom' && (
              <div className="mx-dates">
                <label className="field">
                  <span>From</span>
                  <input type="date" value={from} onChange={e => setFrom(e.target.value)} />
                </label>
                <label className="field">
                  <span>To</span>
                  <input type="date" value={to} onChange={e => setTo(e.target.value)} />
                </label>
              </div>
            )}
          </fieldset>
          <p className="mx-err" role="alert">
            {blocked ? (
              <>
                {`Inside Claude this page can’t reach ${blocked}. Download your games as a PGN file and upload them here, or use `}
                <a href="https://silver2er0.github.io/opening-lab/#games">the web version of Tempo</a>, which downloads them for you.
              </>
            ) : (
              error
            )}
          </p>
          <div className="mx-go">
            <button className="btn btn-go mx-big" type="submit" disabled={loading != null}>
              {site === 'file' ? 'Read my games' : 'Find my games'}
            </button>
            <span className="mx-note">Your games are checked here, in your browser. Nothing is sent to Tempo.</span>
          </div>
        </form>
        <aside className="mx-aside">
          <section className="box">
            <h2>Games somewhere else?</h2>
            <p className="sub">Download them as a PGN file, then choose Upload a file.</p>
            <dl className="mx-how">
              <div>
                <dt>Lichess</dt>
                <dd>Your profile, then Export games.</dd>
              </div>
              <div>
                <dt>Chess.com</dt>
                <dd>Archive, pick the month, then Download.</dd>
              </div>
              <div>
                <dt>Over-the-board games</dt>
                <dd>Export them from ChessBase or your tournament app, or type the moves into a PGN file.</dd>
              </div>
            </dl>
          </section>
          <section className="box">
            <h2>What you get</h2>
            <ul className="mx-list">
              <li>The habits that cost you the most games, shown in your own positions</li>
              <li>When in the game your mistakes happen</li>
              <li>A 7-day training plan made from your mistakes</li>
            </ul>
          </section>
        </aside>
      </div>
      <div ref={results}>
        {loading != null && (
          <p className="thinking box">
            <Dots />
            <span>{`Downloading your games from ${SITE[site]}…${loading ? ` ${plural(loading, 'game')} so far` : ''}`}</span>
          </p>
        )}
        {found &&
          (found.games.length ? (
            <Choose key={found.games.length + found.user} {...found} />
          ) : (
            <div className="box">
              <h2>No games found</h2>
              <p className="sub">{`${found.user} has no standard chess games on ${SITE[found.site]} in this period. Try a longer period${found.site === 'file' ? ', or check that you picked the right player.' : ', or check the spelling of the username.'}`}</p>
            </div>
          ))}
      </div>
    </div>
  );
}

/** Looks the player up while you type. */
function UserCheck({ site, user }: { site: Site; user: string }) {
  const name = user.trim(),
    [state, setState] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => {
    setState(null);
    if (name.length < 2) return;
    let live = true;
    const t = setTimeout(
      () =>
        checkUser(site, name).then(
          r => {
            if (live)
              setState({
                ok: true,
                text: `Found ${r.name}${r.rating ? `, rated ${r.rating} in ${r.speed === 'daily' ? 'daily chess' : r.speed}` : ''}`,
              });
          },
          (e: Error) => {
            if (live) setState({ ok: false, text: e.message });
          },
        ),
      600,
    );
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [site, name]);
  return (
    <p className={`mx-found${state ? (state.ok ? ' ok' : ' no') : ''}`} role="status">
      {state?.ok && <Icon name="check" />}
      {state && <span>{state.text}</span>}
    </p>
  );
}
function FileInput({ note, onText, children }: { note: string; onText: (text: string, name?: string) => void; children: React.ReactNode }) {
  const [over, setOver] = useState(false),
    typing = useRef<ReturnType<typeof setTimeout>>(undefined);
  const read = async (f?: File) => {
    if (f) onText(await f.text(), f.name);
  };
  return (
    <div>
      <label
        className={`mx-drop${over ? ' over' : ''}`}
        htmlFor="pgn-file"
        onDragOver={e => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={e => {
          e.preventDefault();
          setOver(false);
          void read(e.dataTransfer.files[0]);
        }}
      >
        <Icon name="upload" />
        <strong>Drop a .pgn file here, or choose one</strong>
        <span>{note}</span>
      </label>
      <input
        id="pgn-file"
        type="file"
        accept=".pgn,text/plain,application/x-chess-pgn"
        className="visually-hidden"
        onChange={e => void read(e.target.files?.[0])}
      />
      <details className="mx-paste">
        <summary>Or paste the games as text</summary>
        <label className="visually-hidden" htmlFor="pgn-text">
          Games in PGN format
        </label>
        <textarea
          id="pgn-text"
          rows={6}
          spellCheck={false}
          placeholder={'[Event "Club game"]\n1. e4 e5 2. Nf3 ...'}
          onChange={e => {
            const v = e.target.value;
            clearTimeout(typing.current);
            typing.current = setTimeout(() => onText(v), 400);
          }}
        />
      </details>
      {children}
    </div>
  );
}

/** Step two: which of the games, and how deep. */
function Choose({ games, site, user, since, until }: Found) {
  const counts = useMemo(() => {
      const n: Record<string, number> = {};
      games.forEach(g => {
        n[g.speed] = (n[g.speed] || 0) + 1;
      });
      return n;
    }, [games]),
    all = Object.keys(SPEED).filter(s => counts[s]);
  const [speeds, setSpeeds] = useState(() => (all.length === 1 ? all : all.filter(s => s !== 'bullet'))),
    [color, setColor] = useState<'both' | 'white' | 'black'>('both'),
    [deep, setDeep] = useState(false);
  const dates = games.map(g => g.date).filter(d => d != null),
    first = Math.min(...dates),
    picked = games.filter(g => speeds.includes(g.speed) && (color === 'both' || g.color === color));
  const time = (d: boolean) => {
    const m = estimate(picked, d);
    return m <= 1 ? 'About a minute' : `About ${m} minutes`;
  };
  function run() {
    start({ id: Date.now().toString(36), site, user, since: since || (dates.length ? first : 0), until, speeds, color }, picked, deep);
    location.hash = '#check';
  }
  return (
    <section className="box mx-step2" aria-labelledby="mx2-h">
      <div className="box-head">
        <h2 id="mx2-h">{`Found ${plural(games.length, 'game')}`}</h2>
        {dates.length > 0 && <span className="sub">{`${day(first)} to ${day(Math.max(...dates))}`}</span>}
      </div>
      {games.length >= MAX_GAMES && <p className="sub">{`That is the most checked at once, so these are your newest ${MAX_GAMES}.`}</p>}
      <div className="mx-opts">
        <fieldset>
          <legend>Game speed</legend>
          {all.map(s => (
            <label key={s} className="check">
              <input
                type="checkbox"
                checked={speeds.includes(s)}
                onChange={e => setSpeeds(e.target.checked ? all.filter(x => x === s || speeds.includes(x)) : speeds.filter(x => x !== s))}
              />
              <span>{SPEED[s]}</span> <span className="mx-n">{plural(counts[s], 'game')}</span>
            </label>
          ))}
        </fieldset>
        <fieldset>
          <legend>Your colour</legend>
          <div className="seg" role="group" aria-label="Your colour">
            {(
              [
                ['both', 'Both'],
                ['white', 'White'],
                ['black', 'Black'],
              ] as const
            ).map(([k, text]) => (
              <button key={k} type="button" aria-pressed={k === color} onClick={() => setColor(k)}>
                {text}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>How deep</legend>
          <label className="mx-depth">
            <input type="radio" name="depth" checked={!deep} onChange={() => setDeep(false)} />
            <span>
              <strong>Quick check</strong>
              <span>{`Big mistakes only. ${time(false)}.`}</span>
            </span>
          </label>
          <label className="mx-depth">
            <input type="radio" name="depth" checked={deep} onChange={() => setDeep(true)} />
            <span>
              <strong>Deep check</strong>
              <span>{`Smaller slips too. ${time(true)}.`}</span>
            </span>
          </label>
        </fieldset>
      </div>
      <div className="mx-go">
        <button className="btn btn-go mx-big" type="button" disabled={!picked.length} onClick={run}>
          {picked.length ? `Check my ${plural(picked.length, 'game')}` : 'Choose at least one game speed'}
        </button>
      </div>
    </section>
  );
}
