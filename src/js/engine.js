/* Tempo engine: alpha-beta search with quiescence and piece-square evaluation.
   OL.engineMain() returns { analyse }. In the page it runs inside a Web Worker built from this
   function's source, so the board never freezes while it thinks.
   analyse(pos, ms, onDepth) scores EVERY legal move for the side to move, with each move's best reply.
   ponytail: no transposition table or opening-specific pruning; depth 4–6 in about a second is enough
   to spot tactics and sound developing moves. Swap in Stockfish if you need master-level evaluation. */
window.OL = window.OL || {};
OL.engineMain = function () {
  var MATE = 100000, INF = 1000000;
  var VAL = [0, 82, 337, 365, 477, 1025, 0];
  var PST = [null,
    [0,0,0,0,0,0,0,0,98,134,61,95,68,126,34,-11,-6,7,26,31,65,56,25,-20,-14,13,6,21,23,12,17,-23,-27,-2,-5,12,17,6,10,-25,-26,-4,-4,-10,3,3,33,-12,-35,-1,-20,-23,-15,24,38,-22,0,0,0,0,0,0,0,0],
    [-167,-89,-34,-49,61,-97,-15,-107,-73,-41,72,36,23,62,7,-17,-47,60,37,65,84,129,73,44,-9,17,19,53,37,69,18,22,-13,4,16,13,28,19,21,-8,-23,-9,12,10,19,17,25,-16,-29,-53,-12,-3,-1,18,-14,-19,-105,-21,-58,-33,-17,-28,-19,-23],
    [-29,4,-82,-37,-25,-42,7,-8,-26,16,-18,-13,30,59,18,-47,-16,37,43,40,35,50,37,-2,-4,5,19,50,37,37,7,-2,-6,13,13,26,34,12,10,4,0,15,15,15,14,27,18,10,4,15,16,0,7,21,33,1,-33,-3,-14,-21,-13,-12,-39,-21],
    [32,42,32,51,63,9,31,43,27,32,58,62,80,67,26,44,-5,19,26,36,17,45,61,16,-24,-11,7,26,24,35,-8,-20,-36,-26,-12,-1,9,-7,6,-23,-45,-25,-16,-17,3,0,-5,-33,-44,-16,-20,-9,-1,11,-6,-71,-19,-13,1,17,16,7,-37,-26],
    [-28,0,29,12,59,44,43,45,-24,-39,-5,1,-16,57,28,54,-13,-17,7,8,29,56,47,57,-27,-27,-16,-16,-1,17,-2,1,-9,-26,-9,-10,-2,-4,3,-3,-14,2,-11,-2,-5,2,14,5,-35,-8,11,2,8,15,-3,1,-1,-18,-9,10,-15,-25,-31,-50],
    [-65,23,16,-15,-56,-34,2,13,29,-1,-20,-7,-8,-4,-38,-29,-9,24,2,-16,-20,6,22,-22,-17,-20,-12,-27,-30,-25,-14,-36,-49,-1,-27,-39,-46,-44,-33,-51,-14,-14,-22,-46,-44,-30,-15,-27,1,7,-8,-64,-43,-16,9,8,-15,36,12,-54,8,-28,24,14]
  ];
  var KN = [], KG = [];
  (function () {
    var kn = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]], kg = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
    for (var s = 0; s < 64; s++) {
      KN[s] = []; KG[s] = [];
      var r = s >> 3, c = s & 7;
      kn.forEach(function (d) { var rr = r + d[0], cc = c + d[1]; if (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) KN[s].push(rr * 8 + cc); });
      kg.forEach(function (d) { var rr = r + d[0], cc = c + d[1]; if (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) KG[s].push(rr * 8 + cc); });
    }
  })();
  var DIAG = [[-1,-1],[-1,1],[1,-1],[1,1]], ORTH = [[-1,0],[1,0],[0,-1],[0,1]];

  var B = new Int8Array(64), side = 1, castle = 0, ep = -1, kings = [0, 0];
  var stack = [], nodes = 0, deadline = 0, stop = false;
  // Zobrist keys (two 32-bit halves) and a transposition table remembering positions already searched.
  var rnd = (function () { var x = 0x9e3779b9 | 0; return function () { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return x | 0; }; })();
  var ZP = [], ZP2 = [], ZC = [], ZC2 = [], ZE = [], ZE2 = [], ZS = rnd(), ZS2 = rnd();
  for (var zi = 0; zi < 13 * 64; zi++) { ZP.push(rnd()); ZP2.push(rnd()); }
  for (zi = 0; zi < 16; zi++) { ZC.push(rnd()); ZC2.push(rnd()); }
  for (zi = 0; zi < 64; zi++) { ZE.push(rnd()); ZE2.push(rnd()); }
  var h1 = 0, h2 = 0;
  var TT_SIZE = 1 << 20, TT_MASK = TT_SIZE - 1;
  var ttKey = new Int32Array(TT_SIZE), ttMove = new Int32Array(TT_SIZE), ttScore = new Int32Array(TT_SIZE), ttDepth = new Int8Array(TT_SIZE), ttFlag = new Int8Array(TT_SIZE);
  var killers = new Int32Array(128 * 2);
  function rehash() {
    h1 = 0; h2 = 0;
    for (var i = 0; i < 64; i++) if (B[i]) { h1 ^= ZP[(B[i] + 6) * 64 + i]; h2 ^= ZP2[(B[i] + 6) * 64 + i]; }
    h1 ^= ZC[castle]; h2 ^= ZC2[castle];
    if (ep >= 0) { h1 ^= ZE[ep]; h2 ^= ZE2[ep]; }
    if (side === -1) { h1 ^= ZS; h2 ^= ZS2; }
  }
  function zx(p, sq) { h1 ^= ZP[(p + 6) * 64 + sq]; h2 ^= ZP2[(p + 6) * 64 + sq]; }

  function load(pos) {
    var map = { p: 1, n: 2, b: 3, r: 4, q: 5, k: 6 };
    for (var i = 0; i < 64; i++) {
      var ch = pos.b[i];
      B[i] = ch === '.' ? 0 : (ch === ch.toUpperCase() ? 1 : -1) * map[ch.toLowerCase()];
      if (B[i] === 6) kings[0] = i; if (B[i] === -6) kings[1] = i;
    }
    side = pos.turn === 'w' ? 1 : -1;
    castle = (pos.castle.indexOf('K') >= 0 ? 1 : 0) | (pos.castle.indexOf('Q') >= 0 ? 2 : 0) | (pos.castle.indexOf('k') >= 0 ? 4 : 0) | (pos.castle.indexOf('q') >= 0 ? 8 : 0);
    ep = pos.ep;
    rehash();
  }

  function attacked(s, by) {
    var r = s >> 3, c = s & 7, i, t;
    var pr = by === 1 ? r + 1 : r - 1;
    if (pr >= 0 && pr < 8) {
      if (c > 0 && B[pr * 8 + c - 1] === by) return true;
      if (c < 7 && B[pr * 8 + c + 1] === by) return true;
    }
    var kn = KN[s]; for (i = 0; i < kn.length; i++) if (B[kn[i]] === 2 * by) return true;
    var kg = KG[s]; for (i = 0; i < kg.length; i++) if (B[kg[i]] === 6 * by) return true;
    for (i = 0; i < 4; i++) {
      var d = DIAG[i], rr = r + d[0], cc = c + d[1];
      while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) { t = B[rr * 8 + cc]; if (t) { if (t === 3 * by || t === 5 * by) return true; break; } rr += d[0]; cc += d[1]; }
      d = ORTH[i]; rr = r + d[0]; cc = c + d[1];
      while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) { t = B[rr * 8 + cc]; if (t) { if (t === 4 * by || t === 5 * by) return true; break; } rr += d[0]; cc += d[1]; }
    }
    return false;
  }
  function inCheck(s) { return attacked(kings[s === 1 ? 0 : 1], -s); }

  // move = from | to << 6 | flag << 12 (1 promotion, 2 en passant, 3 castle)
  function gen(caps) {
    var out = [];
    for (var s = 0; s < 64; s++) {
      var p = B[s]; if (!p || (p > 0 ? 1 : -1) !== side) continue;
      var t = p * side, r = s >> 3, c = s & 7, i, to;
      if (t === 1) {
        var dir = side === 1 ? -8 : 8, last = side === 1 ? 0 : 7, home = side === 1 ? 6 : 1, nr = r + (side === 1 ? -1 : 1);
        to = s + dir;
        if (!B[to] && (!caps || nr === last)) {
          out.push(s | to << 6 | (nr === last ? 1 : 0) << 12);
          if (!caps && r === home && !B[to + dir]) out.push(s | (to + dir) << 6);
        }
        for (var dc = -1; dc <= 1; dc += 2) {
          var cc = c + dc; if (cc < 0 || cc > 7) continue;
          to = nr * 8 + cc;
          if (B[to] && (B[to] > 0 ? 1 : -1) === -side) out.push(s | to << 6 | (nr === last ? 1 : 0) << 12);
          else if (to === ep) out.push(s | to << 6 | 2 << 12);
        }
      } else if (t === 2 || t === 6) {
        var tg = t === 2 ? KN[s] : KG[s];
        for (i = 0; i < tg.length; i++) { to = tg[i]; var q = B[to]; if (q ? (q > 0 ? 1 : -1) === -side : !caps) out.push(s | to << 6); }
        if (t === 6 && !caps) {
          var e = side === 1 ? 60 : 4, kb = side === 1 ? 1 : 4, qb = side === 1 ? 2 : 8;
          if (s === e && !attacked(e, -side)) {
            if (castle & kb && !B[e + 1] && !B[e + 2] && B[e + 3] === 4 * side && !attacked(e + 1, -side) && !attacked(e + 2, -side)) out.push(e | (e + 2) << 6 | 3 << 12);
            if (castle & qb && !B[e - 1] && !B[e - 2] && !B[e - 3] && B[e - 4] === 4 * side && !attacked(e - 1, -side) && !attacked(e - 2, -side)) out.push(e | (e - 2) << 6 | 3 << 12);
          }
        }
      } else {
        var dirs = t === 3 ? DIAG : t === 4 ? ORTH : DIAG.concat(ORTH);
        for (i = 0; i < dirs.length; i++) {
          var rr = r + dirs[i][0], c2 = c + dirs[i][1];
          while (rr >= 0 && rr < 8 && c2 >= 0 && c2 < 8) {
            to = rr * 8 + c2; var x = B[to];
            if (x) { if ((x > 0 ? 1 : -1) === -side) out.push(s | to << 6); break; }
            if (!caps) out.push(s | to << 6);
            rr += dirs[i][0]; c2 += dirs[i][1];
          }
        }
      }
    }
    return out;
  }

  var CR = new Int8Array(64).fill(15);
  CR[63] = 15 & ~1; CR[56] = 15 & ~2; CR[60] = 15 & ~3; CR[7] = 15 & ~4; CR[0] = 15 & ~8; CR[4] = 15 & ~12;
  function make(m) {
    var f = m & 63, t = m >> 6 & 63, fl = m >> 12, p = B[f], cap = B[t];
    stack.push([m, cap, castle, ep, kings[0], kings[1], h1, h2]);
    zx(p, f); if (cap) zx(cap, t);
    var np = fl === 1 ? 5 * side : p;
    B[t] = np; B[f] = 0; zx(np, t);
    if (fl === 2) { var es = t + 8 * side; zx(B[es], es); B[es] = 0; stack[stack.length - 1][1] = -side; }
    if (fl === 3) {
      var rf = t > f ? f + 3 : f - 4, rt = t > f ? f + 1 : f - 1;
      zx(B[rf], rf); zx(B[rf], rt); B[rt] = B[rf]; B[rf] = 0;
    }
    if (p === 6) kings[0] = t; else if (p === -6) kings[1] = t;
    h1 ^= ZC[castle]; h2 ^= ZC2[castle];
    castle &= CR[f] & CR[t];
    h1 ^= ZC[castle]; h2 ^= ZC2[castle];
    if (ep >= 0) { h1 ^= ZE[ep]; h2 ^= ZE2[ep]; }
    ep = (p === 1 || p === -1) && Math.abs(t - f) === 16 ? (f + t) >> 1 : -1;
    if (ep >= 0) { h1 ^= ZE[ep]; h2 ^= ZE2[ep]; }
    side = -side; h1 ^= ZS; h2 ^= ZS2;
  }
  function unmake() {
    var u = stack.pop(), m = u[0], f = m & 63, t = m >> 6 & 63, fl = m >> 12;
    side = -side;
    B[f] = fl === 1 ? side : B[t];
    if (fl === 2) { B[t] = 0; B[t + 8 * side] = -side; } else B[t] = u[1];
    if (fl === 3) { if (t > f) { B[f + 3] = B[f + 1]; B[f + 1] = 0; } else { B[f - 4] = B[f - 1]; B[f - 1] = 0; } }
    castle = u[2]; ep = u[3]; kings[0] = u[4]; kings[1] = u[5]; h1 = u[6]; h2 = u[7];
  }

  function evaluate() {
    var s = 0;
    for (var i = 0; i < 64; i++) {
      var p = B[i]; if (!p) continue;
      if (p > 0) s += VAL[p] + PST[p][i]; else s -= VAL[-p] + PST[-p][i ^ 56];
    }
    return s * side;
  }

  function order(ms, hashMove, ply) {
    var n = ms.length, sc = new Int32Array(n), k1 = ply >= 0 ? killers[ply * 2] : 0, k2 = ply >= 0 ? killers[ply * 2 + 1] : 0;
    for (var i = 0; i < n; i++) {
      var m = ms[i], cap = B[m >> 6 & 63], fl = m >> 12;
      sc[i] = m === hashMove ? 1000000 : cap ? 100000 + VAL[cap < 0 ? -cap : cap] * 10 - (VAL[Math.abs(B[m & 63])] >> 4)
        : fl === 2 ? 100000 : fl === 1 ? 90000 : m === k1 ? 80000 : m === k2 ? 79000 : 0;
    }
    for (i = 1; i < n; i++) { var v = sc[i], mv = ms[i], j = i - 1; while (j >= 0 && sc[j] < v) { sc[j + 1] = sc[j]; ms[j + 1] = ms[j]; j--; } sc[j + 1] = v; ms[j + 1] = mv; }
    return ms;
  }

  function quiesce(alpha, beta, qd) {
    nodes++;
    var stand = evaluate();
    if (stand >= beta) return beta;
    if (stand > alpha) alpha = stand;
    if (qd > 6) return alpha;
    var ms = order(gen(true), 0, -1);
    for (var i = 0; i < ms.length; i++) {
      make(ms[i]);
      if (inCheck(-side)) { unmake(); continue; }
      var sc = -quiesce(-beta, -alpha, qd + 1);
      unmake();
      if (sc >= beta) return beta;
      if (sc > alpha) alpha = sc;
    }
    return alpha;
  }

  function search(depth, alpha, beta, ply) {
    if ((++nodes & 1023) === 0 && Date.now() > deadline) stop = true;
    if (stop) return 0;
    var check = inCheck(side);
    if (check) depth++;
    if (depth <= 0) return quiesce(alpha, beta, 0);
    var slot = h1 & TT_MASK, hashMove = 0;
    if (ttKey[slot] === h2) {
      hashMove = ttMove[slot];
      if (ttDepth[slot] >= depth) {
        var ts = ttScore[slot], tf = ttFlag[slot];
        if (tf === 0 || (tf === 1 && ts >= beta) || (tf === 2 && ts <= alpha)) return ts;
      }
    }
    var ms = order(gen(false), hashMove, ply), legal = 0, a0 = alpha, bestM = 0;
    for (var i = 0; i < ms.length; i++) {
      make(ms[i]);
      if (inCheck(-side)) { unmake(); continue; }
      legal++;
      var sc = -search(depth - 1, -beta, -alpha, ply + 1);
      unmake();
      if (stop) return 0;
      if (sc > alpha) { alpha = sc; bestM = ms[i]; }
      if (sc >= beta) {
        if (!B[ms[i] >> 6 & 63] && killers[ply * 2] !== ms[i]) { killers[ply * 2 + 1] = killers[ply * 2]; killers[ply * 2] = ms[i]; }
        store(slot, depth, beta, 1, ms[i]);
        return beta;
      }
    }
    if (!legal) return check ? -MATE + ply : 0;
    store(slot, depth, alpha, alpha > a0 ? 0 : 2, bestM);
    return alpha;
  }
  function store(slot, depth, score, flag, m) {
    if (score > MATE - 1000 || score < -MATE + 1000) return; // mate scores depend on the path; don't cache
    ttKey[slot] = h2; ttDepth[slot] = depth; ttScore[slot] = score; ttFlag[slot] = flag; ttMove[slot] = m;
  }

  // Best move at the current node (used for the reply to each root move).
  function best(depth, ply) {
    var slot = h1 & TT_MASK, hm = ttKey[slot] === h2 ? ttMove[slot] : 0;
    var ms = order(gen(false), hm, ply), bestM = 0, alpha = -INF, legal = 0;
    for (var i = 0; i < ms.length; i++) {
      make(ms[i]);
      if (inCheck(-side)) { unmake(); continue; }
      legal++;
      var sc = -search(depth - 1, -INF, -alpha, ply + 1);
      unmake();
      if (stop) break;
      if (sc > alpha || !bestM) { alpha = sc; bestM = ms[i]; }
    }
    if (!legal) return { move: 0, score: inCheck(side) ? -MATE + ply : 0 };
    if (!stop) store(slot, depth, alpha, 0, bestM);
    return { move: bestM, score: alpha };
  }

  function rootMoves() {
    return gen(false).filter(function (m) { make(m); var ok = !inCheck(-side); unmake(); return ok; });
  }

  // Score every legal move for the side to move (from its own point of view), with the best reply to each.
  function analyse(pos, ms, onDepth, maxDepth) {
    load(pos);
    deadline = Date.now() + ms; stop = false; nodes = 0;
    var root = order(rootMoves(), 0, -1), result = null;
    if (!root.length) return { depth: 0, nodes: 0, moves: [] };
    killers.fill(0);
    for (var d = 1; d <= (maxDepth || 64); d++) {
      var rows = [];
      for (var i = 0; i < root.length; i++) {
        make(root[i]);
        var r = d > 1 ? best(d - 1, 1) : { move: 0, score: -quiesce(-INF, INF, 0) };
        if (d === 1) r.score = -r.score; // quiesce returned the opponent's view negated twice
        unmake();
        if (stop) break;
        rows.push({ from: root[i] & 63, to: root[i] >> 6 & 63, score: -r.score, reply: r.move ? { from: r.move & 63, to: r.move >> 6 & 63 } : null });
      }
      if (stop && result) break;
      if (rows.length === root.length) {
        rows.sort(function (a, b) { return b.score - a.score; });
        result = { depth: d, nodes: nodes, moves: rows };
        if (onDepth) onDepth(result);
        root = rows.map(function (x) { return root.filter(function (m) { return (m & 63) === x.from && (m >> 6 & 63) === x.to; })[0]; });
        if (Math.abs(rows[0].score) > MATE - 100) break;
      }
      if (stop || Date.now() > deadline) break;
    }
    return result || { depth: 0, nodes: nodes, moves: [] };
  }

  var api = { analyse: analyse, MATE: MATE };
  if (typeof WorkerGlobalScope !== 'undefined' && typeof self !== 'undefined' && self instanceof WorkerGlobalScope) {
    self.onmessage = function (e) {
      var q = e.data;
      var res = analyse(q.pos, q.ms, function (r) { self.postMessage({ id: q.id, partial: true, result: r }); }, q.maxDepth);
      self.postMessage({ id: q.id, done: true, result: res });
    };
  }
  return api;
};

