/* The screen with a board: the board on one side, the coach on the other. Lessons, quizzes, puzzles and drills all use it.
   A screen only says what is on the board and what happened (cards); this component shows it. */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { news, setContext, stopDemo, type CoachContext } from '../core/coach';
import { greet } from '../core/buddy';
import { isArabic, t as translate } from '../core/i18n';
import { playSound } from '../core/sound';
import { setSetting } from '../core/user';
import { coachImage } from '../data/coaches';
import { useCoachChat } from '../hooks/useCoachChat';
import { useBuddy, useCoach, useSettings } from '../hooks/useUser';
import { RATING } from '../lib/chessText';
import { speech, type Card, type Mark, type PlayMode, type Speech } from '../lib/speech';
import { Board, type BoardView } from './Board';
import { ChatBar, ChatDock, ChatThread } from './CoachChat';
import { showCoachPicker } from './CoachPicker';
import { EvalBar } from './EvalBar';
import { BubbleTail, Dots, Icon, LevelBadge } from './Icon';
import { Rich } from './Rich';

export interface Score {
  num?: string | number;
  add?: number;
  sub?: string;
  percent?: number;
  next?: number | null;
}
export interface PlayScreenProps {
  mode: PlayMode;
  back: { href: string; label: string };
  title: string;
  level?: number;
  /** a menu in place of the title */ picker?: ReactNode;
  board: BoardView & { onMove?: (from: number, to: number) => void };
  startFlipped: boolean;
  shake?: number;
  /** a check or a cross on the square of your last move */ mark?: { sq: number; ok: boolean } | null;
  score?: Score | null;
  steps?: string[];
  note?: ReactNode;
  cards: Card[];
  /** the coach waits for something */ waiting?: string;
  hello?: string;
  sans?: string[];
  /** makes the moves in the scoresheet clickable */ onJump?: (ply: number) => void;
  sheet?: boolean;
  /** shown above the coach's cards */ top?: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
  className?: string;
  context: CoachContext;
  /** the two players around the board, when you play a whole game */ players?: { above: ReactNode; below: ReactNode };
  /** laid over the board, for example while you must wait */ cover?: ReactNode;
  /** one line above the board, and the board starts a little lower */ intro?: ReactNode;
}

