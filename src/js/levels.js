/* Levels (one per variation) and spaced-repetition progress, saved in localStorage. */
window.OL = window.OL || {};
(function (OL) {
  var C = OL.Chess;
  var DAY = 86400000;
  var GAPS = [1, 3, 7, 16, 35]; // days until the next review, by box
  var KEY = 'openingLab.progress.v1';

  // Openings are written as lines of [san, rating, why]; merge them into one move tree.
  // `after` names moves already given by an earlier line. Each leaf remembers the line that made it (its level name).
  function buildTree(op) {
    var root = [];
    op.lines.forEach(function (line) {
      var kids = root, pos = C.start(), leaf = null;
      var fail = function (msg) { throw new Error(op.name + ' / ' + line.name + ': ' + msg); };
      (line.after ? line.after.split(/\s+/) : []).forEach(function (san) {
        var n = kids.filter(function (x) { return x.san === san; })[0];
        if (!n) fail('"' + san + '" in "after" is not in an earlier line');
        pos = C.apply(pos, { from: C.sq(n.from), to: C.sq(n.to) }); kids = n.replies;
      });
      line.moves.forEach(function (mv) {
        var san = mv[0], dest = san.indexOf('O-O') === 0 ? null : san.replace(/[+#]|=Q/g, '').slice(-2);
        var m = C.legal(pos).filter(function (x) { return (!dest || C.name(x.to) === dest) && C.san(pos, x) === san; })[0];
        if (!m) fail(san + ' is not a legal move here');
        var n = kids.filter(function (x) { return x.san === san; })[0];
        if (!n) { n = { san: san, from: C.name(m.from), to: C.name(m.to), rating: mv[1], why: mv[2], replies: [] }; kids.push(n); }
        pos = C.apply(pos, m); kids = n.replies; leaf = n;
      });
      if (leaf) leaf.line = line.name;
    });
    // full explanations (why.js) replace the short reasons, keyed by the moves from the start
    var full = (OL.WHY || {})[op.id];
    if (full) (function walk(kids, path) {
      kids.forEach(function (n) { var key = path ? path + ' ' + n.san : n.san; if (full[key]) n.why = full[key]; walk(n.replies, key); });
    })(root, '');
    return root;
  }
  OL.OPENINGS.forEach(function (op) { if (!op.tree) op.tree = buildTree(op); });

  // A position-tagged line: each node gets the position before it and its from/to indexes.
  function buildLevels(op) {
    var out = [];
    (function walk(kids, path, nodes, pos) {
      kids.forEach(function (n, j) {
        var m = { from: C.sq(n.from), to: C.sq(n.to) };
        var step = { node: n, before: pos, from: m.from, to: m.to, siblings: kids, index: j };
        var p = path.concat([j]), ns = nodes.concat([step]), next = C.apply(pos, m);
        if (n.replies.length) return walk(n.replies, p, ns, next);
        if (ns.length < 3) return; // a 1–2 move stub just points to another opening
        var nm = n.line || op.name;
        var user = op.userSide === 'white' ? 0 : 1;
        var watch = ns.some(function (s, i) { return i % 2 === user && s.node.rating === 'blunder'; });
        out.push({ key: p.join('.'), path: p, steps: ns, name: nm, watch: watch, finalPos: next });
      });
    })(op.tree, [], [], C.start());
    return out;
  }

  var cache = {};
  function levels(opId) {
    if (!cache[opId]) cache[opId] = buildLevels(opening(opId));
    return cache[opId];
  }
  function opening(opId) {
    return OL.OPENINGS.filter(function (o) { return o.id === opId; })[0] || OL.OPENINGS[0];
  }

  var store = null;
  function load() {
    if (store) return store;
    try { store = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { store = {}; }
    return store;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* private mode: progress lasts for this visit */ } }
  // a line that got longer keeps the progress of its shorter version (the same path, then the first move each time)
  function get(opId, key) {
    var s = load()[opId]; if (!s) return {};
    if (s[key]) return s[key];
    for (var k = key; /\.0$/.test(k);) { k = k.slice(0, -2); if (s[k]) return s[k]; }
    return {};
  }
  function set(opId, key, patch) {
    var s = load();
    s[opId] = s[opId] || {};
    s[opId][key] = Object.assign({}, s[opId][key] || {}, patch);
    save();
    return s[opId][key];
  }
  function reset() { store = {}; save(); }

  function markLearned(opId, lvl) {
    return set(opId, lvl.key, lvl.watch ? { learned: true, passed: true, seen: true } : { learned: true });
  }

  // mistakes → stars: 0 → 3, 1 → 2, 2 → 1, 3+ → fail
  function starsFor(mistakes) { return Math.max(0, 3 - mistakes); }

  function record(opId, lvl, mistakes, now) {
    now = now || Date.now();
    var p = get(opId, lvl.key), stars = starsFor(mistakes), pass = stars > 0;
    var box = pass ? (p.passed ? Math.min((p.box || 0) + 1, GAPS.length - 1) : 0) : 0;
    return set(opId, lvl.key, {
      learned: true, passed: p.passed || pass, stars: Math.max(p.stars || 0, stars), box: box,
      due: pass ? now + GAPS[box] * DAY : now, lastStars: stars
    });
  }

  function status(opId, i, now) {
    now = now || Date.now();
    var list = levels(opId), lvl = list[i], p = get(opId, lvl.key);
    return {
      learned: !!p.learned, passed: !!p.passed, seen: !!p.seen, stars: p.stars || 0,
      // every level is open: you study the lines you meet; the ladder only suggests an order
      locked: false,
      due: !!p.passed && !lvl.watch && (p.due || 0) <= now,
      dueAt: p.due || 0
    };
  }

  // Passed, quizzable levels sorted most-overdue first.
  function reviewPool(opId, exceptIndex, now) {
    now = now || Date.now();
    return levels(opId).map(function (l, i) { return { i: i, lvl: l, st: status(opId, i, now) }; })
      .filter(function (x) { return x.i !== exceptIndex && x.st.passed && !x.lvl.watch; })
      .sort(function (a, b) { return a.st.dueAt - b.st.dueAt; });
  }
  function dueCount(opId, now) {
    return reviewPool(opId, -1, now).filter(function (x) { return x.st.due; }).length;
  }

  OL.Levels = {
    opening: opening, levels: levels, status: status, markLearned: markLearned, record: record, starsFor: starsFor,
    reviewPool: reviewPool, dueCount: dueCount, reset: reset, GAPS: GAPS, DAY: DAY,
    _setStore: function (s) { store = s; } // tests
  };
})(window.OL);
