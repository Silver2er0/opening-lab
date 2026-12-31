import { useEffect, useSyncExternalStore } from 'react';
import { PIECE_SETS } from '../data/pieces';

/* The piece sets are vector drawings. The browser draws a vector picture again every time it comes into view, so a page
   with forty small boards (1,300 pieces) could not scroll smoothly. Small boards use ready-made pictures instead: each
   piece is drawn once, at a size that is sharp on every small board. */
const SIZE = 128;
type Art = Record<string, string>;
const done = new Map<string, Art>(),
  started = new Set<string>(),
  listeners = new Set<() => void>();

async function picture(src: string) {
  const img = new Image();
  img.src = src;
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  canvas.getContext('2d')!.drawImage(img, 0, 0, SIZE, SIZE);
  const blob = await new Promise<Blob | null>(ok => canvas.toBlob(ok, 'image/png'));
  if (!blob) throw new Error('no picture');
  return URL.createObjectURL(blob);
}
async function draw(set: string) {
  if (started.has(set) || !PIECE_SETS[set]) return;
  started.add(set);
  try {
    done.set(
      set,
      Object.fromEntries(await Promise.all(Object.entries(PIECE_SETS[set]).map(async ([piece, src]) => [piece, await picture(src)]))),
    );
    listeners.forEach(tell => tell());
  } catch {
    // the vector drawings stay: they look the same
  }
}
const subscribe = (tell: () => void) => {
  listeners.add(tell);
  return () => void listeners.delete(tell);
};
/** The pictures of a piece set, or the vector drawings until they are ready. */
export function useSmallPieces(set: string): Art | undefined {
  useEffect(() => void draw(set), [set]);
  return useSyncExternalStore(subscribe, () => done.get(set)) ?? PIECE_SETS[set];
}
