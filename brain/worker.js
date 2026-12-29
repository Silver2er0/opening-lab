/* The coach's own AI. It runs a small open model on this computer's graphics chip (WebGPU) with WebLLM (Apache 2.0),
   in a worker so the page never freezes. Nothing the student writes leaves the computer. */
import { MLCEngine, prebuiltAppConfig, hasModelInCache, deleteModelAllInfoInCache } from './web-llm.min.js';
let engine = null, loaded = null, stopped = false;
const say = (id, o) => self.postMessage(Object.assign({ id }, o));
const make = () => { if (!engine) engine = new MLCEngine({ appConfig: prebuiltAppConfig, logLevel: 'WARN' }); return engine; };
const jobs = {
  has: async (m) => ({ has: await hasModelInCache(m.model) }),
  remove: async (m) => { if (engine) { await engine.unload(); loaded = null; } await deleteModelAllInfoInCache(m.model); return {}; },
  load: async (m) => {
    const e = make();
    e.setInitProgressCallback((p) => say(m.id, { progress: p.progress, text: p.text }));
    if (loaded !== m.model) { await e.reload(m.model); loaded = m.model; }
    return {};
  },
  chat: async (m) => {
    stopped = false;
    let text = '', last = 0;
    const req = { messages: m.messages, stream: true, stream_options: { include_usage: true }, temperature: m.temperature ?? 0.3, top_p: 0.9, max_tokens: m.max || 260 };
    if (/Qwen3|MiniCPM5/.test(loaded)) req.extra_body = { enable_thinking: false };
    let usage = null;
    for await (const c of await engine.chat.completions.create(req)) {
      text += c.choices[0]?.delta?.content || '';
      if (c.usage) usage = c.usage;
      if (stopped) { engine.interruptGenerate(); continue; }
      if (performance.now() - last > 60) { last = performance.now(); say(m.id, { partial: text }); }
    }
    return { text, usage };
  },
  stop: async () => { stopped = true; return {}; }
};
self.onmessage = async (ev) => {
  const m = ev.data;
  try { say(m.id, Object.assign({ done: true }, await jobs[m.job](m))); }
  catch (e) { say(m.id, { done: true, error: String((e && e.message) || e) }); }
};
