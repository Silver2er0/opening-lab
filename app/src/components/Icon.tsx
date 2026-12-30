import { ICONS, MENU_ICONS, type IconName } from '../data/icons';

export const Icon = ({ name, width = 2 }: { name: IconName; width?: number }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={width}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {ICONS[name]}
  </svg>
);
export const MenuIcon = ({ name }: { name: string }) => (
  <svg className="nav-c" viewBox="0 0 24 24" fill={MENU_ICONS[name][0]} aria-hidden="true">
    {MENU_ICONS[name][1]}
  </svg>
);

const STAR = 'M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z';
export const StarShape = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={STAR} className={className} />
  </svg>
);
export const Stars = ({ n, className = '' }: { n: number; className?: string }) => (
  <span className={`stars ${className}`} role="img" aria-label={`${n} of 3 stars`}>
    {[0, 1, 2].map(i => (
      <StarShape key={i} className={i < n ? 'star-on' : 'star-off'} />
    ))}
  </span>
);

/** The yellow level badge. */
export const LevelBadge = ({ n, label }: { n: number; label: string }) => (
  <span className="tk-hex" role="img" aria-label={label}>
    <svg viewBox="0 0 40 40" aria-hidden="true">
      <path className="lo" d="M20 3l14.5 8.3v17.4L20 37 5.5 28.7V11.3z" />
      <path className="hi" d="M20 2l14.5 8v16.5L20 34.5 5.5 26.5V10z" />
    </svg>
    <b>{n}</b>
  </span>
);
export const BubbleTail = () => (
  <svg className="tk-tail" viewBox="0 0 20 28" aria-hidden="true">
    <path d="M20 0C16 8 9 13 0 15c5 5 13 8 20 6z" />
  </svg>
);
export const Dots = () => (
  <span className="dots" aria-hidden="true">
    <i />
    <i />
    <i />
  </span>
);

/** Tempo: a chess-clock face, the hand caught mid-move. */
export const BrandMark = () => (
  <svg viewBox="0 0 32 32" aria-hidden="true">
    <rect width="32" height="32" rx="8" fill="#172033" />
    <rect x="13" y="4.5" width="6" height="3" rx="1.2" fill="#E6CFA4" />
    <circle cx="16" cy="18" r="9" fill="none" stroke="#E6CFA4" strokeWidth="2.6" />
    <path d="M16 18V12.4" stroke="#E6CFA4" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M16 18l4.6 2.6" stroke="#3CC7A8" strokeWidth="2.6" strokeLinecap="round" />
    <circle cx="16" cy="18" r="1.7" fill="#3CC7A8" />
  </svg>
);
