import { useSyncExternalStore } from 'react';
import { currentCoach, getBuddy, subscribeBuddy } from '../core/buddy';
import { getVersion, settings, subscribe } from '../core/user';

/** Re-renders when favourites, settings or answers change. */
export const useUser = () => useSyncExternalStore(subscribe, getVersion);
export function useSettings() {
  useUser();
  return settings();
}
export function useCoach() {
  useUser();
  return currentCoach();
}
export const useBuddy = () => useSyncExternalStore(subscribeBuddy, getBuddy);
