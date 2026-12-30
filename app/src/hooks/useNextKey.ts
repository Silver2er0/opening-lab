import { useEffect } from 'react';
import { useLatest } from './useTimers';

/** Enter or → goes on, unless you are typing or moving over the board. */
export function useNextKey(on: boolean, next: () => void) {
  const run = useLatest(next);
  useEffect(() => {
    if (!on) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.closest('.board')) return;
      if (e.key === 'ArrowRight' || (e.key === 'Enter' && t.tagName !== 'BUTTON' && t.tagName !== 'A')) {
        e.preventDefault();
        run();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [on, run]);
}