export function PlayScreen(p: PlayScreenProps) {
  const [flipped, setFlipped] = useState(p.startFlipped);
  const root = useRef<HTMLDivElement>(null),
    scroll = useRef<HTMLDivElement>(null),
    dock = useRef<HTMLDivElement>(null),
    { speak } = useSettings();
  const chat = useCoachChat(),
    frame = chat.demo && chat.demo.frames[chat.demo.i],
    atEnd = chat.demo && chat.demo.i === chat.demo.frames.length - 1;
  const say = speech(p.cards, p.mode, p.board.pos.turn, p.waiting, p.hello);

  // tell the coach what is on the board
  const context = JSON.stringify(p.context);
  useEffect(() => {
    setContext(p.context); /* oxlint-disable-next-line react/exhaustive-deps */
  }, [context]);
  useEffect(() => {
    greet();
  }, []);
  // something new on the board: show it, not the chat (unless you are writing)
  const words = [say.mark, say.title, say.tag, ...say.why, say.foot].join('|');
  useEffect(() => {
    if (!document.querySelector<HTMLTextAreaElement>('#ask-coach')?.value.trim()) news();
  }, [words]);
  useEffect(() => {
    if (!chat.busy && !matchMedia('(max-width: 960px)').matches && document.activeElement?.id !== 'ask-coach' && scroll.current)
      scroll.current.scrollTop = 0; /* oxlint-disable-next-line react/exhaustive-deps */
  }, [p.board.pos]);
  // read the explanation out loud (Settings)
  const aloud = p.cards
    .flatMap(c => c.why || [])
    .slice(0, 2)
    .join(' ')
    .replace(/\*\*/g, '');
  useEffect(() => {
    if (!speak || !aloud || !window.speechSynthesis) return;
    const u = new SpeechSynthesisUtterance(translate(aloud));
    u.lang = isArabic ? 'ar' : 'en-US';
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  }, [speak, aloud]);
  useEffect(() => () => window.speechSynthesis?.cancel(), []);
  // the board takes all the height under what sits above it; the question box is pinned on phones
  useLayoutEffect(() => {
    const measure = () => {
      if (root.current)
        document.documentElement.style.setProperty('--play-top', `${Math.round(root.current.getBoundingClientRect().top + scrollY)}px`);
      if (dock.current) root.current?.style.setProperty('--cc-dock-h', `${dock.current.offsetHeight}px`);
    };
    measure();
    const seen = new ResizeObserver(measure);
    seen.observe(dock.current!);
    addEventListener('resize', measure);
    return () => {
      seen.disconnect();
      removeEventListener('resize', measure);
    };
  }, []);

  const view: BoardView = frame
    ? { pos: frame.pos, last: frame.last, arrows: atEnd ? chat.demo!.arrows : [] }
    : chat.arrows.length
      ? { ...p.board, arrows: chat.arrows }
      : p.board;
  const evalOff = !chat.demo && (!!p.context.hidden || ['quiz', 'drill', 'fix'].includes(p.context.mode));
  const rest = p.cards.filter(c => !say.used.has(c)),
    sq = p.mark ? (flipped ? 63 - p.mark.sq : p.mark.sq) : -1;
  const screen = (
    <div
      ref={root}
      className={`${p.intro === undefined ? 'wrap ' : ''}play tk cc-docked ${p.className || ''}`}
      data-view={p.mode}
      style={p.intro === undefined ? undefined : { paddingTop: 8 }}
    >
      <div className="play-board">
        {p.players && <div className="player-row">{p.players.above}</div>}
        {chat.demo && (
          <div className="cc-banner">
            <span>{`The coach’s line, ${chat.demo.i ? `move ${chat.demo.i} of ${chat.demo.frames.length - 1}` : 'start'}`}</span>
            <button type="button" onClick={stopDemo}>
              Back to my position
            </button>
          </div>
        )}
        <div className="board-frame">
          <Board {...view} flipped={flipped} onMove={frame ? undefined : p.board.onMove} shake={p.shake} />
          {p.cover}
          <EvalBar pos={view.pos} flipped={flipped} off={evalOff} />
          {p.mark && !chat.demo && (
            <span
              key={`${p.mark.sq}${p.mark.ok}`}
              className="tk-mark in"
              aria-hidden="true"
              style={{ left: `${((sq & 7) + 1) * 12.5}%`, top: `${(sq >> 3) * 12.5}%` }}
            >
              <MarkIcon mark={p.mark.ok ? 'ok' : 'bad'} />
            </span>
          )}
        </div>
        {p.players && <div className="board-tools">{p.players.below}</div>}
      </div>
      <section className={`panel${chat.open ? ' tk-chat' : ''}${chat.history.length || chat.busy ? '' : ' tk-empty'}`} aria-label={p.title}>
        <ChatBar />
        <div className="tk-head">
          <a className="tk-btn tk-back" href={p.back.href} aria-label={`Back to ${p.back.label}`} title={`Back to ${p.back.label}`}>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20 12H5M11 5.5L4.5 12l6.5 6.5" />
            </svg>
          </a>
          <div className="tk-title">
            {!!p.level && <LevelBadge n={p.level} label={`Level ${p.level}`} />}
            {p.picker}
            <h1 className={p.picker ? 'visually-hidden' : undefined}>{p.title}</h1>
          </div>
          <div className="tk-tools">
            <SoundButton />
            <button
              type="button"
              className="tk-btn tk-flip"
              aria-label="Flip the board"
              title="Flip the board"
              onClick={() => setFlipped(!flipped)}
            >
              <Icon name="flip" width={2.2} />
            </button>
          </div>
        </div>
        <div className="tk-talk">
          <Bubble say={say} />
        </div>
        {(p.score || p.note || p.sans) && <Progress {...p} />}
        <div className="cc-scroll" ref={scroll}>
          {p.top}
          <div className="panel-body" aria-live="polite">
            {rest.map((c, i) => (
              <CoachCard key={i} card={c} />
            ))}
            {p.children}
            {p.sheet && <Scoresheet sans={p.sans || []} onJump={p.onJump} />}
          </div>
          <ChatThread />
        </div>
        <ChatDock ref={dock} />
        {p.actions && (
          <div className="cc-foot">
            <div className="actionbar sticky">{p.actions}</div>
          </div>
        )}
      </section>
    </div>
  );
  return p.intro === undefined ? (
    screen
  ) : (
    <div className="wrap">
      {p.intro && (
        <div className="page-head">
          <p className="sub">{p.intro}</p>
        </div>
      )}
      {screen}
    </div>
  );
}

