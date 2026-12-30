import { useEffect } from 'react';
import { setSetting } from '../core/user';
import { useMedia } from './useCoachChat';
import { useSettings } from './useUser';

/** Board colours: name, light squares, dark squares, frame. */
export const BOARD_THEMES: Record<string, [name: string, light: string, dark: string, frame: string]> = {
  ice: ['Ice', '#E2EBF1', '#8FADC4', '#4F6B85'],
  walnut: ['Walnut', '#E6CFA4', '#A9764B', '#5B3B22'],
  green: ['Green', '#EEEED2', '#769656', '#3F5230'],
  blue: ['Blue', '#DEE3E6', '#8CA2AD', '#46596A'],
  slate: ['Slate', '#D9DDE3', '#7A8597', '#383F4D'],
};

/** 'auto' follows the computer's light or dark setting; the moon/sun button picks one. */
export function useDarkMode() {
  const s = useSettings(),
    system = useMedia('(prefers-color-scheme: dark)'),
    mode = s.mode || (s.dark ? 'dark' : 'auto');
  const dark = mode === 'dark' || (mode === 'auto' && system);
  return { dark, mode, toggle: () => setSetting('mode', dark ? 'light' : 'dark') };
}
/** Puts the chosen look on the page: dark or light, board colours, coordinates. */
export function useTheme() {
  const { theme, coords, lastMove } = useSettings(),
    { dark } = useDarkMode();
  useEffect(() => {
    const [, light, darkSquare, frame] = BOARD_THEMES[theme] || BOARD_THEMES.walnut,
      root = document.documentElement,
      look = dark ? 'dark' : 'light';
    root.style.setProperty('--maple', light);
    root.style.setProperty('--walnut', darkSquare);
    root.style.setProperty('--frame', frame);
    root.classList.toggle('board-ice', theme === 'ice');
    root.classList.toggle('no-coords', !coords);
    root.classList.toggle('no-last', !lastMove);
    if (root.dataset.theme && root.dataset.theme !== look) {
      root.classList.add('theme-fade');
      setTimeout(() => root.classList.remove('theme-fade'), 400);
    }
    root.dataset.theme = look;
    document.querySelector<HTMLMetaElement>('meta[name=theme-color]')!.content = dark ? '#12161F' : '#EEF0EC';
  }, [theme, coords, lastMove, dark]);
}
