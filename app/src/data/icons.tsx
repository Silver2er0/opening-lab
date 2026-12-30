import type { ReactNode } from 'react';

/* Icon shapes (24 × 24), as React elements. */
export const ICONS = {
  back: <><path d="M15 18l-6-6 6-6" /></>,
  next: <><path d="M9 18l6-6-6-6" /></>,
  flip: <><path d="M7 4v16M7 4L3 8M7 4l4 4M17 20V4M17 20l-4-4M17 20l4-4" /></>,
  sound: <><path d="M11 5L6 9H3v6h3l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /></>,
  mute: <><path d="M11 5L6 9H3v6h3l5 4z" /><path d="M16 9l5 6M21 9l-5 6" /></>,
  restart: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /></>,
  lock: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>,
  check: <><path d="M5 12.5l4.5 4.5L19 7.5" /></>,
  x: <><path d="M6 6l12 12M18 6L6 18" /></>,
  pause: <><path d="M8 5v14M16 5v14" /></>,
  play: <><path d="M7 5l12 7-12 7z" /></>,
  bulb: <><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>,
  star: <><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z" /></>,
  list: <><path d="M4 6h16M4 12h16M4 18h10" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></>,
  bolt: <><path d="M13 2L4 14h7l-1 8 9-12h-7z" /></>,
  games: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 10h18M9 4v16" /></>,
  gear: <><path d="M12.2 2h-.4a2 2 0 0 0-2 2v.2a2 2 0 0 1-1 1.7l-.4.3a2 2 0 0 1-2 0l-.2-.1a2 2 0 0 0-2.7.7l-.2.4a2 2 0 0 0 .7 2.7l.2.1a2 2 0 0 1 1 1.7v.5a2 2 0 0 1-1 1.7l-.2.1a2 2 0 0 0-.7 2.7l.2.4a2 2 0 0 0 2.7.7l.2-.1a2 2 0 0 1 2 0l.4.3a2 2 0 0 1 1 1.7v.2a2 2 0 0 0 2 2h.4a2 2 0 0 0 2-2v-.2a2 2 0 0 1 1-1.7l.4-.3a2 2 0 0 1 2 0l.2.1a2 2 0 0 0 2.7-.7l.2-.4a2 2 0 0 0-.7-2.7l-.2-.1a2 2 0 0 1-1-1.7v-.5a2 2 0 0 1 1-1.7l.2-.1a2 2 0 0 0 .7-2.7l-.2-.4a2 2 0 0 0-2.7-.7l-.2.1a2 2 0 0 1-2 0l-.4-.3a2 2 0 0 1-1-1.7V4a2 2 0 0 0-2-2z" /><circle cx="12" cy="12" r="3" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  moon: <><path d="M20.5 14.2A8.5 8.5 0 1 1 9.8 3.5a6.8 6.8 0 0 0 10.7 10.7z" /></>,
  target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.5" /></>,
  shuffle: <><path d="M3 7h4c4 0 6 10 10 10h4M17 21l4-4-4-4M3 17h4c1.5 0 2.7-1.4 3.8-3.2M13.2 9.2C14.3 7.4 15.5 7 17 7h4M17 3l4 4-4 4" /></>,
  chart: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>,
  upload: <><path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /></>,
  cpu: <><rect x="5" y="5" width="14" height="14" rx="2" /><path d="M9 9h6v6H9zM9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3" /></>,
} satisfies Record<string, ReactNode>;
export type IconName = keyof typeof ICONS;

export const MENU_ICONS: Record<string, [color: string, shape: ReactNode]> = {
  star: ['#5FB4F2', <><path d="M3 5.5C6 4 9.5 4.2 12 6v14c-2.5-1.7-6-1.9-9-.5z" /><path d="M21 5.5C18 4 14.5 4.2 12 6v14c2.500-1.700 6-1.900 9-.5z" fillOpacity=".62" /></>],
  list: ['#3FBF9B', <><rect x="3" y="3" width="8" height="8" rx="2" /><rect x="13" y="13" width="8" height="8" rx="2" /><rect x="13" y="3" width="8" height="8" rx="2" fillOpacity=".55" /><rect x="3" y="13" width="8" height="8" rx="2" fillOpacity=".55" /></>],
  target: ['#F0894F', <><path d="M9.6 5a2.4 2.4 0 0 1 4.8 0v1.5H19a1 1 0 0 1 1 1V12h-1.5a2.4 2.4 0 0 0 0 4.8H20V20a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7.500a1 1 0 0 1 1-1h4.600z" /></>],
  search: ['#B79BF0', <><path fillRule="evenodd" d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19zm4.800 4.700l-2.900 6.700-6.700 2.900 2.900-6.700z" /></>],
  bolt: ['#F2C14E', <><path d="M13.5 2L4.5 13.5h6L9.5 22l9.500-12.500h-6.200z" /></>],
  games: ['#E77C8E', <><path d="M12 2.5a3.7 3.7 0 0 0-2.300 6.600H8v2h2.200c-.2 3-1.200 5-3.200 6.900h10c-2-1.900-3-3.900-3.200-6.900H16v-2h-1.700A3.700 3.700 0 0 0 12 2.500zM5.500 19h13v2.500h-13z" /></>],
};