// FEN for a position object (no move counters needed by the engines, so they are fixed).
OL.fen = function (pos) {
  var C = OL.Chess, rows = [];
  for (var r = 0; r < 8; r++) {
    var s = '', e = 0;
    for (var c = 0; c < 8; c++) { var p = pos.b[r * 8 + c]; if (p === '.') e++; else { if (e) s += e; e = 0; s += p; } }
    rows.push(s + (e ? e : ''));
  }
  return rows.join('/') + ' ' + pos.turn + ' ' + (pos.castle || '-') + ' ' + (pos.ep >= 0 ? C.name(pos.ep) : '-') + ' 0 1';
};

// Stockfish 19 (GPLv3, github.com/nmrugg/stockfish.js), single-threaded WASM builds, served next to the page.
// The lite build (1.8 MB) starts at once; the full build (99 MB, the full-strength network) downloads in the
// background in five parts, and every engine moves over to it when it is ready.
OL.SF_URL = OL.SF_URL || 'stockfish-19-lite-single.js';
OL.SF_FULL_JS = OL.SF_FULL_JS || 'stockfish-19-single.js';
OL.SF_FULL_PARTS = OL.SF_FULL_PARTS || ['sf19-full-0.bin', 'sf19-full-1.bin', 'sf19-full-2.bin', 'sf19-full-3.bin', 'sf19-full-4.bin'];
OL.SF_FULL_SIZE = 99169054;
OL.sfStatus = '';
OL.loadFullStockfish = function () {
  if (OL._sfFull) return OL._sfFull;
  var conn = typeof navigator !== 'undefined' && navigator.connection;
  if (conn && conn.saveData) { OL.sfStatus = 'Data saver is on, so the lite build is used'; return (OL._sfFull = Promise.resolve(null)); }
  var got = 0;
  OL.sfStatus = 'Downloading full Stockfish: 0%';
  OL._sfFull = Promise.all(OL.SF_FULL_PARTS.map(function (u) {
    return fetch(u).then(function (r) { if (!r.ok) throw new Error(u + ' ' + r.status); return r.arrayBuffer(); }).then(function (b) {
      got += b.byteLength; OL.sfStatus = 'Downloading full Stockfish: ' + Math.round(100 * got / OL.SF_FULL_SIZE) + '%'; return b;
    });
  })).then(function (bufs) {
    var blob = new Blob(bufs, { type: 'application/wasm' });
    if (blob.size !== OL.SF_FULL_SIZE) throw new Error('size');
    OL.sfStatus = '';
    return (OL.sfBlobUrl = URL.createObjectURL(blob));
  }).catch(function () { OL.sfStatus = 'The full build could not load, so the lite build is used'; return null; });
  return OL._sfFull;
};

