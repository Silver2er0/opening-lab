import { z } from 'zod';

/** What the website sends to the coach server. The server checks every message against this, and the website gets its types from it. */
const text = (max: number) => z.string().transform(s => s.slice(0, max)); // longer text is cut, not refused
const past = z
  .array(z.object({ role: z.enum(['user', 'assistant']), content: text(300) }))
  .max(20)
  .default([]);

export const coachRequest = z.discriminatedUnion('job', [
  /** What kind of question is this? */
  z.object({ job: z.literal('kind'), text: text(300) }),
  /** Answer from the facts that the lesson and Stockfish have checked. */
  z.object({
    job: z.literal('answer'),
    text: text(500),
    facts: text(1800),
    line: text(400),
    opening: text(80),
    coach: text(20),
    side: z.enum(['White', 'Black']),
    arabic: z.boolean(),
    easy: z.boolean(),
    hidden: z.boolean(),
    past,
  }),
  /** Greetings and general chess talk. */
  z.object({ job: z.literal('talk'), text: text(500), opening: text(80), about: text(500), coach: text(20), arabic: z.boolean(), past }),
]);
export type CoachRequest = z.input<typeof coachRequest>;
export type CoachJob = z.output<typeof coachRequest>;
