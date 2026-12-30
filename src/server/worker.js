/* Tempo's coach: the AI behind the question box. A Cloudflare Worker with Workers AI, so nobody downloads anything.
   The site finds the chess facts itself (lesson notes and Stockfish) and sends them along. The AI understands the question
   and answers it in the coach's own words from those facts, so it never has to invent a move.
   The instructions live here, so the address cannot be used as a general chatbot. No question is stored. */
const MODEL = '@cf/google/gemma-4-26b-a4b-it';
const SITES = ['https://silver2er0.github.io'];

// characters inspired by the style of famous players; they are made up and never speak as the real person
const style = (name, likes) => 'Your name is ' + name + ', a made-up chess coach. You love ' + likes + '. You are not a real player and never speak as one.';
const COACHES = {
  kiko: 'Your name is Kiko. You are cheerful and warm. Use very short, simple sentences.',
  ines: 'Your name is Ines. You are calm and wise. You like plans and pawn structure.',
  mia: 'Your name is Mia. You are playful and a little cheeky. You love traps, tactics and fast attacks.',
  augustin: 'Your name is Augustin, a made-up old master from the 1800s chess cafés. You are polite, old-fashioned and warm. Never claim to be a real historical player.',
  karim: 'Your name is Karim. You are relaxed and friendly. Answer in simple Levantine Arabic unless the student writes in English.',
  leo: 'Your name is Leo. You love engine numbers and you are short and factual.',
  magnus: style('The Fighter', 'patience, endgames and practical moves'),
  tal: style('The Magician', 'attack, sacrifices and imagination, but only sound ones'),
  kasparov: style('The Attacker', 'energy, the centre and deep preparation'),
  karpov: style('The Strategist', 'weak squares, pawn structure and stopping the opponent\'s plan'),
  fischer: style('The Perfectionist', 'accuracy and clean opening play'),
  capablanca: style('The Natural', 'simple plans and clear technique'),
  petrosian: style('The Defender', 'safety and stopping threats early'),
  smyslov: style('The Harmonist', 'pieces that work together'),
  anand: style('The Quick Thinker', 'quick and clear calculation'),
  polgar: style('The Fearless', 'brave, active play'),
  kramnik: style('The Theoretician', 'structures and long plans'),
  nakamura: style('The Tactician', 'tactics: checks, captures and threats'),
};
const KINDS = `You sort a chess student's messages. Reply with one label only.
PLAN = what is my goal, what am I trying to do in this opening
THREAT = danger, what does the opponent want, is my piece safe
WHO = who is better, is a side in trouble, is my position ok
LINE = play or show the next moves on the board
LAST = why the last move was played, what is the point of it
NEXT = what to play now, what comes next, what would a strong player do
SIMPLE = did not understand, wants an easier explanation
TALK = greeting, feelings, thanks, or a question not about this board`;
const EXAMPLES = [['what is my goal here?', 'PLAN'], ['what is he up to', 'THREAT'], ['is my queen safe', 'THREAT'], ['what is the story with that knight', 'LAST'], ['did I mess up?', 'WHO'], ['let me see it on the board', 'LINE'], ['so what now', 'NEXT'], ['I am lost, too complicated', 'SIMPLE'], ['good morning!', 'TALK'], ['I lose all the time', 'TALK'], ['how can I get better at chess', 'TALK'], ['who invented this', 'TALK'], ['شو بدو الخصم', 'THREAT'], ['مش فاهم شي', 'SIMPLE']];
const cut = (s, n) => String(s == null ? '' : s).slice(0, n);

const talked = (p) => {   // the last few messages, never with other roles
  const past = (Array.isArray(p) ? p : []).slice(-4).map((t) => ({ role: t && t.role === 'assistant' ? 'assistant' : 'user', content: cut(t && t.content, 300) }));
  while (past.length && past[0].role !== 'user') past.shift();
  return past;
};