// An engine instance: analyse(pos, ms, onUpdate(result, done), opts) and cancel().
// It runs Stockfish in a worker when the page can load it, and the small built-in engine otherwise.
// result = { depth, moves: [{ from, to, score, reply: {from, to} | null, pv: ['e2e4', ...] }] }, best move first,
// scores in centipawns for the side to move, mate as +-(100000 - moves to mate).
// opts.multipv: how many moves to score (default: every legal move, which the views need).
// own.light: stay on the 1.8 MB build (the evaluation bar and the coach's quick checks need no more).
OL.makeEngine = function (own) {
  var light = !!(own && own.light);
  var C = OL.Chess, MATE = 100000;
  var sf = null, state = 'new', job = null, cur = null, lines = null, bootTimer = null, tier = 'lite';
  var inner = null, innerCur = null, seq = 0;

  // ---------- built-in engine (backup) ----------
  function innerAnalyse(pos, ms, onUpdate) {
    if (innerCur && inner) { inner.terminate(); inner = null; }
    if (!inner) {
      inner = new Worker(URL.createObjectURL(new Blob(['var window = self; var OL = {};(' + OL.engineMain.toString() + ')();'], { type: 'application/javascript' })));
      inner.onmessage = function (e) {
        var m = e.data, c = innerCur;
        if (!c || m.id !== c.id) return;
        if (m.done) innerCur = null;
        if (c.onUpdate) c.onUpdate(m.result, !!m.done);
      };
    }
    innerCur = { id: ++seq, onUpdate: onUpdate };
    inner.postMessage({ id: innerCur.id, pos: { b: pos.b, turn: pos.turn, castle: pos.castle, ep: pos.ep }, ms: ms });
  }
  function innerCancel() { if (innerCur && inner) { inner.terminate(); inner = null; } innerCur = null; }

  // ---------- Stockfish ----------
  function fail() {
    clearTimeout(bootTimer);
    try { if (sf) sf.terminate(); } catch (e) {}
    sf = null; cur = null;
    if (tier === 'full') { OL.sfFullBroken = true; return boot('lite'); }
    state = 'failed'; OL.engineName = 'built-in';
    var j = job; job = null;
    if (j) innerAnalyse(j.pos, j.ms, j.onUpdate);
  }
  function boot(kind) {
    state = 'loading'; tier = kind || 'lite';
    if (tier === 'lite' && !OL.sfFullBroken && !light) OL.loadFullStockfish();
    try { sf = new Worker(tier === 'full' ? OL.SF_FULL_JS + '#' + encodeURIComponent(OL.sfBlobUrl) : OL.SF_URL); } catch (e) { return fail(); }
    sf.onerror = function () { if (state !== 'ready') fail(); };
    sf.onmessage = function (e) { var t = typeof e.data === 'string' ? e.data : ''; t.split('\n').forEach(function (l) { if (l) line(l.trim()); }); };
    bootTimer = setTimeout(function () { if (state === 'loading') fail(); }, tier === 'full' ? 45000 : 15000);
    sf.postMessage('uci');
  }
  // between searches, move to the full build once it has downloaded
  function upgrade() {
    if (light || tier !== 'lite' || !OL.sfBlobUrl || OL.sfFullBroken) return false;
    try { sf.terminate(); } catch (e) {}
    sf = null; boot('full');
    return true;
  }
  function toRow(pos, legal, L) {
    var mv = L.pv[0], from = C.sq(mv.slice(0, 2)), to = C.sq(mv.slice(2, 4));
    if (!legal.some(function (m) { return m.from === from && m.to === to; })) return null;
    var r2 = L.pv[1];
    return { from: from, to: to, score: L.score, reply: r2 ? { from: C.sq(r2.slice(0, 2)), to: C.sq(r2.slice(2, 4)) } : null, pv: L.pv.slice() };
  }
  function result(depth, c) {
    c = c || cur;
    var seen = {}, rows = [];
    Object.keys(lines).map(Number).sort(function (a, b) { return a - b; }).forEach(function (k) {
      var r = toRow(c.pos, c.legal, lines[k]);
      if (r && !seen[r.from + '-' + r.to]) { seen[r.from + '-' + r.to] = 1; rows.push(r); }
    });
    rows.sort(function (a, b) { return b.score - a.score; });
    return { depth: depth, engine: tier === 'full' ? 'Stockfish 19' : 'Stockfish 19 lite', moves: rows };
  }
  function line(l) {
    if (state === 'loading') {
      if (l === 'uciok') { sf.postMessage('setoption name Hash value ' + (tier === 'full' ? 32 : 16)); sf.postMessage('isready'); }
      else if (l === 'readyok') { clearTimeout(bootTimer); state = 'ready'; if (!(light && OL.engineName === 'Stockfish 19')) OL.engineName = tier === 'full' ? 'Stockfish 19' : 'Stockfish 19 lite'; next(); }
      return;
    }
    if (!cur) return;
    if (l.indexOf('info ') === 0 && l.indexOf(' pv ') > 0 && !cur.stale) {
      var t = l.split(' '), d = +t[t.indexOf('depth') + 1], k = t.indexOf('multipv') > 0 ? +t[t.indexOf('multipv') + 1] : 1;
      var si = t.indexOf('score'), kind = t[si + 1], v = +t[si + 2];
      if (t.indexOf('lowerbound') > 0 || t.indexOf('upperbound') > 0) return;
      var score = kind === 'mate' ? (v > 0 ? MATE - v : -MATE - v) : v;
      lines[k] = { depth: d, score: score, pv: t.slice(t.indexOf('pv') + 1) };
      // a depth is complete when its last line arrives: report it
      if (k === cur.n && d > cur.depth) { cur.depth = d; cur.onUpdate(result(d), false); }
      return;
    }
    if (l.indexOf('bestmove') === 0) {
      var c = cur; cur = null;
      if (!c.stale && Object.keys(lines).length) c.onUpdate(result(c.depth, c), true);
      else if (!c.stale) c.onUpdate({ depth: 0, moves: [] }, true);
      next();
    }
  }
  function next() {
    if (state !== 'ready' || cur || !job) return;
    if (upgrade()) return;
    var j = job; job = null;
    var legal = C.legal(j.pos);
    if (!legal.length) { j.onUpdate({ depth: 0, moves: [] }, true); return next(); }
    var n = Math.min(legal.length, (j.opts && j.opts.multipv) || legal.length);
    cur = { pos: j.pos, legal: legal, n: n, depth: 0, onUpdate: j.onUpdate, stale: false };
    lines = {};
    sf.postMessage('setoption name MultiPV value ' + n);
    sf.postMessage('position fen ' + OL.fen(j.pos));
    sf.postMessage('go movetime ' + Math.max(100, j.ms | 0));
  }

  return {
    // A new request replaces the one before it, as with the old engine.
    analyse: function (pos, ms, onUpdate, opts) {
      if (state === 'failed' || typeof Worker === 'undefined') return innerAnalyse(pos, ms, onUpdate);
      job = { pos: pos, ms: ms, onUpdate: onUpdate, opts: opts };
      if (state === 'new') return boot(OL.sfBlobUrl && !OL.sfFullBroken && !light ? 'full' : 'lite');
      if (cur && !cur.stale) { cur.stale = true; sf.postMessage('stop'); }
      next();
    },
    cancel: function () {
      job = null;
      if (cur && !cur.stale) { cur.stale = true; sf.postMessage('stop'); }
      innerCancel();
    },
    // Shut the engine down for good (frees its memory).
    terminate: function () {
      job = null; cur = null; state = 'failed';
      try { if (sf) sf.terminate(); } catch (e) {}
      sf = null; innerCancel();
    },
    // Promise form: resolves with the final result. Calls are queued, never dropped.
    run: (function () {
      var chain = Promise.resolve();
      return function (pos, ms, opts) {
        var self = this;
        var p = chain.then(function () { return new Promise(function (res) { self.analyse(pos, ms, function (r, done) { if (done) res(r); }, opts); }); });
        chain = p.catch(function () {});
        return p;
      };
    })()
  };
};
OL.Engine = OL.makeEngine();
