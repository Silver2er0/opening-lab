/* The coach's AI on the public site: downloading the model once, waking it up and talking to it.
   The work itself happens in brain/worker.js. Without it (no WebGPU, or the student never downloads it) the coach
   still answers from the lesson notes and Stockfish. */
window.OL = window.OL || {};
OL.Brain = (function () {
  var KEY = 'tempo.brain.v1';
  // Gemma 4 E2B: the smallest open model that kept to the facts in our tests. Qwen 3.5 2B (1.1 GB) did not: it changed who is better.
  var MODEL = { name: 'Gemma 4 E2B', by: 'Google', model: 'gemma-4-E2B-it-q4f16_1-MLC', mb: 2830 };
  var st = { state: 'checking', have: false, pct: 0, error: '' };   // checking | unsupported | off | loading | waking | ready
  var worker = null, seq = 0, calls = {}, subs = [], boot = null;
  function saved() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(Object.assign(saved(), o))); } catch (e) {} }
  function tell() { subs.forEach(function (f) { try { f(st); } catch (e) {} }); }
  function set(o) { Object.assign(st, o); tell(); }
  // phones and small computers do not have the memory for it; Safari does not say how much there is
  function big() { return !(/iphone|ipad|ipod|android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform || '')) || (navigator.deviceMemory && navigator.deviceMemory < 8)); }

  function call(job, o, onPart) {
    return new Promise(function (ok, no) {
      if (!worker) {
        worker = new Worker('brain/worker.js', { type: 'module' });
        worker.onmessage = function (e) {
          var m = e.data, c = calls[m.id]; if (!c) return;
          if (!m.done) { if (c.part) c.part(m); return; }
          delete calls[m.id]; if (m.error) c.no(new Error(m.error)); else c.ok(m);
        };
        worker.onerror = function (e) { kill(e.message || 'The AI could not start.'); };
      }
      var id = ++seq; calls[id] = { ok: ok, no: no, part: onPart };
      worker.postMessage(Object.assign({ id: id, job: job }, o));
    });
  }
  function kill(why) {
    if (worker) worker.terminate(); worker = null;
    var c = calls; calls = {}; Object.keys(c).forEach(function (k) { c[k].no(new Error(why || 'stopped')); });
  }

  // Can this browser run it at all? Asked once.
  var able = (function () {
    if (window.claude || location.protocol.indexOf('http') !== 0 || !navigator.gpu || typeof Worker === 'undefined' || !big()) return Promise.resolve(false);
    return navigator.gpu.requestAdapter().then(function (a) { return !!a && a.features.has('shader-f16'); }).catch(function () { return false; });
  })().then(function (yes) { set({ state: yes ? 'off' : 'unsupported', have: !!(yes && saved().have === MODEL.model) }); return yes; });

  // Download (first time) or wake up (already on this computer).
  function start() {
    if (boot) return boot;
    var had = st.have;
    set({ state: had ? 'waking' : 'loading', pct: 0, error: '' });
    var mine = boot = able.then(function (yes) {
      if (!yes) throw new Error('unsupported');
      if (navigator.storage && navigator.storage.persist && !had) navigator.storage.persist().catch(function () {});
      return call('load', { model: MODEL.model }, function (p) { if (boot === mine) set({ pct: Math.max(st.pct, Math.min(1, p.progress || 0)) }); });
    }).then(function () { if (boot === mine) { save({ have: MODEL.model }); set({ state: 'ready', have: true, pct: 1 }); } return true; },
      function (e) {
        if (boot !== mine) return false;
        boot = null; kill();
        var t = String(e.message || e);
        set({ state: 'off', pct: 0, error: t === 'stopped' ? '' : /quota|storage/i.test(t) ? 'There is not enough free space for it.' : /memory|lost|allocat|buffer/i.test(t) ? 'This computer does not have enough graphics memory for it.' : /fetch|network|load/i.test(t) ? 'The download stopped. Check your internet and press the button again: it goes on from where it was.' : 'It could not start here. The coach still answers with Stockfish.', raw: t });
        return false;
      });
    return mine;
  }
  // On later visits: wake the model only when the student goes to write, and only if it is really still here.
  function wake() {
    if (boot) return boot;
    if (!st.have) return Promise.resolve(false);
    return call('has', { model: MODEL.model }).then(function (r) {
      if (boot) return boot;
      if (r.has) return start();
      save({ have: false }); set({ have: false }); return false;
    }, function () { return false; });
  }
  function stop() { boot = null; kill('stopped'); set({ state: 'off', pct: 0, error: '' }); }
  function remove() {
    return call('remove', { model: MODEL.model }).catch(function () {}).then(function () { boot = null; kill(); save({ have: false }); set({ state: 'off', have: false, pct: 0, error: '' }); });
  }
  function chat(messages, onText, o) {
    return call('chat', Object.assign({ messages: messages }, o), function (p) { if (onText && p.partial) onText(p.partial); });
  }
  return { able: able, state: st, model: MODEL, size: (MODEL.mb / 1000).toFixed(1) + ' GB', start: start, wake: wake, stop: stop, remove: remove, chat: chat,
    halt: function () { if (worker) call('stop', {}).catch(function () {}); }, on: function (f) { subs.push(f); } };
})();