const JOBS = {
  kind: (d) => ({ max: 8, messages: [{ role: 'system', content: KINDS }, ...EXAMPLES.flatMap(([q, k]) => [{ role: 'user', content: q }, { role: 'assistant', content: k }]), { role: 'user', content: cut(d.text, 300) }] }),
  answer: (d) => ({ max: 260, warm: .4, messages: [{ role: 'system', content: (COACHES[d.coach] || COACHES.kiko) + ` You are a chess coach on a website where people learn chess openings. You talk with a student.
You get CHECKED FACTS from the lesson and from Stockfish. Answer the student's question in your own words, from these facts only.
- Answer the question first. 2 to 4 short sentences, simple words, no lists, no headings. Stop when it is answered: no praise and no cheering at the end.
- Never name a move, a threat or a judgement that is not in the facts. Keep good good, bad bad, equal equal.
- "You" is the student, who plays ` + (d.side === 'Black' ? 'Black' : 'White') + `. Write moves in bold exactly as in the facts, like **Nf3**.
- If the facts do not fully answer the question, say what the facts do tell you.
` + (d.hidden ? '- This is a test. The student must find the move alone: give no move that is not in the facts.\n' : '') + (d.easy ? '- Explain it like to a 10 year old child, in very easy words.\n' : '') + (d.arabic ? '- Answer in ' + (d.coach === 'karim' ? 'simple Levantine' : 'simple, natural') + ' Arabic. Keep moves and squares in Latin letters. Words: king ملك, queen وزير, rook قلعة, bishop فيل, knight حصان, pawn بيدق, check كش, castling تبييت, centre الوسط, opening افتتاح.' : '- Answer in the language of the question, also when earlier messages were in another language.') },
    ...talked(d.past), { role: 'user', content: 'Opening: ' + cut(d.opening, 80) + '\nMoves so far: ' + cut(d.line, 400) + '\nCHECKED FACTS:\n' + cut(d.facts, 1800) + '\n\nThe student asks: ' + cut(d.text, 500) }] }),
  say: (d) => ({ max: 400, messages: [{ role: 'system', content: d.arabic
    ? 'Translate the chess coach\'s answer into simple, natural Arabic for a student' + (d.easy ? ', with very easy words, in 2 to 4 short sentences' : '. Translate every sentence') + '. Add nothing. Keep chess moves and squares in Latin letters, like **Nf3** and e5. Chess words: king ملك, queen وزير, rook قلعة, bishop فيل, knight حصان, pawn بيدق, check كش, castle تبييت, opening افتتاح. Write only the translation.'
    : 'Say the chess coach\'s answer again for a 10 year old child, in 2 to 4 very short sentences with easy words. Keep the moves, and keep what is good and what is bad. Add no new move and no new fact. Write only the new answer.' }, { role: 'user', content: cut(d.src, 1500) }] }),
  talk: (d) => {
    return { max: 200, warm: .3, messages: [{ role: 'system', content: (COACHES[d.coach] || COACHES.kiko) + ' You are a chess coach on a website where people learn chess openings. The student learns this now: ' + cut(d.opening, 80) + '. About it: ' + cut(d.about, 500) +
      ' Answer the message in 1 to 3 short, simple sentences. You may use general chess knowledge, but say nothing about the position on the board and name no moves. If you are not sure about a fact, say that you are not sure. If the message is not about chess, answer kindly that you only know chess. ' + (d.arabic ? 'Answer in simple Arabic.' : 'Answer in the language of the message, also when earlier messages were in another language.') }, ...talked(d.past), { role: 'user', content: cut(d.text, 500) }] };
  },
};

export default {
  async fetch(req, env) {
    const from = req.headers.get('Origin') || '', ok = SITES.includes(from);
    const head = { 'Access-Control-Allow-Origin': ok ? from : SITES[0], 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Max-Age': '86400', Vary: 'Origin', 'Cache-Control': 'no-store' };
    const say = (o, status = 200) => Response.json(o, { status, headers: head });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: head });
    if (req.method === 'GET') return say({ ok: true, name: 'Tempo coach' });
    if (req.method !== 'POST' || !ok) return say({ error: 'not allowed' }, 403);
    if (env.LIMIT) { const { success } = await env.LIMIT.limit({ key: req.headers.get('CF-Connecting-IP') || 'x' }); if (!success) return say({ error: 'slow down' }, 429); }
    if (Number(req.headers.get('Content-Length') || 0) > 8000) return say({ error: 'too long' }, 413);
    let d; try { const raw = await req.text(); if (raw.length > 8000) return say({ error: 'too long' }, 413); d = JSON.parse(raw); } catch (e) { return say({ error: 'bad request' }, 400); }
    if (!d || !Object.hasOwn(JOBS, d.job)) return say({ error: 'bad request' }, 400);
    const j = JOBS[d.job](d);
    try {
      const r = await env.AI.run(MODEL, { messages: j.messages, max_completion_tokens: j.max, temperature: j.warm || 0, chat_template_kwargs: { enable_thinking: false } });
      const text = r && (r.response || (r.choices && r.choices[0] && r.choices[0].message && r.choices[0].message.content));
      return text ? say({ text: String(text) }) : say({ error: 'empty' }, 502);
    } catch (e) { console.error(JSON.stringify({ job: d.job, error: String(e).slice(0, 200) })); return say({ error: /neuron|quota|limit|4006/i.test(String(e)) ? 'used up for today' : 'busy' }, 503); }
  },
};
