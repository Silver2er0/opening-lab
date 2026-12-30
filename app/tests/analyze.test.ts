import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import * as A from '../src/core/analyze';
import { analyse } from '../src/core/fallbackEngine';

const fx = (n: string) => readFileSync(`tests/fixtures/${n}`, 'utf8');
const li = fx('lichess.ndjson')
  .trim()
  .split('\n')
  .map(l => A.fromLichess(JSON.parse(l), 'drnykterstein')!);
const parsed = A.parsePgn(fx('chesscom.pgn'));
const club = A.fromPgn(parsed[1], 'Me')!,
  hikaru = A.fromPgn(parsed[0], 'hikaru', 'chesscom')!;

test('reads Lichess games', () => {
  expect([li[0].color, li[0].result, li[0].sans.length]).toEqual(['white', 'win', 31]);
  expect([li[1].color, li[1].opp, li[1].speed, li[1].clocks![0], li[1].evals!.length]).toEqual([
    'black',
    'very_waffles',
    'blitz',
    180.03,
    48,
  ]);
  expect(A.replay(li[0].sans).plies.length).toBe(31);
});
test('reads PGN files with clocks and variations', () => {
  expect(parsed.length).toBe(2);
  expect([parsed[0].sans.length, parsed[0].clocks![1], parsed[0].clocks![67]]).toEqual([68, 180, 79]);
  expect(parsed[1].sans.join(' ')).toBe('e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 d6 c3 O-O h3 Bd7 Nd4 exd4 cxd4 Nxe4');
  expect(A.namesInPgn(parsed).length).toBe(4);
  expect([hikaru.color, hikaru.result, hikaru.initial, hikaru.speed]).toEqual(['black', 'win', 180, 'blitz']);
  expect(hikaru.opening).toMatch(/Modern Defense/);
  const cc = A.fromChessCom(
    {
      rules: 'chess',
      pgn: fx('chesscom.pgn').split('\n\n[Event "Club')[0],
      url: 'u',
      end_time: 1795908962,
      time_class: 'blitz',
      white: { username: 'GMAkobianSTL', rating: 3115, result: 'resigned' },
      black: { username: 'Hikaru', rating: 3468, result: 'win' },
    },
    'Hikaru',
  )!;
  expect([cc.result, cc.myR]).toEqual(['win', 3468]);
});
test('finds where a game leaves the lesson', () => {
  expect(A.bookMatch('white', club.sans)).toMatchObject({ op: 'ruy-lopez', left: true, right: 'd4', played: 'Nd4' });
});
test('finds the lost knight and builds a report', async () => {
  const eng = A.syncEngine({ analyse });
  const r = await A.checkGame(club, eng, false),
    nd4 = r.mistakes.find(m => m.played === 'Nd4')!;
  expect(nd4).toMatchObject({ cat: 'hang', lost: 'n', by: 'p' });
  expect(nd4.goods).toContain('d4');
  expect((await A.checkGame(li[1], eng, false)).checked).toBeLessThanOrEqual(4);
  const J = A.start({ id: 't1', site: 'file', user: 'Me', since: 0, speeds: [], color: 'both' }, [club, li[1], hikaru], false, eng);
  await new Promise<void>(res => {
    const off = J.on(j => {
      if (j.state === 'done') {
        off();
        res();
      }
    });
  });
  const rep = A.latest()!,
    s = A.summary(rep);
  expect([rep.games.length, rep.partial]).toEqual([3, false]);
  expect(s.stat.hang.count).toBeGreaterThanOrEqual(1);
  expect(s.items.book.length).toBe(1);
  expect(s.results.win + s.results.loss + s.results.draw).toBe(3);
  expect(A.fixAnswer('k', true).streak).toBe(1);
  expect(A.fixAnswer('k', true).cleared).toBe(true);
});
