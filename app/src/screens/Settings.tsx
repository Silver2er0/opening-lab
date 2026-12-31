import { useState, type ReactNode } from 'react';
import { showCoachPicker } from '../components/CoachPicker';
import { Piece } from '../components/Piece';
import { inClaude } from '../core/brain';
import { isArabic, setLanguage } from '../core/i18n';
import { reset } from '../core/levels';
import { playSound } from '../core/sound';
import { _reset, backup, dayOf, restore, setSetting, type Settings as Values, type Speed } from '../core/user';
import { coachImage } from '../data/coaches';
import { BOARD_THEMES, useDarkMode } from '../hooks/useTheme';
import { useCoach, useSettings } from '../hooks/useUser';

const PIECES = [
  ['maestro', 'Maestro'],
  ['cardinal', 'Cardinal'],
  ['staunty', 'Staunty'],
  ['classic', 'Classic'],
];
const Box = ({ id, title, wide = false, children }: { id: string; title: string; wide?: boolean; children: ReactNode }) => (
  <section className={`box${wide ? ' wide' : ''}`} aria-labelledby={id}>
    {!wide && <h2 id={id}>{title}</h2>}
    {children}
  </section>
);
function Toggle({ name, children }: { name: 'coords' | 'lastMove' | 'autoNext' | 'sound' | 'speak'; children: string }) {
  const on = useSettings()[name];
  return (
    <label className="check">
      <input
        type="checkbox"
        checked={on}
        onChange={e => {
          setSetting(name, e.target.checked);
          if (name === 'sound' && e.target.checked) playSound('move');
        }}
      />
      <span>{children}</span>
    </label>
  );
}
function Choice<T extends string>({
  legend,
  options,
  value,
  onPick,
  raw = false,
}: {
  legend: string;
  options: [T, string][];
  value: string;
  onPick: (v: T) => void;
  raw?: boolean;
}) {
  return (
    <fieldset className="speed">
      <legend>{legend}</legend>
      <div className="seg" data-notr={raw || undefined}>
        {options.map(([k, text]) => (
          <button key={k} type="button" lang={raw ? k : undefined} aria-pressed={k === value} onClick={() => onPick(k)}>
            {text}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function Settings() {
  const s = useSettings(),
    coach = useCoach(),
    { mode } = useDarkMode();
  return (
    <div className="wrap">
      <div className="page-head">
        <h1 className="page-title">Settings</h1>
      </div>
      <div className="set-grid">
        <Box id="sc-h" title="Your coach">
          <div className="set-coach" data-tint={coach.tint}>
            <img alt="" width="72" height="72" src={coachImage(coach.id)} />
            <div>
              <strong>{coach.name}</strong>
              {coach.role && <span className="sub">{coach.role}</span>}
            </div>
          </div>
          <button className="btn" type="button" onClick={showCoachPicker}>
            Change coach
          </button>
          {!inClaude && (
            <p className="sub set-note">
              An AI on our server writes the answers, from facts that the lessons and Stockfish have checked. Your questions are sent to it,
              and we do not save them.
            </p>
          )}
        </Box>
        <Box id="sb-h" title="Board">
          <fieldset className="themes">
            <legend>Colours</legend>
            {Object.entries(BOARD_THEMES).map(([k, [name, a, b]]) => (
              <label key={k} className="theme">
                <input type="radio" name="theme" checked={s.theme === k} onChange={() => setSetting('theme', k)} />
                <span className="sw" style={{ '--a': a, '--b': b } as React.CSSProperties}>
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
                <span>{name}</span>
              </label>
            ))}
          </fieldset>
          <fieldset className="themes pieces">
            <legend>Pieces</legend>
            {PIECES.map(([k, name]) => (
              <label key={k} className="theme piece-opt">
                <input type="radio" name="pieces" checked={s.pieces === k} onChange={() => setSetting('pieces', k)} />
                <span className="pv">
                  <Piece piece="N" set={k} />
                  <Piece piece="n" set={k} />
                </span>
                <span>{name}</span>
              </label>
            ))}
          </fieldset>
          <Toggle name="coords">Show coordinates on the board</Toggle>
          <Toggle name="lastMove">Highlight the last move</Toggle>
        </Box>
        <Box id="sl-h" title="Lessons and sound">
          <Choice<Speed>
            legend="How fast the opponent moves"
            options={[
              ['slow', 'Slow'],
              ['normal', 'Normal'],
              ['fast', 'Fast'],
            ]}
            value={s.speed}
            onPick={v => setSetting('speed', v)}
          />
          <Toggle name="autoNext">In lessons, go to the next move by itself after time to read</Toggle>
          <Toggle name="sound">Move and capture sounds</Toggle>
          <Toggle name="speak">Read the explanations aloud</Toggle>
        </Box>
        <Box id="sg-h" title="Language">
          <Choice<'en' | 'ar'>
            raw
            legend="Language of the site"
            options={[
              ['en', 'English'],
              ['ar', 'العربية'],
            ]}
            value={isArabic ? 'ar' : 'en'}
            onPick={v => {
              if ((v === 'ar') !== isArabic) setLanguage(v);
            }}
          />
          <p className="sub set-note">Buttons, lessons and the coach all change. The moves stay in normal chess notation.</p>
        </Box>
        <Box id="sa-h" title="Appearance">
          <Choice<NonNullable<Values['mode']>>
            legend="Light or dark"
            options={[
              ['auto', 'Auto'],
              ['light', 'Light'],
              ['dark', 'Dark'],
            ]}
            value={mode}
            onPick={v => setSetting('mode', v)}
          />
          <p className="sub set-note">
            Auto follows your computer or phone: light by day, dark if your system is set to dark. The moon and sun button at the top
            switches straight away.
          </p>
        </Box>
        <Backup />
      </div>
    </div>
  );
}
function Backup() {
  const [message, setMessage] = useState(''),
    [armed, setArmed] = useState(false);
  function save() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([backup()], { type: 'application/json' }));
    a.download = `tempo-backup-${dayOf()}.json`;
    a.click();
    setMessage('Backup saved to your downloads.');
  }
  async function load(file?: File) {
    if (!file) return;
    try {
      restore(await file.text());
      location.reload();
    } catch (e) {
      setMessage((e as Error).message || 'That file could not be read.');
    }
  }
  function wipe() {
    if (!armed) {
      setArmed(true);
      return setMessage('This deletes all levels, stars, favourites and the mistake bank in this browser.');
    }
    reset();
    _reset();
    location.hash = '#home';
    location.reload();
  }
  return (
    <Box id="sd-h" title="Your progress" wide>
      <div>
        <h2 id="sd-h">Your progress</h2>
        <p className="sub">Progress is saved in this browser. Save a backup file to move it to your phone or another computer.</p>
      </div>
      <div className="actionbar">
        <button className="btn btn-primary" type="button" onClick={save}>
          Save a backup
        </button>
        <label className="btn" htmlFor="rs">
          Load a backup
        </label>
        <input
          type="file"
          id="rs"
          accept="application/json,.json"
          className="visually-hidden"
          onChange={e => void load(e.target.files?.[0])}
        />
        <button className="btn btn-quiet" type="button" onClick={wipe}>
          {armed ? 'Click again to erase everything' : 'Reset all progress'}
        </button>
      </div>
      <p className="sub" role="status">
        {message}
      </p>
    </Box>
  );
}
