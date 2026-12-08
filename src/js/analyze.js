/* Opening Lab: find the mistakes a player keeps making.
   Downloads games (Lichess, Chess.com) or reads a PGN file, checks every move with the built-in engine
   in a pool of Web Workers, sorts the big mistakes into habits and keeps the report in this browser.
   Nothing leaves the device except the requests to Lichess and Chess.com for the games themselves. */
window.OL = window.OL || {};
OL.Analyze = (function () {
  var C = OL.Chess;
  var strip = function (s) { return String(s).replace(/[+#?!]/g, ''); };
  var same = function (a, b) { return String(a || '').toLowerCase() === String(b || '').toLowerCase(); };
  var DAY = 864e5;

  // ---------- Reading games ----------
  function replay(sans) {
    var pos = C.start(), out = [];
    for (var i = 0; i < sans.length; i++) {
      var want = strip(sans[i]), legal = C.legal(pos), mv = null;
      for (var j = 0; j < legal.length; j++) if (strip(C.san(pos, legal[j])) === want) { mv = legal[j]; break; }
      if (!mv) break; // an under-promotion or a broken score: stop here, the rest is not checked
      out.push({ pos: pos, mv: mv, san: C.san(pos, mv) });
      pos = C.apply(pos, mv);
    }
    return { plies: out, end: pos };
  }

  function speedOf(initial, inc) {
    if (initial == null) return 'unknown';
    var t = initial + 40 * (inc || 0);
    return t < 180 ? 'bullet' : t < 480 ? 'blitz' : t < 1500 ? 'rapid' : 'classical';
  }

  // PGN text with one or many games. Keeps clock comments ([%clk h:mm:ss]) and skips variations.
  function parsePgn(text) {
    var src = String(text || '').replace(/\r/g, '').replace(/^﻿/, '');
    var chunks = src.split(/\n(?=\s*\[Event\s)/);
    var out = [];
    chunks.forEach(function (ch) {
      var headers = {};
      ch.replace(/^\s*\[(\w+)\s+"((?:[^"\\]|\\.)*)"\]\s*$/gm, function (_, k, v) { headers[k] = v.replace(/\\"/g, '"'); return ''; });
      var body = ch.replace(/^\s*\[.*\]\s*$/gm, ' ');
      var sans = [], clocks = [], depth = 0, m, re = /\{[^}]*\}|;[^\n]*|\(|\)|[^\s{}();]+/g;
      while ((m = re.exec(body))) {
        var t = m[0];
        if (t === '(') { depth++; continue; }
        if (t === ')') { depth = Math.max(0, depth - 1); continue; }
        if (depth) continue;
        if (t[0] === '{') {
          var k = /\[%clk\s+(\d+):(\d+):(\d+(?:\.\d+)?)\]/.exec(t);
          if (k && sans.length) clocks[sans.length - 1] = +k[1] * 3600 + +k[2] * 60 + +k[3];
          continue;
        }
        if (t[0] === ';' || t[0] === '$') continue;
        if (/^(1-0|0-1|1\/2-1\/2|\*)$/.test(t)) continue;
        t = t.replace(/^\d+\.+/, '');
        if (!t || /^\d+$/.test(t) || /^\.+$/.test(t)) continue;
        sans.push(t.replace(/^0-0-0/, 'O-O-O').replace(/^0-0/, 'O-O'));
      }
      if (sans.length) out.push({ headers: headers, sans: sans, clocks: clocks.length ? clocks : null });
    });
    return out;
  }

  // The name that appears in the most games of a file: almost always the file's owner.
  function namesInPgn(parsed) {
    var n = {};
    parsed.forEach(function (p) { [p.headers.White, p.headers.Black].forEach(function (x) { if (x && x !== '?') n[x] = (n[x] || 0) + 1; }); });
    return Object.keys(n).sort(function (a, b) { return n[b] - n[a]; }).map(function (k) { return { name: k, games: n[k] }; });
  }

  function dateOf(h) {
    var d = /(\d{4})\.(\d{2})\.(\d{2})/.exec(h.UTCDate || h.Date || h.EndDate || '');
    if (!d) return null;
    var t = /(\d{2}):(\d{2}):(\d{2})/.exec(h.UTCTime || h.EndTime || '') || [0, 12, 0, 0];
    return Date.UTC(+d[1], +d[2] - 1, +d[3], +t[1], +t[2], +t[3]);
  }

  function fromPgn(p, user, site) {
    var h = p.headers, color = same(h.White, user) ? 'white' : same(h.Black, user) ? 'black' : null;
    if (!color || (h.SetUp === '1' && h.FEN) || (h.Variant && !/standard/i.test(h.Variant))) return null;
    var r = h.Result, result = r === '1/2-1/2' ? 'draw' : r === '1-0' ? (color === 'white' ? 'win' : 'loss') : r === '0-1' ? (color === 'black' ? 'win' : 'loss') : null;
    if (!result) return null;
    var tc = /^(\d+)(?:\+(\d+))?$/.exec(h.TimeControl || ''), initial = tc ? +tc[1] : null, inc = tc && tc[2] ? +tc[2] : 0;
    var opening = h.Opening || '';
    if (!opening && h.ECOUrl) opening = decodeURIComponent(h.ECOUrl.split('/').pop()).split('...')[0].replace(/-/g, ' ').replace(/\s\d.*$/, '').trim();
    var me = color === 'white' ? 'White' : 'Black', them = color === 'white' ? 'Black' : 'White';
    var link = h.Link || (/^https?:/.test(h.Site || '') ? h.Site : '');
    return {
      site: site || 'file', url: link, date: dateOf(h), speed: /\//.test(h.TimeControl || '') ? 'classical' : speedOf(initial, inc),
      color: color, result: result, opp: h[them] || '?', oppR: +h[them + 'Elo'] || null, myR: +h[me + 'Elo'] || null,
      sans: p.sans, clocks: p.clocks, initial: initial, inc: inc, evals: null, opening: opening,
      termination: /time/i.test(h.Termination || '') ? 'time' : ''
    };
  }

  function mateCp(m, ply) {
    if (m === 0) return ply % 2 === 0 ? 3000 : -3000; // the side that just moved gave mate
    return m > 0 ? 3000 : -3000;
  }
  function fromLichess(g, user) {
    if (!g || g.variant !== 'standard' || !g.moves || g.status === 'aborted' || g.status === 'noStart' || g.initialFen) return null;
    var w = g.players.white, b = g.players.black, wn = w.user ? w.user.name : '';
    var color = same(wn, user) ? 'white' : 'black', me = color === 'white' ? w : b, op = color === 'white' ? b : w;
    var evals = null;
    if (g.analysis && g.analysis.length) evals = g.analysis.map(function (a, i) { return a.mate !== undefined ? mateCp(a.mate, i) : a.eval; });
    var best = g.analysis ? g.analysis.map(function (a) { return a.best || null; }) : null;
    return {
      site: 'lichess', url: 'https://lichess.org/' + g.id + (color === 'black' ? '/black' : ''), date: g.lastMoveAt || g.createdAt,
      speed: g.speed === 'ultraBullet' ? 'bullet' : g.speed === 'correspondence' ? 'classical' : g.speed,
      color: color, result: g.winner ? (g.winner === color ? 'win' : 'loss') : 'draw',
      opp: op.user ? op.user.name : (op.aiLevel ? 'Computer level ' + op.aiLevel : 'Anonymous'), oppR: op.rating || null, myR: me.rating || null,
      sans: g.moves.split(' ').filter(Boolean), clocks: g.clocks ? g.clocks.map(function (c) { return c / 100; }) : null,
      initial: g.clock ? g.clock.initial : null, inc: g.clock ? g.clock.increment : 0, evals: evals, lichessBest: best,
      opening: g.opening ? g.opening.name : '', termination: g.status === 'outoftime' ? 'time' : g.status
    };
  }

  var DRAWN = /^(agreed|repetition|stalemate|insufficient|50move|timevsinsufficient)$/;
  function fromChessCom(g, user) {
    if (!g || g.rules !== 'chess' || !g.pgn) return null;
    var p = parsePgn(g.pgn)[0];
    if (!p) return null;
    var x = fromPgn(p, user, 'chesscom');
    if (!x) return null;
    var mine = x.color === 'white' ? g.white : g.black, other = x.color === 'white' ? g.black : g.white;
    x.url = g.url || x.url; x.date = g.end_time ? g.end_time * 1000 : x.date;
    x.speed = g.time_class === 'daily' ? 'classical' : g.time_class || x.speed;
    x.result = mine.result === 'win' ? 'win' : DRAWN.test(mine.result) ? 'draw' : 'loss';
    x.termination = mine.result === 'timeout' ? 'time' : x.termination;
    x.opp = other.username; x.oppR = other.rating; x.myR = mine.rating;
    return x;
  }

  // ---------- Downloading ----------
  function getJson(url, notFound) {
    return fetch(url).then(function (r) {
      if (r.status === 404) throw new Error(notFound);
      if (r.status === 429) throw new Error('The site asked us to slow down. Wait a minute and try again.');
      if (!r.ok) throw new Error('The site answered with error ' + r.status + '.');
      return r.json();
    });
  }
  function checkUser(site, user) {
    var u = encodeURIComponent(String(user).trim());
    if (site === 'lichess') {
      return getJson('https://lichess.org/api/user/' + u, 'There is no Lichess player called “' + user + '”.').then(function (j) {
        if (j.disabled || j.closed) throw new Error('That Lichess account is closed.');
        var p = j.perfs || {}, best = ['blitz', 'rapid', 'bullet', 'classical'].filter(function (k) { return p[k] && p[k].games; })[0];
        return { name: j.username, rating: best ? p[best].rating : null, speed: best || null };
      });
    }
    return getJson('https://api.chess.com/pub/player/' + u.toLowerCase(), 'There is no Chess.com player called “' + user + '”.').then(function (j) {
      return getJson('https://api.chess.com/pub/player/' + u.toLowerCase() + '/stats', '').catch(function () { return {}; }).then(function (s) {
        var best = ['blitz', 'rapid', 'bullet', 'daily'].filter(function (k) { return s['chess_' + k] && s['chess_' + k].last; })[0];
        return { name: j.username || user, rating: best ? s['chess_' + best].last.rating : null, speed: best || null };
      });
    });
  }

  var MAX_GAMES = 300;
  function fetchLichess(user, o, onCount) {
    var url = 'https://lichess.org/api/games/user/' + encodeURIComponent(user) + '?max=' + MAX_GAMES + '&since=' + o.since + (o.until ? '&until=' + o.until : '') +
      '&perfType=ultraBullet,bullet,blitz,rapid,classical,correspondence&clocks=true&evals=true&opening=true&moves=true';
    return fetch(url, { headers: { Accept: 'application/x-ndjson' } }).then(function (r) {
      if (r.status === 404) throw new Error('There is no Lichess player called “' + user + '”.');
      if (r.status === 429) throw new Error('Lichess asked us to slow down. Wait a minute and try again.');
      if (!r.ok) throw new Error('Lichess answered with error ' + r.status + '.');
      var out = [], add = function (line) {
        if (!line.trim()) return;
        try { var g = fromLichess(JSON.parse(line), user); if (g) out.push(g); } catch (e) {}
      };
      if (!r.body || !r.body.getReader || typeof TextDecoder === 'undefined') return r.text().then(function (t) { t.split('\n').forEach(add); return out; });
      var reader = r.body.getReader(), dec = new TextDecoder(), buf = '';
      function pump() {
        return reader.read().then(function (x) {
          if (x.done) { add(buf); return out; }
          buf += dec.decode(x.value, { stream: true });
          var lines = buf.split('\n'); buf = lines.pop(); lines.forEach(add);
          if (onCount) onCount(out.length);
          return pump();
        });
      }
      return pump();
    });
  }
  function fetchChessCom(user, o, onCount) {
    var base = 'https://api.chess.com/pub/player/' + encodeURIComponent(String(user).toLowerCase());
    return getJson(base + '/games/archives', 'There is no Chess.com player called “' + user + '”.').then(function (a) {
      var until = o.until || Date.now() + DAY;
      var urls = (a.archives || []).filter(function (u) {
        var m = /(\d{4})\/(\d{2})$/.exec(u); if (!m) return false;
        return Date.UTC(+m[1], +m[2], 1) > o.since && Date.UTC(+m[1], +m[2] - 1, 1) < until;
      }).reverse();
      var out = [];
      function next(i) {
        if (i >= urls.length || out.length >= MAX_GAMES) return Promise.resolve(out);
        return getJson(urls[i], 'A month of games is missing.').then(function (m) {
          (m.games || []).slice().sort(function (x, y) { return y.end_time - x.end_time; }).forEach(function (g) {
            var t = g.end_time * 1000;
            if (t < o.since || t > until || out.length >= MAX_GAMES) return;
            var x = fromChessCom(g, user); if (x) out.push(x);
          });
          if (onCount) onCount(out.length);
          return next(i + 1);
        });
      }
      return next(0);
    });
  }
  function fromFile(text, user, o) {
    var games = parsePgn(text).map(function (p) { return fromPgn(p, user, 'file'); }).filter(Boolean);
    if (o && o.since) games = games.filter(function (g) { return !g.date || (g.date >= o.since && (!o.until || g.date <= o.until)); });
    return games.sort(function (a, b) { return (b.date || 0) - (a.date || 0); }).slice(0, MAX_GAMES * 2);
  }

  // ---------- Your lessons ----------
  function bookMatch(color, sans) {
    var best = null, U = OL.User;
    OL.OPENINGS.filter(function (o) { return o.userSide === color; }).forEach(function (o) {
      var kids = o.tree, d = 0;
      while (d < sans.length && kids) {
        var n = kids.filter(function (x) { return strip(x.san) === strip(sans[d]); })[0];
        if (!n) break;
        kids = n.replies; d++;
      }
      var score = d + (U && U.isFav(o.id) ? 0.5 : 0);
      if (d >= 2 && (!best || score > best.score)) best = { op: o.id, d: d, kids: kids, score: score };
    });
    if (!best) return { op: null, depth: 0 };
    var res = { op: best.op, depth: best.d }, userIdx = color === 'white' ? 0 : 1;
    if (best.d < sans.length && best.kids && best.kids.length) {
      if (best.d % 2 === userIdx) { res.left = true; res.right = best.kids[0].san; res.why = best.kids[0].why || ''; res.played = sans[best.d]; }
      else { res.oppLeft = true; res.oppMove = sans[best.d]; }
    }
    return res;
  }

  // ---------- Engine pool ----------
  function workerMain(E) {
    self.onmessage = function (e) {
      var q = e.data, out = [];
      for (var i = 0; i < q.list.length; i++) {
        var it = q.list[i], r = E.analyse(it.pos, q.ms), rows = r.moves || [], best = rows[0] || null, pl = null;
        for (var j = 0; j < rows.length; j++) if (rows[j].from === it.from && rows[j].to === it.to) { pl = rows[j]; break; }
        out.push({
          ply: it.ply, depth: r.depth,
          best: best ? { from: best.from, to: best.to, score: best.score, reply: best.reply } : null,
          played: pl ? { score: pl.score, reply: pl.reply } : null,
          goods: rows.filter(function (x) { return best && x.score >= best.score - 50; }).slice(0, 4).map(function (x) { return { from: x.from, to: x.to }; })
        });
      }
      self.postMessage({ id: q.id, out: out });
    };
  }
  // Stockfish pool: each engine takes the next position from the list. Same results as the old worker pool.
  function sfPool(n) {
    var es = [], dead = false;
    for (var i = 0; i < n; i++) es.push(OL.makeEngine());
    return {
      size: n,
      run: function (list, ms) {
        if (!list.length) return Promise.resolve([]);
        var out = new Array(list.length), k = 0;
        function lane(e) {
          if (dead || k >= list.length) return Promise.resolve();
          var idx = k++, it = list[idx];
          return e.run(it.pos, ms).then(function (r) {
            var rows = r.moves || [], best = rows[0] || null;
            var pl = rows.filter(function (x) { return x.from === it.from && x.to === it.to; })[0] || null;
            out[idx] = { ply: it.ply, depth: r.depth, best: best && { from: best.from, to: best.to, score: best.score, reply: best.reply }, played: pl && { score: pl.score, reply: pl.reply },
              goods: rows.filter(function (x) { return best && x.score >= best.score - 50; }).slice(0, 4).map(function (x) { return { from: x.from, to: x.to }; }) };
            return lane(e);
          });
        }
        return Promise.all(es.map(lane)).then(function () { return out.filter(Boolean); });
      },
      stop: function () { dead = true; es.forEach(function (e) { e.terminate(); }); }
    };
  }
  var blobUrl = null;
  function pool(n) {
    if (OL.makeEngine && typeof Worker !== 'undefined') return sfPool(Math.min(2, n));
    if (!blobUrl) blobUrl = URL.createObjectURL(new Blob(['var window = self; var OL = {}; var E = (' + OL.engineMain.toString() + ')();\n(' + workerMain.toString() + ')(E);'], { type: 'application/javascript' }));
    var ws = [], idle = [], queue = [], seq = 0, cbs = {};
    for (var i = 0; i < n; i++) {
      (function (w) {
        w.onmessage = function (e) { var cb = cbs[e.data.id]; delete cbs[e.data.id]; idle.push(w); next(); if (cb) cb(e.data.out); };
        ws.push(w); idle.push(w);
      })(new Worker(blobUrl));
    }
    function next() {
      while (idle.length && queue.length) { var job = queue.shift(), w = idle.pop(); cbs[job.id] = job.cb; w.postMessage({ id: job.id, list: job.list, ms: job.ms }); }
    }
    return {
      size: n,
      run: function (list, ms) { return new Promise(function (res) { if (!list.length) return res([]); queue.push({ id: ++seq, list: list, ms: ms, cb: res }); next(); }); },
      stop: function () { ws.forEach(function (w) { w.terminate(); }); queue = []; }
    };
  }
  // For tests in Node: the same interface around a synchronous engine.
  function syncEngine(E) {
    return { size: 1, run: function (list, ms) { return Promise.resolve(list.map(function (it) {
      var r = E.analyse(it.pos, ms), rows = r.moves || [], best = rows[0] || null;
      var pl = rows.filter(function (x) { return x.from === it.from && x.to === it.to; })[0] || null;
      return { ply: it.ply, depth: r.depth, best: best && { from: best.from, to: best.to, score: best.score, reply: best.reply }, played: pl && { score: pl.score, reply: pl.reply },
        goods: rows.filter(function (x) { return best && x.score >= best.score - 50; }).slice(0, 4).map(function (x) { return { from: x.from, to: x.to }; }) };
    })); }, stop: function () {} };
  }

  // ---------- Checking one game ----------
  var cp = function (s) { return Math.abs(s) > 99000 ? (s > 0 ? 3000 : -3000) : s; };
  var wc = function (v) { v = Math.max(-1500, Math.min(1500, v)); return 2 / (1 + Math.exp(-0.00368208 * v)) - 1; };
  var VALUE = { n: 3, b: 3, r: 5, q: 9 };
  function phaseOf(pos, ply) {
    if (ply < 24) return 'opening';
    var m = 0; pos.b.forEach(function (c) { var v = VALUE[c.toLowerCase()]; if (v) m += v; });
    return m <= 26 ? 'endgame' : 'middlegame';
  }
  var plain = function (p) { return { b: p.b, turn: p.turn, castle: p.castle, ep: p.ep }; };
  var uci = function (u) { return u && u.length >= 4 ? { from: C.sq(u.slice(0, 2)), to: C.sq(u.slice(2, 4)) } : null; };

  function checkGame(game, eng, deep) {
    var rp = replay(game.sans), user = game.color === 'white' ? 0 : 1, sign = user === 0 ? 1 : -1;
    var book = bookMatch(game.color, rp.plies.map(function (p) { return p.san; }));
    var ev = game.evals && game.evals.length >= rp.plies.length - 1 ? game.evals : null;
    var userEval = function (i) { return i < 0 ? 20 : (ev[i] == null ? null : ev[i] * sign); };
    var list = [];
    rp.plies.forEach(function (p, i) {
      if (i % 2 !== user || i < book.depth || i >= 150) return;
      if (C.legal(p.pos).length < 2) return;
      if (ev) {
        var b = userEval(i - 1), a = userEval(i);
        if (b == null || a == null || wc(b) - wc(a) < (deep ? 0.12 : 0.2)) return;
      }
      list.push({ ply: i, pos: plain(p.pos), from: p.mv.from, to: p.mv.to });
    });
    var ms = ev ? (deep ? 900 : 500) : (deep ? 600 : 250);
    return eng.run(list, ms).then(function (res) {
      var mistakes = [], series = [];
      if (ev) ev.forEach(function (v, i) { if (i % 2 === user) series.push({ ply: i, v: v * sign }); });
      res.forEach(function (r) {
        if (!r.best || !r.played) return;
        var p = rp.plies[r.ply];
        var before = ev ? userEval(r.ply - 1) : cp(r.best.score), after = ev ? userEval(r.ply) : cp(r.played.score);
        if (!ev) series.push({ ply: r.ply, v: before });
        var drop = wc(before) - wc(after);
        if (drop < (deep ? 0.18 : 0.3)) return;
        var afterPos = C.apply(p.pos, p.mv), cat = 'other', lost = null, by = null;
        if (after <= -2500 && before > -2500) cat = 'mate';
        else if (before >= 2500 && after < 2500) cat = 'missedmate';
        else {
          var rep = r.played.reply;
          if (rep) {
            var tgt = afterPos.b[rep.to];
            if (tgt !== '.' && VALUE[tgt.toLowerCase()]) { cat = 'hang'; lost = tgt.toLowerCase(); by = afterPos.b[rep.from].toLowerCase(); }
          }
          if (cat === 'other') {
            var bt = p.pos.b[r.best.to];
            if (bt !== '.' && VALUE[bt.toLowerCase()] && p.mv.to !== r.best.to) cat = 'free';
          }
        }
        var goods = r.goods.slice();
        var lb = game.lichessBest && uci(game.lichessBest[r.ply]);
        if (lb && !goods.some(function (g) { return g.from === lb.from && g.to === lb.to; })) goods.unshift(lb);
        var legal = C.legal(p.pos), toSan = function (m) { var x = legal.filter(function (l) { return l.from === m.from && l.to === m.to; })[0]; return x ? C.san(p.pos, x) : null; };
        var spent = null, left = null;
        if (game.clocks && game.clocks[r.ply] != null) {
          left = game.clocks[r.ply];
          var prev = r.ply >= 2 ? game.clocks[r.ply - 2] : game.initial;
          if (prev != null) spent = Math.max(0, prev + (r.ply >= 2 ? game.inc || 0 : 0) - left);
        }
        var reply = r.played.reply, replySan = null;
        if (reply) { var rl = C.legal(afterPos).filter(function (l) { return l.from === reply.from && l.to === reply.to; })[0]; if (rl) replySan = C.san(afterPos, rl); }
        mistakes.push({
          ply: r.ply, sans: rp.plies.slice(0, r.ply).map(function (x) { return x.san; }).join(' '), played: p.san,
          best: lb ? toSan(lb) : toSan(r.best), goods: goods.map(toSan).filter(Boolean), reply: replySan,
          cat: cat, lost: lost, by: by, before: Math.round(before), after: Math.round(after), drop: Math.round(drop * 100) / 100,
          spent: spent == null ? null : Math.round(spent * 10) / 10, left: left == null ? null : Math.round(left),
          fast: spent != null && spent < 5 && left >= 30 && game.speed !== 'bullet', tt: left != null && left < 20,
          phase: phaseOf(p.pos, r.ply), move: Math.floor(r.ply / 2) + 1
        });
      });
      series.sort(function (a, b) { return a.ply - b.ply; });
      var peak = series.reduce(function (m, s) { return s.v > m.v ? s : m; }, { v: -Infinity, ply: -1 });
      var slipped = peak.v >= 300 && game.result !== 'win';
      if (slipped) {
        var after = mistakes.filter(function (m) { return m.ply >= peak.ply; }).sort(function (a, b) { return b.drop - a.drop; })[0];
        if (after) after.slip = true;
      }
      var decided = -1;
      if (game.result === 'loss') mistakes.some(function (m, k) { if (m.before >= -150 && m.after <= -250) { decided = k; return true; } return false; });
      var castled = rp.plies.some(function (p, i) { return i % 2 === user && i < 24 && /^O-O/.test(p.san); });
      var k24 = rp.plies[23] ? C.apply(rp.plies[23].pos, rp.plies[23].mv) : null;
      var kingHome = k24 && k24.b[user === 0 ? 60 : 4] === (user === 0 ? 'K' : 'k') && k24.b.some(function (c) { return c === 'Q'; }) && k24.b.some(function (c) { return c === 'q'; });
      var c20 = game.clocks && game.initial && game.clocks[38 + user] != null ? Math.round(game.clocks[38 + user] / game.initial * 100) : null;
      return {
        url: game.url, date: game.date, speed: game.speed, color: game.color, result: game.result, opp: game.opp, oppR: game.oppR, myR: game.myR,
        opening: game.opening, plies: rp.plies.length, hasClock: !!game.clocks, lostOnTime: game.result === 'loss' && game.termination === 'time',
        clock20: c20, peak: peak.v === -Infinity ? null : Math.round(peak.v), slipped: slipped, kingCentre: !castled && !!kingHome,
        book: book.op ? { op: book.op, depth: book.depth, left: !!book.left, right: book.right, why: book.why, played: book.played, oppLeft: !!book.oppLeft, oppMove: book.oppMove,
          sans: rp.plies.slice(0, book.depth).map(function (x) { return x.san; }).join(' ') } : null,
        decided: decided, mistakes: mistakes, checked: list.length
      };
    });
  }

  // ---------- A whole check ----------
  var job = null;
  function estimate(games, deep) {
    var n = Math.max(1, Math.min(2, (typeof navigator !== 'undefined' && navigator.hardwareConcurrency || 4) - 1));
    var secs = games.reduce(function (s, g) { var user = g.sans.length / 2; return s + (g.evals ? 3 * (deep ? 0.9 : 0.5) : Math.min(70, user) * 0.75 * (deep ? 0.6 : 0.25)); }, 0) / n;
    return Math.max(1, Math.round(secs / 60));
  }
  function start(meta, games, deep, engineOverride) {
    if (job && job.state === 'running') job.cancel();
    var listeners = [], eng = engineOverride || pool(Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 1)));
    var J = {
      state: 'running', meta: meta, total: games.length, done: 0, results: new Array(games.length), feed: [], started: Date.now(), deep: !!deep,
      on: function (fn) { listeners.push(fn); return function () { listeners = listeners.filter(function (f) { return f !== fn; }); }; },
      cancel: function () { if (J.state === 'running') { J.state = 'cancelled'; eng.stop(); emit(); } },
      report: function () { return build(J); }
    };
    function emit() { listeners.slice().forEach(function (f) { try { f(J); } catch (e) { if (window.console) console.error(e); } }); }
    job = J;
    var i = 0, active = 0, width = eng.size + 1;
    function pump() {
      while (J.state === 'running' && active < width && i < games.length) {
        (function (k) {
          active++;
          checkGame(games[k], eng, deep).then(function (r) {
            if (J.state !== 'running') return;
            J.results[k] = r; J.done++;
            r.mistakes.slice(-2).forEach(function (m) { J.feed.unshift({ g: r, m: m }); });
            J.feed = J.feed.slice(0, 8);
            if (J.done % 10 === 0) save(build(J));
            active--; emit();
            if (J.done === games.length) { J.state = 'done'; eng.stop(); var rep = build(J); save(rep); J.saved = rep; emit(); }
            else pump();
          }).catch(function (e) { active--; J.done++; if (window.console) console.error(e); if (J.done === games.length) { J.state = 'done'; eng.stop(); var rep = build(J); save(rep); J.saved = rep; emit(); } else pump(); });
        })(i++);
      }
    }
    pump();
    return J;
  }
  function build(J) {
    var gs = [], ms = [];
    J.results.forEach(function (r) {
      if (!r) return;
      var gi = gs.length, first = ms.length;
      r.mistakes.forEach(function (m) { m.g = gi; ms.push(m); });
      var g = Object.assign({}, r); delete g.mistakes;
      g.decided = r.decided >= 0 ? first + r.decided : -1;
      gs.push(g);
    });
    return { id: J.meta.id, v: 1, at: J.started, site: J.meta.site, user: J.meta.user, since: J.meta.since, until: J.meta.until || J.started, speeds: J.meta.speeds, color: J.meta.color, deep: J.deep, partial: J.state !== 'done', games: gs, mistakes: ms };
  }

  // ---------- Saved reports ----------
  var KEY = 'openingLab.reports.v1';
  function saved() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function save(rep) {
    var all = saved().filter(function (r) { return r.id !== rep.id; }); all.unshift(rep); all = all.slice(0, 3);
    for (var n = all.length; n > 0; n--) { try { localStorage.setItem(KEY, JSON.stringify(all.slice(0, n))); return; } catch (e) {} }
  }
  function latest() { return saved()[0] || null; }
  function previous(rep) {
    return saved().filter(function (r) { return r.id !== rep.id && !r.partial && same(r.user, rep.user) && r.site === rep.site && r.at < rep.at; })[0] || null;
  }

  // ---------- Turning a report into habits ----------
  var HABITS = {
    hang: { title: 'You leave pieces where they can be taken for free', short: 'Pieces left to be taken', drill: true, tone: 'red',
      fix: ['Can a pawn or a smaller piece take it on its new square?', 'Is it protected there? Count attackers and defenders.', "What did my opponent's last move start attacking?"], prompt: 'Find a move that keeps all your pieces safe.' },
    fast: { title: 'You move fast when the position gets sharp', short: 'Big mistakes made in under 5 seconds', drill: true, tone: 'violet', slow: true,
      fix: ['When a capture or a check is possible, stop.', 'Count to ten and look at every capture and check for both sides.', 'Only then move. You have the time.'], prompt: 'Take your time. Find the best move.' },
    slip: { title: 'You let winning positions slip', short: 'Winning games that slipped away', drill: true, tone: 'ochre',
      fix: ['When you are a piece up, trade pieces, not pawns.', 'Keep your king safe before you attack.', 'Ask what your opponent wants, and stop it first.'], prompt: 'You are winning here. Find the move that keeps the win.' },
    free: { title: 'You miss free pieces', short: 'Free pieces you did not take', drill: true, tone: 'ochre',
      fix: ['After every move your opponent makes, ask: what did they leave unprotected?', 'Look at every capture you have before anything else.', 'Check that the piece is really free: count the defenders.'], prompt: 'Your opponent left something unprotected. Find it.' },
    mate: { title: 'You allow checkmate', short: 'Mates you allowed', drill: true, tone: 'red',
      fix: ['Look at every check your opponent can give after your move.', 'Watch the back rank: give your king an escape square.', 'When pieces gather near your king, defend first.'], prompt: 'There is a mating threat against you. Stop it.' },
    missedmate: { title: 'You miss checkmates', short: 'Mates you missed', drill: true, tone: 'teal',
      fix: ['When their king has few squares, look at every check first.', 'Checks, captures, threats: in that order.', 'Picture the king boxed in: which piece gives the last check?'], prompt: 'You have a checkmate. Find it.' },
    book: { title: 'You leave your lessons early', short: 'Left your lesson early', drill: true, tone: 'blue',
      fix: ['Replay the line in the lesson until move 12.', 'Learn why the lesson move is played, not just the move.', 'Take the quiz again for these lines.'], prompt: 'Play the move from your lesson.' },
    kingCentre: { title: 'You leave your king in the centre', short: 'King left in the centre', drill: false, tone: 'red',
      fix: ['Castle by move 10 unless there is a clear reason not to.', 'Do not open the centre while your king is still there.', 'Develop the kingside pieces first, so you can castle.'] },
    time: { title: 'You run out of time', short: 'Games lost on time', drill: false, tone: 'violet',
      fix: ['Play your opening moves quickly: you know them.', 'Save your time for the moves after your lessons end.', 'With under a minute left, play simple, safe moves.'] },
    other: { title: 'Other big mistakes', short: 'Other big mistakes', drill: true, tone: 'grey', prompt: 'Find the best move.' }
  };

  // Every position the player can train from one report, grouped by habit.
  function items(rep) {
    var by = {}; Object.keys(HABITS).forEach(function (k) { by[k] = []; });
    rep.mistakes.forEach(function (m, i) {
      var it = { i: i, m: m, g: rep.games[m.g], key: (rep.games[m.g].url || rep.id + ':' + m.g) + '|' + m.ply };
      if (!m.goods || !m.goods.length) return;
      by[m.cat].push(it);
      if (m.fast) by.fast.push(it);
      if (m.slip) by.slip.push(it);
    });
    rep.games.forEach(function (g, gi) {
      if (g.book && g.book.left && g.book.right) {
        var ms = g.book.sans;
        by.book.push({ i: -1, g: g, key: (g.url || rep.id + ':' + gi) + '|book', m: { ply: g.book.depth, sans: ms, played: g.book.played, best: g.book.right, goods: [g.book.right], why: g.book.why, cat: 'book', move: Math.floor(g.book.depth / 2) + 1, g: gi } });
      }
    });
    Object.keys(by).forEach(function (k) {
      by[k].sort(function (a, b) { return ((b.g.decided === b.i) - (a.g.decided === a.i)) || ((b.m.drop || 0) - (a.m.drop || 0)); });
    });
    return by;
  }

  function summary(rep) {
    var G = rep.games, M = rep.mistakes, n = G.length || 1, by = items(rep);
    var lost = function (g) { return g.result === 'loss'; };
    var decidedBy = function (test) { return G.filter(function (g) { return lost(g) && g.decided >= 0 && test(M[g.decided]); }); };
    var stat = {
      hang: { count: M.filter(function (m) { return m.cat === 'hang'; }).length, cost: decidedBy(function (m) { return m.cat === 'hang'; }) },
      fast: { count: M.filter(function (m) { return m.fast; }).length, cost: decidedBy(function (m) { return m.fast; }) },
      slip: { count: G.filter(function (g) { return g.slipped; }).length, cost: G.filter(function (g) { return g.slipped; }) },
      free: { count: M.filter(function (m) { return m.cat === 'free'; }).length, cost: decidedBy(function (m) { return m.cat === 'free'; }) },
      mate: { count: M.filter(function (m) { return m.cat === 'mate'; }).length, cost: decidedBy(function (m) { return m.cat === 'mate'; }) },
      missedmate: { count: M.filter(function (m) { return m.cat === 'missedmate'; }).length, cost: G.filter(function (g, gi) { return g.result !== 'win' && M.some(function (m) { return m.g === gi && m.cat === 'missedmate'; }); }) },
      book: { count: G.filter(function (g) { return g.book && g.book.left; }).length, cost: G.filter(function (g) { return lost(g) && g.book && g.book.left; }), weight: 0.5 },
      kingCentre: { count: G.filter(function (g) { return g.kingCentre; }).length, cost: G.filter(function (g) { return lost(g) && g.kingCentre; }), weight: 0.6 },
      time: { count: G.filter(function (g) { return g.lostOnTime; }).length, cost: G.filter(function (g) { return g.lostOnTime; }) },
      other: { count: M.filter(function (m) { return m.cat === 'other'; }).length, cost: decidedBy(function (m) { return m.cat === 'other'; }) }
    };
    var keys = Object.keys(stat).filter(function (k) { return k !== 'other' && stat[k].count >= 2; });
    var rank = function (k) { return stat[k].cost.length * (stat[k].weight || 1) + stat[k].count / 1000; };
    keys.sort(function (a, b) { return rank(b) - rank(a); });
    var top = keys.slice(0, 3), smaller = keys.slice(3).concat(stat.other.count ? ['other'] : []);
    var union = []; top.forEach(function (k) { stat[k].cost.forEach(function (g) { if (union.indexOf(g) < 0) union.push(g); }); });

    var res = { win: 0, draw: 0, loss: 0 }; G.forEach(function (g) { res[g.result]++; });
    // when: big mistakes by move number
    var hist = []; for (var i = 0; i < 50; i++) hist.push(0);
    M.forEach(function (m) { hist[Math.min(49, m.move - 1)]++; });
    var win = 9, bestW = 0, bestSum = -1;
    for (var s = 0; s + win <= 50; s++) { var sum = 0; for (var t = s; t < s + win; t++) sum += hist[t]; if (sum > bestSum) { bestSum = sum; bestW = s; } }
    var inBook = G.filter(function (g) { return g.book; });
    var bookEnd = inBook.length ? Math.round(inBook.reduce(function (a, g) { return a + g.book.depth; }, 0) / inBook.length / 2) : null;
    // phases
    var ph = { opening: 0, middlegame: 0, endgame: 0 }; M.forEach(function (m) { ph[m.phase]++; });
    // clock
    var timed = M.filter(function (m) { return m.spent != null; }), withC20 = G.filter(function (g) { return g.clock20 != null; });
    var clock = { any: G.some(function (g) { return g.hasClock; }), fastShare: timed.length ? Math.round(timed.filter(function (m) { return m.spent < 5; }).length / timed.length * 100) : null,
      lostOnTime: stat.time.count, left20: withC20.length ? Math.round(withC20.reduce(function (a, g) { return a + g.clock20; }, 0) / withC20.length) : null };
    // weeks
    var wk = {};
    G.forEach(function (g, gi) {
      if (!g.date) return;
      var d = new Date(g.date), monday = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
      wk[monday] = wk[monday] || { t: monday, games: 0, mistakes: 0 }; wk[monday].games++;
    });
    M.forEach(function (m) { var g = G[m.g]; if (!g.date) return; var d = new Date(g.date), monday = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); if (wk[monday]) wk[monday].mistakes++; });
    var weeks = Object.keys(wk).map(function (k) { return wk[k]; }).filter(function (w) { return w.games >= 2; }).sort(function (a, b) { return a.t - b.t; });
    // openings
    var ops = {};
    G.forEach(function (g, gi) {
      var key = g.book ? g.book.op : 'name:' + ((g.opening || '').split(':')[0] || 'Other') + ':' + g.color;
      var o = ops[key] = ops[key] || { key: key, op: g.book ? g.book.op : null, name: g.book ? null : ((g.opening || '').split(':')[0] || 'Other openings'), color: g.color, games: 0, pts: 0, left: {}, cats: {} };
      o.games++; o.pts += g.result === 'win' ? 1 : g.result === 'draw' ? 0.5 : 0;
      if (g.book && g.book.left) { var lk = g.book.depth + '|' + g.book.played + '|' + g.book.right; o.left[lk] = (o.left[lk] || 0) + 1; }
    });
    M.forEach(function (m) { var g = G[m.g], key = g.book ? g.book.op : 'name:' + ((g.opening || '').split(':')[0] || 'Other') + ':' + g.color; var o = ops[key]; if (o) { var ck = m.cat; o.cats[ck] = o.cats[ck] || { n: 0, moves: [] }; o.cats[ck].n++; o.cats[ck].moves.push(m.move); } });
    var opList = Object.keys(ops).map(function (k) { return ops[k]; }).sort(function (a, b) { return b.games - a.games; });
    var others = opList.filter(function (o) { return !o.op && o.games < 2; });
    if (others.length > 1) {
      opList = opList.filter(function (o) { return others.indexOf(o) < 0; });
      opList.push(others.reduce(function (acc, o) { acc.games += o.games; acc.pts += o.pts; Object.keys(o.cats).forEach(function (c) { acc.cats[c] = acc.cats[c] || { n: 0, moves: [] }; acc.cats[c].n += o.cats[c].n; acc.cats[c].moves = acc.cats[c].moves.concat(o.cats[c].moves); }); return acc; }, { key: 'rest', op: null, name: 'Other openings', color: null, games: 0, pts: 0, left: {}, cats: {} }));
    }
    // surprises: opponent moves outside the lessons
    var sur = {};
    G.forEach(function (g) {
      if (!g.book || !g.book.oppLeft) return;
      var k = g.book.op + '|' + g.book.sans + ' ' + g.book.oppMove;
      sur[k] = sur[k] || { op: g.book.op, sans: (g.book.sans ? g.book.sans + ' ' : '') + g.book.oppMove, n: 0, lost: 0 };
      sur[k].n++; if (g.result === 'loss') sur[k].lost++;
    });
    var surprises = Object.keys(sur).map(function (k) { return sur[k]; }).sort(function (a, b) { return b.n - a.n || b.lost - a.lost; }).slice(0, 5);
    return { stat: stat, top: top, smaller: smaller, union: union, results: res, hist: hist, band: { from: bestW + 1, to: bestW + win, share: M.length ? Math.round(bestSum / M.length * 100) : 0 },
      bookEnd: bookEnd, phases: ph, clock: clock, weeks: weeks, openings: opList, surprises: surprises, items: by, n: n, total: M.length };
  }

  // Before/now for the habits of this report, per 10 games.
  function compare(rep, prev) {
    if (!prev) return null;
    var a = summary(prev), b = summary(rep);
    return b.top.map(function (k) { return { key: k, before: Math.round(a.stat[k].count / a.n * 100) / 10, now: Math.round(b.stat[k].count / b.n * 100) / 10 }; });
  }

  // ---------- Training progress on report positions ----------
  var FKEY = 'openingLab.fix.v1';
  function fixes() { try { return JSON.parse(localStorage.getItem(FKEY)) || {}; } catch (e) { return {}; } }
  function fixAnswer(key, ok) {
    var f = fixes(), s = f[key] || { streak: 0, tries: 0 };
    s.tries++; s.streak = ok ? s.streak + 1 : 0; s.last = Date.now(); if (s.streak >= 2) s.cleared = true;
    f[key] = s; try { localStorage.setItem(FKEY, JSON.stringify(f)); } catch (e) {}
    return s;
  }
  var PKEY = 'openingLab.plan.v1';
  function planState(rep) { try { var p = JSON.parse(localStorage.getItem(PKEY)) || {}; return p.id === rep.id ? p : { id: rep.id, done: {} }; } catch (e) { return { id: rep.id, done: {} }; } }
  function planDone(rep, day) { var p = planState(rep); p.done[day] = Date.now(); try { localStorage.setItem(PKEY, JSON.stringify(p)); } catch (e) {} }

  return {
    parsePgn: parsePgn, namesInPgn: namesInPgn, fromPgn: fromPgn, fromLichess: fromLichess, fromChessCom: fromChessCom, fromFile: fromFile,
    checkUser: checkUser, fetchLichess: fetchLichess, fetchChessCom: fetchChessCom, bookMatch: bookMatch, replay: replay,
    checkGame: checkGame, syncEngine: syncEngine, start: start, estimate: estimate, job: function () { return job; },
    saved: saved, latest: latest, previous: previous, save: save, summary: summary, compare: compare, items: items, HABITS: HABITS,
    fixes: fixes, fixAnswer: fixAnswer, planState: planState, planDone: planDone, MAX_GAMES: MAX_GAMES
  };
})();
