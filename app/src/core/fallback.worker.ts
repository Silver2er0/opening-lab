import { analyse } from './fallbackEngine';
import type { Position } from './types';

self.onmessage = (e: MessageEvent<{ id: number; pos: Position; ms: number }>) => {
  const { id, pos, ms } = e.data;
  const result = analyse(pos, ms, (r: unknown) => self.postMessage({ id, result: r }));
  self.postMessage({ id, result, done: true });
};
