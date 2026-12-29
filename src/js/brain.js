/* The coach's AI on the public site: which model, downloading it once, waking it up and talking to it.
   The work itself happens in brain/worker.js. Without it (no WebGPU, or the student never downloads it) the coach
   still answers from the lesson notes and Stockfish. */
window.OL = window.OL || {};
OL.Brain = (function () {
  var KEY = 'tempo.brain.v1';
  var MODELS = [
    { id: 'small', name: 'Small', model: 'Qwen3.5-0.8B-q4f16_1-MLC', slow: 'Qwen3.5-0.8B-q4f32_1-MLC', mb: 450, needs: 2, by: 'Qwen 3.5, 0.8B' },
    { id: 'normal', name: 'Normal', model: 'Qwen3.5-2B-q4f16_1-MLC', slow: 'Qwen3.5-2B-q4f32_1-MLC', mb: 1080, needs: 4, by: 'Qwen 3.5, 2B' },
    { id: 'smart', name: 'Smart', model: 'gemma-4-E2B-it-q4f16_1-MLC', slow: null, mb: 2830, needs: 8, by: 'Google Gemma 4, E2B' }
  ];
  var st = { state: 'checking', choice: null, pct: 0, error: '' };   // checking | unsupported | off | loading | waking | ready
  var worker = null, seq = 0, calls = {}, subs = [], f16 = true, boot = null;
  function saved() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(Object.assign(saved(), o))); } catch (e) {} }
  function tell() { subs.forEach(function (f) { try { f(st); } catch (e) {} }); }
  function set(o) { Object.assign(st, o); tell(); }
  function by(id) { return MODELS.filter(function (m) { return m.id === id; })[0]; }
  function name(m) { return f16 ? m.model : m.slow; }
  function phone() { return /iphone|ipad|ipod|android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform || '')); }
  function best() { return phone() || (navigator.deviceMemory && navigator.deviceMemory < 8) ? 'small' : 'normal'; }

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
    if (window.claude || location.protocol.indexOf('http') !== 0 || !navigator.gpu || typeof Worker === 'undefined') return Promise.resolve(false);
    return navigator.gpu.requestAdapter().then(function (a) { if (!a) return false; f16 = a.features.has('shader-f16'); return true; }).catch(function () { return false; });
  })().then(function (yes) {
    if (!f16) MODELS = MODELS.filter(function (m) { return m.slow; });
    var s = saved(), c = by(s.choice) ? s.choice : best();
    set({ state: yes ? 'off' : 'unsupported', choice: c, have: !!(yes && s.have && by(s.choice)) });
    return yes;
  });

  // Download (first time) or wake up (already on this computer).
  function start(id) {
    var m = by(id || st.choice), had = st.have && m.id === st.choice;
    if (boot && st.choice === m.id) return boot;
    if (boot) kill('changed');
    save({ choice: m.id, have: had });
    set({ state: had ? 'waking' : 'loading', choice: m.id, have: had, pct: 0, error: '' });
    var mine = boot = able.then(function (yes) {
      if (!yes) throw new Error('unsupported');
      if (navigator.storage && navigator.storage.persist && !had) navigator.storage.persist().catch(function () {});
      return call('load', { model: name(m) }, function (p) { if (boot === mine) set({ pct: Math.max(st.pct, Math.min(1, p.progress || 0)) }); });
    }).then(function () { if (boot === mine) { save({ have: true }); set({ state: 'ready', have: true, pct: 1 }); } return true; },
      function (e) {
        if (boot !== mine) return false;
        boot = null; kill();
        var t = String(e.message || e);
        set({ state: 'off', pct: 0, error: t === 'stopped' ? '' : /quota|storage/i.test(t) ? 'There is not enough free space for it.' : /memory|lost|allocat|buffer/i.test(t) ? 'This computer does not have enough graphics memory for it. Try the small one.' : /fetch|network|load/i.test(t) ? 'The download stopped. Check your internet and press the button again: it goes on from where it was.' : 'It could not start here. The coach still answers with Stockfish.', raw: t });
        return false;
      });
    return mine;
  }
  // On later visits: wake the model only when the student goes to write, and only if it is really still here.
  function wake() {
    if (boot) return boot;
    if (!st.have) return Promise.resolve(false);
    return call('has', { model: name(by(st.choice)) }).then(function (r) {
      if (boot) return boot;
      if (r.has) return start(st.choice);
      save({ have: false }); set({ have: false }); return false;
    }, function () { return false; });
  }
  function stop() { boot = null; kill('stopped'); set({ state: 'off', pct: 0, error: '' }); }
  function remove() {
    var m = by(st.choice);
    return call('remove', { model: name(m) }).catch(function () {}).then(function () { boot = null; kill(); save({ have: false }); set({ state: 'off', have: false, pct: 0, error: '' }); });
  }
  function chat(messages, onText, o) {
    return call('chat', Object.assign({ messages: messages }, o), function (p) { if (onText && p.partial) onText(p.partial); });
  }
  function size(m) { return m.mb < 1000 ? m.mb + ' MB' : (m.mb / 1000).toFixed(1) + ' GB'; }
  return { able: able, state: st, models: function () { return MODELS; }, get: by, best: best, size: size, start: start, wake: wake, stop: stop, remove: remove, chat: chat,
    halt: function () { if (worker) call('stop', {}).catch(function () {}); }, on: function (f) { subs.push(f); }, choose: function (id) { if (!boot && by(id)) { save({ choice: id, have: false }); set({ choice: id, have: false }); } }, _set: set };
})();
