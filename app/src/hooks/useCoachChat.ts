import { useSyncExternalStore } from 'react';
import { getCoach, subscribeCoach } from '../core/coach';
export const useCoachChat = () => useSyncExternalStore(subscribeCoach, getCoach);
export function useMedia(query: string) {
  return useSyncExternalStore(
    fn => {
      const m = matchMedia(query);
      m.addEventListener('change', fn);
      return () => m.removeEventListener('change', fn);
    },
    () => matchMedia(query).matches,
  );
}