function SoundButton() {
  const { sound } = useSettings(),
    text = sound ? 'Turn sound off' : 'Turn sound on';
  return (
    <button
      type="button"
      className="tk-btn tk-sound"
      aria-label={text}
      title={sound ? 'Sound on' : 'Sound off'}
      onClick={() => {
        setSetting('sound', !sound);
        if (!sound) playSound('move');
      }}
    >
      <Icon name={sound ? 'sound' : 'mute'} width={2.2} />
    </button>
  );
}

/** The coach's face with the white speech bubble. */
function Bubble({ say }: { say: Speech }) {
  const coach = useCoach(),
    { mood, line, beat } = useBuddy(),
    body = useRef<HTMLDivElement>(null),
    buddy = useRef<HTMLDivElement>(null);
  const size = say.why.join(' ').replace(/\*\*/g, '').length,
    title = say.title || line;
  useEffect(() => {
    if (body.current) body.current.scrollTop = 0;
  }, [title]);
  useEffect(() => {
    const el = buddy.current!;
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
  }, [beat]);
  return (
    <div className="buddy" data-tint={coach.tint} ref={buddy}>
      <button type="button" className="buddy-ava" aria-label={`Your coach is ${coach.name}. Change coach`} onClick={showCoachPicker}>
        <span className="buddy-face">
          <img alt="" width="84" height="84" src={coachImage(coach.id, mood)} />
        </span>
        <span className="buddy-swap" aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            width="12"
            height="12"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M17 3l4 4-4 4" />
            <path d="M3 7h18" />
            <path d="M7 21l-4-4 4-4" />
            <path d="M21 17H3" />
          </svg>
        </span>
      </button>
      <div className="buddy-bubble">
        <BubbleTail />
        <div className="tk-say" ref={body} aria-live="polite">
          <div className="tk-top">
            {say.mark && <MarkIcon mark={say.mark} />}
            <strong>{title}</strong>
            {say.tag && <span className={`tk-tag k-${say.mark}`}>{say.tag}</span>}
          </div>
          {say.why.length > 0 && (
            <div className={`tk-why${size > 330 ? ' is-long' : size > 190 ? ' is-mid' : ''}`}>
              {say.why.map((w, i) => (
                <p key={i}>
                  <Rich>{w}</Rich>
                </p>
              ))}
            </div>
          )}
          {say.foot && <p className={`tk-foot${/^(Your move|Play the mistake)/.test(say.foot) ? ' is-move' : ''}`}>{say.foot}</p>}
        </div>
      </div>
    </div>
  );
}
function MarkIcon({ mark }: { mark: Mark }) {
  if (mark === 'wait') return <Dots />;
  if (mark === 'w' || mark === 'b') return <span className={`tk-ic side ${mark}`} aria-hidden="true" />;
  const line = { fill: 'none', stroke: '#fff', strokeWidth: 3.2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <svg className={`tk-ic ${mark}`} viewBox="0 0 26 26" aria-hidden="true">
      <circle cx="13" cy="13" r="13" />
      {mark === 'ok' && <path d="M7.5 13.5l3.8 3.8 7.2-8" {...line} />}
      {mark === 'bad' && <path d="M8.8 8.8l8.4 8.4M17.2 8.8l-8.4 8.4" {...line} />}
      {mark === 'tip' && (
        <>
          <path d="M13 5.5a5 5 0 0 0-2.9 9.1c.5.4.7.9.7 1.4h4.4c0-.5.2-1 .7-1.4A5 5 0 0 0 13 5.5z" fill="#fff" />
          <rect x="10.9" y="17.3" width="4.2" height="2.7" rx="1.3" fill="#fff" />
        </>
      )}
    </svg>
  );
}

