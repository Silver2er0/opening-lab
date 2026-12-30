import { useEffect, useRef, useState } from 'react';
import { pickCoach } from '../core/buddy';
import { COACHES, coachImage } from '../data/coaches';
import { useCoach } from '../hooks/useUser';

let openPicker = () => {};
/** Opens the "Pick your coach" window from anywhere. */
export const showCoachPicker = () => openPicker();

/** The window itself. It is in the page once (see App) and opens when a coach's face is pressed. */
export function CoachPicker() {
  const [open, setOpen] = useState(false),
    dialog = useRef<HTMLDialogElement>(null),
    now = useCoach();
  useEffect(() => {
    openPicker = () => setOpen(true);
  }, []);
  useEffect(() => {
    if (!open) return;
    dialog.current?.showModal();
    dialog.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus();
  }, [open]);
  if (!open) return null;
  return (
    <dialog
      ref={dialog}
      className="coach-pick"
      aria-labelledby="cp-title"
      onClose={() => setOpen(false)}
      onClick={e => {
        if (e.target === dialog.current) setOpen(false);
      }}
    >
      <div className="cp-head">
        <h2 id="cp-title">Pick your coach</h2>
        <button type="button" className="btn btn-quiet cp-close" onClick={() => setOpen(false)}>
          Close
        </button>
      </div>
      <p className="sub">Every coach teaches the same openings and checks moves with Stockfish. They just talk in their own way.</p>
      <p className="sub cp-note">
        Twelve of them are characters, each inspired by the style of a famous player. They are not the real players, who have nothing to do
        with this site.
      </p>
      <div className="cp-grid">
        {COACHES.map(c => (
          <button
            key={c.id}
            type="button"
            className="cp-card"
            data-tint={c.tint}
            aria-pressed={c.id === now.id}
            onClick={() => {
              pickCoach(c.id);
              setOpen(false);
            }}
          >
            <span className="cp-img">
              <img alt="" src={coachImage(c.id)} width="120" height="120" loading="lazy" />
            </span>
            <strong>{c.name}</strong>
            <span className="cp-role">{c.role}</span>
            <span className="cp-line" dir={c.rtl ? 'rtl' : undefined}>
              {c.say.hello[0]}
            </span>
          </button>
        ))}
      </div>
    </dialog>
  );
}
