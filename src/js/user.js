/* Your own data, kept in this browser: favourites, openings you tried, practice days, quiz accuracy,
   the mistake bank, per-position results and settings. Level progress stays in levels.js. */
window.OL = window.OL || {};
(function (OL) {
  var KEY = 'openingLab.user.v1', PROGRESS = 'openingLab.progress.v1';
  var DEFAULTS = { pieces: 'maestro', theme: 'ice', coords: true, lastMove: true, speed: 'normal', autoNext: true, sound: true, speak: false, dark: false, warn: true, strength: 'club' };
  var data = null;
  function load() {
    if (data) return data;
    try { data = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { data = {}; }
    data.favs = data.favs || [];
    data.visits = data.visits || {};
    data.days = data.days || {};
    data.daily = data.daily || {};
    data.pos = data.pos || {};
    data.mistakes = data.mistakes || {};
    data.settings = Object.assign({}, DEFAULTS, data.settings || {});
    // sound became on by default (Dec 2026): turn it on once for everyone; after that the setting is theirs
    if (!data.soundV2) { data.settings.sound = true; data.soundV2 = true; }
    if (!data.lookV3) { data.settings.pieces = 'maestro'; data.settings.theme = 'ice'; data.lookV2 = data.lookV3 = true; }   // Maestro pieces and the ice board, once
    // the answer courses go to My openings next to the opening they belong to, once (Petrov → vs King's Gambit, Ruy Lopez → vs Caro-Kann)
    if (!data.pairsV1) {
      [['petrov', 'vs-kings-gambit'], ['ruy-lopez', 'vs-caro-kann']].forEach(function (p) {
        var i = data.favs.indexOf(p[0]);
        if (i >= 0 && data.favs.indexOf(p[1]) < 0) data.favs.splice(i + 1, 0, p[1]);
      });
      data.pairsV1 = true; save();
    }
    return data;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* private mode */ } }
  var dayOf = function (t) { var d = new Date(t || Date.now()); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };

  // favourites
  function isFav(id) { return load().favs.indexOf(id) >= 0; }
  function toggleFav(id) {
    var d = load(), i = d.favs.indexOf(id);
    if (i >= 0) d.favs.splice(i, 1); else d.favs.push(id);
    var pair = { petrov: 'vs-kings-gambit', 'ruy-lopez': 'vs-caro-kann' }[id];   // starring the opening also stars its answer course
    if (i < 0 && pair && d.favs.indexOf(pair) < 0) d.favs.push(pair);
    save(); return i < 0;
  }
  function favs() { return load().favs.slice(); }

  // openings you tried; `where` remembers the last lesson so "Continue" can go back to it
  function visit(id, where) {
    var d = load(), v = d.visits[id] || {};
    v.at = Date.now(); if (where) v.where = where;
    d.visits[id] = v; save();
  }
  function tried() {
    var v = load().visits;
    return Object.keys(v).map(function (id) { return { id: id, at: v[id].at, where: v[id].where }; }).sort(function (a, b) { return b.at - a.at; });
  }
  function lastLesson() { return tried().filter(function (t) { return t.where; })[0] || null; }

  // practice days and streak
  function practised(now) { load().days[dayOf(now)] = 1; save(); }
  function streak(now) {
    var d = load().days, n = 0, t = now || Date.now();
    if (!d[dayOf(t)]) t -= 864e5; // a streak is still alive until the end of today
    while (d[dayOf(t)]) { n++; t -= 864e5; }
    return n;
  }
  function lastDays(n, now) {
    var d = load().days, out = [], t = now || Date.now();
    for (var i = n - 1; i >= 0; i--) out.push(!!d[dayOf(t - i * 864e5)]);
    return out;
  }

  // quiz answers: per opening per day, and per position (for weak spots)
  function answer(opId, posKey, ok, info, now) {
    var d = load(), day = dayOf(now);
    d.daily[opId] = d.daily[opId] || {};
    var a = d.daily[opId][day] = d.daily[opId][day] || { ok: 0, bad: 0 };
    a[ok ? 'ok' : 'bad']++;
    var p = d.pos[opId + '|' + posKey] = d.pos[opId + '|' + posKey] || { op: opId, sans: posKey, ok: 0, bad: 0 };
    p[ok ? 'ok' : 'bad']++;
    if (info) { p.right = info.right; p.why = info.why; p.ply = info.ply; p.level = info.level; }
    practised(now);
    save();
  }
  function accuracy(opId, days, now) {
    var d = load().daily[opId] || {}, ok = 0, bad = 0, t = now || Date.now();
    Object.keys(d).forEach(function (day) {
      if (days && (t - new Date(day + 'T12:00:00').getTime()) > days * 864e5) return;
      ok += d[day].ok; bad += d[day].bad;
    });
    return ok + bad ? Math.round(100 * ok / (ok + bad)) : null;
  }
  function weakSpots(opId, n) {
    var p = load().pos;
    return Object.keys(p).map(function (k) { return p[k]; })
      .filter(function (x) { return x.op === opId && x.bad > 0; })
      .sort(function (a, b) { return (b.bad / (b.ok + b.bad)) - (a.bad / (a.ok + a.bad)) || b.bad - a.bad; })
      .slice(0, n || 3);
  }
  function posStats(opId, posKey) { return load().pos[opId + '|' + posKey] || null; }

  // mistake bank: a position leaves after two right answers in a row
  function addMistake(m) {
    var d = load(), key = m.op + '|' + m.sans, cur = d.mistakes[key] || { op: m.op, sans: m.sans, times: 0 };
    cur.times++; cur.streak = 0; cur.last = Date.now(); cur.wrong = m.wrong; cur.right = m.right; cur.why = m.why; cur.ply = m.ply; cur.level = m.level;
    d.mistakes[key] = cur; save();
  }
  function mistakeAnswer(key, ok) {
    var d = load(), m = d.mistakes[key];
    if (!m) return null;
    if (ok) { m.streak = (m.streak || 0) + 1; if (m.streak >= 2) { delete d.mistakes[key]; save(); return { cleared: true }; } }
    else { m.streak = 0; m.times++; m.last = Date.now(); }
    save(); return m;
  }
  function mistakes(opId) {
    var all = load().mistakes;
    return Object.keys(all).map(function (k) { var m = all[k]; m.key = k; return m; })
      .filter(function (m) { return !opId || m.op === opId; })
      .sort(function (a, b) { return b.last - a.last; });
  }

  // settings
  function settings() { return Object.assign({}, load().settings); }
  function setSetting(k, v) { load().settings[k] = v; save(); }

  // backup: every Tempo key in one file
  function backup() {
    var out = { app: 'Tempo', version: 1, saved: new Date().toISOString() };
    [KEY, PROGRESS].forEach(function (k) { try { out[k] = JSON.parse(localStorage.getItem(k)); } catch (e) { out[k] = null; } });
    return JSON.stringify(out, null, 1);
  }
  function restore(text) {
    var o = JSON.parse(text);
    if (!o || (o.app !== 'Tempo' && o.app !== 'Opening Lab')) throw new Error('This is not a Tempo backup file.');
    [KEY, PROGRESS].forEach(function (k) { if (o[k]) localStorage.setItem(k, JSON.stringify(o[k])); });
    data = null;
  }

  // Move sounds, made with Web Audio (no sound files): a wooden "clack" for a move, a sharper one for a capture,
  // two for castling, a soft bell for check and a low thud for an illegal move.
  var ctx = null, noise = null, master = null;
  function audio() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
      var n = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.25), ctx.sampleRate), d = n.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      noise = n;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  // browsers only allow sound after the first tap or key press
  if (typeof window !== 'undefined' && window.addEventListener) ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, function unlock() { if (load().settings.sound) audio(); window.removeEventListener(ev, unlock, true); }, true); });
  function env(g, t, peak, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
  function click(t, peak, freq, q, dur) {
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    env(g, t, peak, dur); s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.02);
  }
  function body(t, peak, f0, f1, dur, type) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, peak, dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  function clack(t, hard) {
    click(t, hard ? 1.0 : 0.8, hard ? 2300 : 1700, 1.1, hard ? 0.06 : 0.045);
    click(t + 0.003, hard ? 0.45 : 0.3, 3600, 2, 0.022);
    body(t, hard ? 0.55 : 0.45, hard ? 230 : 190, hard ? 95 : 90, hard ? 0.11 : 0.09);
    if (hard) click(t + 0.014, 0.5, 1300, 1.4, 0.05);
  }
  OL.Sound = function (kind) {
    try {
      if (kind === true) kind = 'capture'; else if (!kind) kind = 'move';
      if (!audio()) return;
      var t = ctx.currentTime + 0.005;
      if (kind === 'illegal') { body(t, 0.22, 150, 105, 0.14, 'triangle'); return; }
      if (kind === 'castle') { clack(t, false); clack(t + 0.1, false); }
      else clack(t, kind === 'capture' || kind === 'capture+check');
      if (kind === 'check' || kind === 'capture+check') { body(t + 0.06, 0.16, 880, 870, 0.3); body(t + 0.06, 0.07, 1320, 1310, 0.25); }
    } catch (e) { /* no audio */ }
  };

  OL.User = {
    isFav: isFav, toggleFav: toggleFav, favs: favs, visit: visit, tried: tried, lastLesson: lastLesson,
    practised: practised, streak: streak, lastDays: lastDays, answer: answer, accuracy: accuracy, weakSpots: weakSpots, posStats: posStats,
    addMistake: addMistake, mistakeAnswer: mistakeAnswer, mistakes: mistakes, settings: settings, setSetting: setSetting,
    backup: backup, restore: restore, dayOf: dayOf, _reset: function () { data = { }; save(); data = null; }
  };
})(window.OL);