/** The number, the bar and the last moves under the bubble. */
function Progress({ score, steps, note, sans = [] }: Pick<PlayScreenProps, 'score' | 'steps' | 'note' | 'sans'>) {
  const rows: string[] = [];
  for (let i = 0; i < sans.length; i += 2) rows.push(`${i / 2 + 1}. ${sans[i]}${sans[i + 1] ? ` ${sans[i + 1]}` : ''}`);
  if (!score) return null;
  const { num, add = 0, sub, percent, next } = score;
  return (
    <div className="tk-score">
      <div className="tk-nums">
        <strong>{num}</strong>
        {add !== 0 && <em className={add < 0 ? 'down' : ''}>{`${add > 0 ? '+' : '−'}${Math.abs(add)}`}</em>}
        <span className="tk-sub">{sub}</span>
        <span className="tk-note">{note}</span>
      </div>
      {(steps || percent != null) && (
        <div className="tk-bar">
          <div className="tk-track">
            {steps ? (
              <div className="steps">
                {steps.map((s, i) => (
                  <span key={i} className={s} />
                ))}
              </div>
            ) : (
              <span className="tk-fill" style={{ width: `${Math.max(2, Math.min(100, percent!))}%` }} />
            )}
          </div>
          {!!next && <LevelBadge n={next} label={`Next: level ${next}`} />}
        </div>
      )}
      <p className="tk-line" aria-hidden="true">
        {rows.slice(-4).join('   ')}
      </p>
    </div>
  );
}

const TONE = { correct: 'is-correct', done: 'is-done', wrong: 'is-wrong', also: 'is-also', tip: 'is-tip' };
export function CoachCard({ card: c }: { card: Card }) {
  return (
    <div className={['coach', c.turn && 'coach-turn', c.tone && TONE[c.tone]].filter(Boolean).join(' ')}>
      {c.label && (
        <span className="label">
          {c.icon && <Icon name={c.icon} />}
          <span>{c.label}</span>
        </span>
      )}
      {(c.top || c.chip || c.chips) && (
        <div className="coach-top">
          {c.top && <span>{c.top}</span>}
          {c.chip && <Chip rating={c.chip} />}
          {c.chips}
        </div>
      )}
      {c.move && <div className={`coach-move${c.turn ? '' : ' coach-move-s'}`}>{c.move}</div>}
      {c.why?.map((w, i) => (
        <p key={i} className="coach-why">
          <Rich>{w}</Rich>
        </p>
      ))}
      {c.hint?.map(h => (
        <p key={h} className="coach-hint">
          <Icon name="next" />
          <span>{h}</span>
        </p>
      ))}
      {c.wait && (
        <p className="thinking">
          <Dots />
          <span>{c.wait}</span>
        </p>
      )}
      {c.extra}
    </div>
  );
}
export const Chip = ({ rating }: { rating: Rating | string }) => (
  <span className={`chip r-${rating}`}>{RATING[rating as Rating] || rating}</span>
);
type Rating = keyof typeof RATING;

/** Moves in two columns; with onJump every move is a button. */
export function Scoresheet({ sans, onJump, title = 'Scoresheet' }: { sans: string[]; onJump?: (ply: number) => void; title?: string }) {
  if (!sans.length)
    return (
      <div className="sheet">
        <h2>{title}</h2>
        <p className="empty">No moves yet.</p>
      </div>
    );
  const cell = (j: number) => (
    <td>
      {j < sans.length &&
        (j === sans.length - 1 ? (
          <span className="cur" aria-current="step">
            {sans[j]}
          </span>
        ) : onJump ? (
          <button type="button" onClick={() => onJump(j + 1)}>
            {sans[j]}
          </button>
        ) : (
          sans[j]
        ))}
    </td>
  );
  return (
    <div className="sheet">
      <h2>{title}</h2>
      <table>
        <caption className="visually-hidden">Moves played</caption>
        <tbody>
          {Array.from({ length: Math.ceil(sans.length / 2) }, (_, r) => (
            <tr key={r}>
              <td>{r + 1}</td>
              {cell(r * 2)}
              {cell(r * 2 + 1)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
