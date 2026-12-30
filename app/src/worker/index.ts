import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { HTTPException } from 'hono/http-exception';
import { secureHeaders } from 'hono/secure-headers';
import { coachRequest } from '../shared/coach';
import { promptFor } from './prompts';

const MODEL = '@cf/google/gemma-4-26b-a4b-it';

/** The part of the AI's reply that we read. Models answer in one of these two shapes. */
interface AiReply {
  response?: string;
  choices?: { message?: { content?: string | null } }[];
}
const wordsOf = (r: AiReply) => (r.response ?? r.choices?.[0]?.message?.content ?? '').trim();

/** Tempo's server. The website itself is served as static files; only /api comes here. No question is stored. */
const app = new Hono<{ Bindings: Env }>()
  .basePath('/api')
  .use(secureHeaders())
  .get('/health', c => c.json({ ok: true, name: 'Tempo' }))
  .post(
    '/coach',
    // only our own page may ask, so this address is not a free chatbot for others
    async (c, next) => {
      if (c.req.header('origin') !== new URL(c.req.url).origin) throw new HTTPException(403, { message: 'not allowed' });
      const { success } = await c.env.LIMIT.limit({ key: c.req.header('cf-connecting-ip') ?? 'unknown' });
      if (!success) throw new HTTPException(429, { message: 'slow down' });
      c.header('Cache-Control', 'no-store');
      await next();
    },
    bodyLimit({
      maxSize: 16_000,
      onError: () => {
        throw new HTTPException(413, { message: 'too long' });
      },
    }),
    zValidator('json', coachRequest, r => {
      if (!r.success) throw new HTTPException(400, { message: 'bad request' });
    }),
    async c => {
      const job = c.req.valid('json'),
        { messages, maxTokens, temperature } = promptFor(job);
      const reply = (await c.env.AI.run(MODEL, {
        messages,
        max_completion_tokens: maxTokens,
        temperature,
        chat_template_kwargs: { enable_thinking: false },
      })) as AiReply;
      const text = wordsOf(reply);
      if (!text) throw new HTTPException(502, { message: 'empty answer' });
      return c.json({ text });
    },
  );

app.notFound(c => c.json({ error: 'not found' }, 404));
app.onError((e, c) => {
  if (e instanceof HTTPException) return c.json({ error: e.message }, e.status);
  console.error(JSON.stringify({ path: c.req.path, error: String(e).slice(0, 200) }));
  // the free AI has a daily amount; the website then answers from its lesson notes
  return c.json({ error: /neuron|quota|limit|4006/i.test(String(e)) ? 'used up for today' : 'busy' }, 503);
});

export type Api = typeof app;
export default app;
