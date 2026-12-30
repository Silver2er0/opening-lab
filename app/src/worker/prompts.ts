import type { CoachJob } from '../shared/coach';
import { persona } from './coaches';

export interface Message {
  role: 'system' | 'user' | 'assistant';
  content: string;
}
export interface Prompt {
  messages: Message[];
  maxTokens: number;
  temperature: number;
}
type Job<K extends CoachJob['job']> = Extract<CoachJob, { job: K }>;

const KINDS = `You sort a chess student's messages. Reply with one label only.
PLAN = what is my goal, what am I trying to do in this opening
THREAT = danger, what does the opponent want, is my piece safe
WHO = who is better, is a side in trouble, is my position ok
LINE = play or show the next moves on the board
LAST = why the last move was played, what is the point of it
NEXT = what to play now, what comes next, what would a strong player do
SIMPLE = did not understand, wants an easier explanation
TALK = greeting, feelings, thanks, or a question not about this board`;
const EXAMPLES: [question: string, kind: string][] = [
  ['what is my goal here?', 'PLAN'],
  ['what is he up to', 'THREAT'],
  ['is my queen safe', 'THREAT'],
  ['what is the story with that knight', 'LAST'],
  ['did I mess up?', 'WHO'],
  ['let me see it on the board', 'LINE'],
  ['so what now', 'NEXT'],
  ['I am lost, too complicated', 'SIMPLE'],
  ['good morning!', 'TALK'],
  ['I lose all the time', 'TALK'],
  ['how can I get better at chess', 'TALK'],
  ['who invented this', 'TALK'],
  ['شو بدو الخصم', 'THREAT'],
  ['مش فاهم شي', 'SIMPLE'],
];
const SITE = 'You are a chess coach on a website where people learn chess openings.';
const WORDS = 'king ملك, queen وزير, rook قلعة, bishop فيل, knight حصان, pawn بيدق, check كش, castling تبييت, centre الوسط, opening افتتاح';

/** The last few messages. The first one must be the student's. */
function lately(past: Job<'talk'>['past']): Message[] {
  const last = past.slice(-4),
    start = last.findIndex(m => m.role === 'user');
  return start < 0 ? [] : last.slice(start);
}

const kind = ({ text }: Job<'kind'>): Prompt => ({
  maxTokens: 8,
  temperature: 0,
  messages: [
    { role: 'system', content: KINDS },
    ...EXAMPLES.flatMap(([question, label]): Message[] => [
      { role: 'user', content: question },
      { role: 'assistant', content: label },
    ]),
    { role: 'user', content: text },
  ],
});

/** The site finds the chess facts itself and sends them along, so the AI never has to invent a move. */
function answer(d: Job<'answer'>): Prompt {
  const rules = [
    'Answer the question first. 2 to 4 short sentences, simple words, no lists, no headings. Stop when it is answered: no praise and no cheering at the end.',
    'Never name a move, a threat or a judgement that is not in the facts. Keep good good, bad bad, equal equal.',
    `"You" is the student, who plays ${d.side}. Write moves in bold exactly as in the facts, like **Nf3**.`,
    'If the facts do not fully answer the question, say what the facts do tell you.',
    d.hidden && 'This is a test. The student must find the move alone: give no move that is not in the facts.',
    d.easy && 'Explain it like to a 10 year old child, in very easy words.',
    d.arabic
      ? `Answer in ${d.coach === 'karim' ? 'simple Levantine' : 'simple, natural'} Arabic. Keep moves and squares in Latin letters. Words: ${WORDS}.`
      : 'Answer in the language of the question, also when earlier messages were in another language.',
  ].filter(Boolean);
  return {
    maxTokens: 260,
    temperature: 0.4,
    messages: [
      {
        role: 'system',
        content: `${persona(d.coach)} ${SITE} You talk with a student.
You get CHECKED FACTS from the lesson and from Stockfish. Answer the student's question in your own words, from these facts only.
${rules.map(r => `- ${r}`).join('\n')}`,
      },
      ...lately(d.past),
      {
        role: 'user',
        content: `Opening: ${d.opening}\nMoves so far: ${d.line}\nCHECKED FACTS:\n${d.facts}\n\nThe student asks: ${d.text}`,
      },
    ],
  };
}

const talk = (d: Job<'talk'>): Prompt => ({
  maxTokens: 200,
  temperature: 0.3,
  messages: [
    {
      role: 'system',
      content: `${persona(d.coach)} ${SITE} The student learns this now: ${d.opening}. About it: ${d.about} Answer the message in 1 to 3 short, simple sentences. You may use general chess knowledge, but say nothing about the position on the board and name no moves. If you are not sure about a fact, say that you are not sure. If the message is not about chess, answer kindly that you only know chess. ${
        d.arabic
          ? 'Answer in simple Arabic.'
          : 'Answer in the language of the message, also when earlier messages were in another language.'
      }`,
    },
    ...lately(d.past),
    { role: 'user', content: d.text },
  ],
});

export function promptFor(d: CoachJob): Prompt {
  switch (d.job) {
    case 'kind':
      return kind(d);
    case 'answer':
      return answer(d);
    case 'talk':
      return talk(d);
  }
}
