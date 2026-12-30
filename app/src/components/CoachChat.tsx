/* The chat with the coach: the thread, the quick questions, the question box and the player for the lines the coach shows. */
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type Ref } from 'react';
import { ask, clear, goTo, quickQuestions, replay, setOpen } from '../core/coach';
import { ARABIC, moveLabel } from '../core/coachAnswers';
import { isArabic } from '../core/i18n';
import { coachImage } from '../data/coaches';
import { useCoachChat } from '../hooks/useCoachChat';
import { useCoach } from '../hooks/useUser';
import { Dots } from './Icon';
import { Paragraphs } from './Rich';

const narrow = () => matchMedia('(max-width: 960px)').matches;

export function ChatBar() {
  const { history } = useCoachChat(),
    coach = useCoach();
  return (
    <div className="cc-bar">
      <strong>{`Chat with ${coach.name}`}</strong>
      {history.length > 0 && (
        <button type="button" className="cc-new" onClick={clear}>
          Clear chat
        </button>
      )}
      <button
        type="button"
        className="cc-close"
        onClick={() => {
          (document.activeElement as HTMLElement | null)?.blur();
          setOpen(false);
        }}
      >
        Close chat
      </button>
    </div>
  );
}

export function ChatThread() {
  const { history, live, open } = useCoachChat(),
    coach = useCoach(),
    log = useRef<HTMLDivElement>(null);
  // the end of the chat, but never past the question you asked last: you read an answer from its first word
  useLayoutEffect(() => {
    if (!history.length) return;
    const mine = log.current!.querySelectorAll('.cc-msg.me'),
      q = mine[mine.length - 1];
    if (narrow()) {
      // no "return" here: in new browsers this gives a Promise, and React would take it for a clean-up function
      q?.scrollIntoView({ block: 'start' });
      return;
    }
    const box = log.current!.closest('.cc-scroll')!,
      end = box.scrollHeight - box.clientHeight;
    box.scrollTop = q ? Math.min(end, box.scrollTop + q.getBoundingClientRect().top - box.getBoundingClientRect().top - 8) : end;
  }, [history, live, open]);
  return (
    <section className="cc-thread" aria-label="Chat with the coach">
      <div className="cc-thread-head">
        <strong className="cc-who">{`Ask ${coach.name}`}</strong>
        {history.length > 0 && (
          <button type="button" className="cc-new" onClick={clear}>
            Clear chat
          </button>
        )}
      </div>
      <div className="cc-log" aria-live="polite" ref={log}>
        {history.map((m, i) =>
          m.role === 'user' ? (
            <div key={i} className="cc-msg me" dir="auto">
              <p>{m.content}</p>
            </div>
          ) : (
            <CoachMessage key={i} coach={coach.id} text={m.content} />
          ),
        )}
        {live != null && <CoachMessage coach={coach.id} text={live} live thinking={`${coach.name} is thinking…`} />}
      </div>
    </section>
  );
}
function CoachMessage({ coach, text, live = false, thinking = '' }: { coach: string; text: string; live?: boolean; thinking?: string }) {
  return (
    <div className="cc-row">
      <span className="cc-ava has-img" aria-hidden="true">
        <img alt="" src={coachImage(coach)} />
      </span>
      <div className={`cc-msg ai${live ? ' live' : ''}`} dir={ARABIC.test(text) ? 'rtl' : 'auto'}>
        {text ? (
          <Paragraphs>{text}</Paragraphs>
        ) : (
          <p>
            <Dots /> <span>{thinking}</span>
          </p>
        )}
      </div>
    </div>
  );
}

export function ChatDock({ ref }: { ref: Ref<HTMLDivElement> }) {
  const chat = useCoachChat(),
    coach = useCoach(),
    box = useRef<HTMLTextAreaElement>(null),
    [text, setText] = useState('');
  useEffect(() => {
    const t = box.current!;
    t.style.height = '';
    if (text) t.style.height = `${Math.min(120, t.scrollHeight + 2)}px`;
  }, [text]);
  function send(e?: FormEvent) {
    e?.preventDefault();
    if (chat.busy) return;
    void ask(text);
    setText('');
  }
  function quick(q: string) {
    if (!/^why not another move\?$/i.test(q)) return void ask(q);
    setText(isArabic ? 'لماذا ليس ' : 'Why not '); // the student writes the move
    box.current!.focus();
  }
  return (
    <div className="cc-dock" ref={ref}>
      <DemoPlayer />
      <div className="cc-chips" role="group" aria-label="Quick questions">
        {chat.history.length > 0 && (
          <button type="button" className="cc-chip cc-open" onClick={() => setOpen(true)}>
            <span>Read the chat</span>
          </button>
        )}
        {quickQuestions(chat).map(q => (
          <button key={q} type="button" className={`cc-chip${q === 'Show the answer' ? ' quiet' : ''}`} onClick={() => quick(q)}>
            <span>{q}</span>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        ))}
      </div>
      <form className="cc-form" onSubmit={send}>
        <label className="visually-hidden" htmlFor="ask-coach">
          Ask the coach
        </label>
        <textarea
          id="ask-coach"
          ref={box}
          rows={1}
          value={text}
          placeholder={`Ask ${coach.name} about any move`}
          onChange={e => setText(e.target.value)}
          onFocus={() => setOpen(true)}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send();
            }
          }}
        />
        <button type="submit" className="cc-send" aria-label="Send" disabled={chat.busy}>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 19V5M6 11l6-6 6 6" />
          </svg>
        </button>
      </form>
    </div>
  );
}

/** The line the coach is playing on your board: step through it, or play it again. */
function DemoPlayer() {
  const { demo } = useCoachChat(),
    row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const on = row.current?.querySelector<HTMLElement>('.on');
    if (on && row.current)
      row.current.scrollLeft = on.offsetLeft - row.current.offsetLeft - row.current.clientWidth / 2 + on.offsetWidth / 2;
  }, [demo?.i]);
  if (!demo) return null;
  const n = demo.frames.length - 1;
  return (
    <div className="cc-demo">
      <div className="cc-demo-top">
        <strong>{demo.title}</strong>
        <span>{demo.i ? `Move ${demo.i} of ${n}` : 'Start'}</span>
      </div>
      <div className="cc-demo-line" ref={row}>
        {demo.frames.slice(1).map((f, j) => (
          <button
            key={j}
            type="button"
            className={j + 1 === demo.i ? 'on' : undefined}
            aria-current={j + 1 === demo.i ? 'step' : undefined}
            onClick={() => goTo(j + 1)}
          >
            {moveLabel(demo.ply + j, f.san!)}
          </button>
        ))}
      </div>
      <div className="cc-demo-btns">
        <button type="button" aria-label="Previous move" onClick={() => goTo(demo.i - 1)}>
          ‹
        </button>
        <button type="button" aria-label="Next move" onClick={() => goTo(demo.i + 1)}>
          ›
        </button>
        <button type="button" onClick={replay}>
          Replay
        </button>
      </div>
    </div>
  );
}
