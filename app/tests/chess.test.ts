import { expect, test } from 'vitest';
import * as C from '../src/core/chess';
import * as L from '../src/core/levels';
import type { Position, TreeNode } from '../src/core/types';

test('the move generator matches the known move counts', () => {
  expect(C.perft(C.start(), 1)).toBe(20);
  expect(C.perft(C.start(), 2)).toBe(400);
  expect(C.perft(C.start(), 3)).toBe(8902);
  // "Kiwipete" exercises castling, en passant and pins
  const kiwi: Position = {
    b: 'r...k..r/p.ppqpb./bn..pnp./...PN.../.p..P.../..N..Q.p/PPPBBPPP/R...K..R'.split('/').join('').split(''),
    turn: 'w',
    castle: 'KQkq',
    ep: -1,
  };
  expect(C.perft(kiwi, 1)).toBe(48);
  expect(C.perft(kiwi, 2)).toBe(2039);
});

test('every opening move is legal and written correctly', () => {
  let moves = 0;
  const walk = (kids: TreeNode[], pos: Position, line: string[]) =>
    kids.forEach(n => {
      const m = C.legal(pos).find(x => x.from === C.sq(n.from) && x.to === C.sq(n.to));
      expect(m, line.concat(n.san).join(' ')).toBeTruthy();
      expect(C.san(pos, m!)).toBe(n.san);
      moves++;
      walk(n.replies, C.apply(pos, m!), line.concat(n.san));
    });
  L.OPENINGS.forEach(o => walk(o.tree, C.start(), [o.id]));
  expect(moves).toBe(4898);
  expect(L.OPENINGS.length).toBe(41);
  expect(L.OPENINGS.reduce((n, o) => n + L.levels(o.id).length, 0)).toBe(484);
});

test('levels and spaced repetition', () => {
  const it = L.levels('italian'),
    t0 = Date.UTC(2026, 0, 1);
  expect(it[0].watch).toBe(false);
  expect(it[0].name).toBe('Giuoco Piano: main line');
  expect(it.some(l => l.watch)).toBe(true);
  L._setStore({});
  let p = L.record('italian', it[0], 0, t0);
  expect([p.passed, p.stars, p.box, p.due]).toEqual([true, 3, 0, t0 + L.DAY]);
  p = L.record('italian', it[0], 1, t0 + L.DAY);
  expect([p.stars, p.box, p.due]).toEqual([3, 1, t0 + L.DAY + 3 * L.DAY]);
  p = L.record('italian', it[0], 3, t0 + 5 * L.DAY);
  expect([p.passed, p.box]).toEqual([true, 0]);
  expect(L.dueCount('italian', t0 + 5 * L.DAY)).toBe(1);
});
