import { useEffect, useState } from 'react';
import { isArabic, setLanguage } from '../core/i18n';
import { dueCount, OPENINGS } from '../core/levels';
import { isFav } from '../core/user';
import { useDarkMode } from '../hooks/useTheme';
import { useUser } from '../hooks/useUser';
import { lastOpening } from '../lib/chessText';
import { BrandMark, Icon, MenuIcon } from './Icon';

export type Section = 'home' | 'openings' | 'levels' | 'puzzles' | 'explore' | 'punish' | 'games' | 'settings';
const hasReport = () => {
  try {
    return JSON.parse(localStorage.getItem('openingLab.reports.v1') || '[]').length > 0;
  } catch {
    return false;
  }
};

export function Header({ section, route }: { section: Section; route: string }) {
  useUser();
  const { dark, toggle } = useDarkMode(),
    due = OPENINGS.reduce((n, o) => n + dueCount(o.id), 0);
  // the last opening is saved by the screen itself, so read it again once the screen is there
  const [last, setLast] = useState(lastOpening),
    [report, setReport] = useState(hasReport);
  useEffect(() => {
    setLast(lastOpening());
    setReport(hasReport());
  }, [route]);
  const mine = section === 'levels' && isFav(last),
    mode = dark ? 'Light mode' : 'Dark mode',
    language = isArabic ? 'English' : 'العربية';
  const link = (href: string, icon: string, text: string, on: boolean, extra?: React.ReactNode) => (
    <a href={href} aria-current={on ? 'page' : undefined}>
      <MenuIcon name={icon} />
      <span className="nav-t">{text}</span>
      {extra}
    </a>
  );
  return (
    <>
      <a
        className="skip"
        href="#main"
        onClick={e => {
          e.preventDefault();
          document.getElementById('main')?.focus();
        }}
      >
        Skip to content
      </a>
      <header className="top">
        <div className="wrap">
          <a className="brand" href="#home">
            <BrandMark />
            <span>Tempo</span>
          </a>
          <nav className="nav" aria-label="Main">
            {link(
              '#home',
              'star',
              'My openings',
              section === 'home' || mine,
              due > 0 && (
                <span className="due-pill" aria-label={`${due} due for review`}>
                  {due > 99 ? '99+' : due}
                </span>
              ),
            )}
            {link('#openings', 'list', 'All openings', section === 'openings' || (section === 'levels' && !mine))}
            {link('#puzzles', 'target', 'Puzzles', section === 'puzzles')}
            {link(`#explore-${last}`, 'search', 'Explore', section === 'explore')}
            {link(`#punish-${last}`, 'bolt', 'Punish', section === 'punish')}
            {link(report ? '#report' : '#games', 'games', 'My games', section === 'games')}
            <a className="nav-gear" href="#options" aria-label="Settings" aria-current={section === 'settings' ? 'page' : undefined}>
              <Icon name="gear" />
              <span className="nav-t">Settings</span>
            </a>
          </nav>
          <button
            className="mode-btn"
            type="button"
            aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={mode}
            onClick={toggle}
          >
            <Icon name={dark ? 'sun' : 'moon'} />
            <span className="nav-t">{mode}</span>
          </button>
          <button
            className="mode-btn lang-btn"
            type="button"
            data-notr
            lang={isArabic ? 'en' : 'ar'}
            aria-label={language}
            title={language}
            onClick={() => setLanguage(isArabic ? 'en' : 'ar')}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M3 12h18M12 3c2.6 2.6 4 5.7 4 9s-1.4 6.4-4 9c-2.6-2.6-4-5.7-4-9s1.4-6.4 4-9z" />
            </svg>
            <span className="nav-t">{language}</span>
            <b className="lang-s" aria-hidden="true">
              {isArabic ? 'EN' : 'ع'}
            </b>
          </button>
        </div>
      </header>
    </>
  );
}
