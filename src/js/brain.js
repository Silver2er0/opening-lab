/* The coach's AI on the public site. It runs on our own server (server/worker.js), so there is nothing to download.
   If the server is busy, offline or not there, the coach answers from the lesson notes and Stockfish alone. */
window.OL = window.OL || {};
OL.Brain = (function () {
  var API = 'https://tempo-coach.ahmadallahham251.workers.dev/';   // the address of server/worker.js
  var rest = 0;   // after a failure: leave the server alone until then
  function ready() { return !!API && !window.claude && navigator.onLine !== false && Date.now() > rest; }
  function run(job, data) {
    var stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, 25000);
    return fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign({ job: job }, data)), signal: stop.signal }).then(function (r) {
      if (!r.ok) throw new Error('server ' + r.status);
      return r.json();
    }).then(function (r) { clearTimeout(timer); return r.text || ''; }, function (e) { clearTimeout(timer); rest = Date.now() + 60000; throw e; });
  }
  // Earlier versions kept a 2.8 GB model in the browser. Give that space back.
  try {
    if (localStorage.getItem('tempo.brain.v1') && window.caches) caches.keys().then(function (k) {
      return Promise.all(k.filter(function (n) { return /^webllm/.test(n); }).map(function (n) { return caches.delete(n); }));
    }).then(function () { localStorage.removeItem('tempo.brain.v1'); }).catch(function () {});
  } catch (e) {}
  return { ready: ready, run: run, _api: function (u) { API = u; rest = 0; } };
})();
