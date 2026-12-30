import { expect, test } from 'vitest';
import { speech } from '../src/lib/speech';

test('in a lesson the coach shows the opponent’s move and asks for yours', () => {
  const s = speech(
    [
      { top: 'White played', chip: 'best', move: '1. e4', why: ['White takes the centre.'] },
      { turn: true, top: 'Your move', chip: 'best', move: '1… e5', why: ['Take your share.'] },
    ],
    'learn',
    'b',
  );
  expect([s.mark, s.title, s.tag, s.foot]).toEqual(['w', '1. e4', 'White played', 'Your move: 1… e5. Follow the arrow.']);
});
test('a wrong move is marked red and explained', () => {
  const s = speech(
    [
      { tone: 'wrong', label: '2… Nc6 is a mistake here', why: ['It loses a pawn.'] },
      { turn: true, top: 'Your move', move: '2… Nf6' },
    ],
    'learn',
    'b',
  );
  expect([s.mark, s.title, s.foot]).toEqual(['bad', '2… Nc6 is a mistake here', '']);
});
test('while Stockfish checks, the coach waits', () => {
  expect(speech([{ label: 'Checking 2… Nc6 with Stockfish…' }], 'quiz', 'b').mark).toBe('wait');
});
