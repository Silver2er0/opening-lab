import { useCallback, useEffect, useRef } from 'react';

/** Calls the newest version of a function, without making effects run again. */
export function useLatest<A extends unknown[], R>(fn: (...args: A) => R) {
  const ref = useRef(fn);
  useEffect(() => {
    ref.current = fn;
  });
  return useCallback((...args: A) => ref.current(...args), []);
}
/** Runs `fn` once, `ms` after `deps` change. `ms` = null: no timer. */
export function useDelay(fn: () => void, ms: number | null, deps: unknown[]) {
  const run = useLatest(fn);
  useEffect(() => {
    if (ms == null) return;
    const t = setTimeout(run, ms);
    return () => clearTimeout(t);
    // oxlint-disable-next-line react/exhaustive-deps
  }, deps);
}
