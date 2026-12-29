/* Tempo coach: a chess teacher you can talk to while you practise. On the public site it finds the answers with the lesson
   notes and Stockfish, and a free AI model on the student's own device (js/brain.js) says them in the coach's words.
   In the claude.ai copy it runs on Claude through the page's "sample" capability (the claude.ai copy of the site uses the viewer's own
   Claude plan). Each board view tells the coach what is on the board; the coach can play lines on that board,
   check them with the site's engine and draw arrows. Where Claude is not available the coach still
   answers: from the lesson's own notes and from Stockfish (see the local answers below). */
window.OL = window.OL || {};
OL.Coach = (function () {
  var C = OL.Chess;
  var sample = null, ready = true, ctx = null, board = null, demo = null, busy = false, abort = null;
  var history = [], mark = 0, E = null, els = {};   // mark: where the questions about this position start
  var strip = function (s) { return String(s || '').replace(/[+#?!]/g, ''); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var moveLabel = function (ply, san) { var n = Math.floor(ply / 2) + 1; return ply % 2 === 0 ? n + '. ' + san : n + '… ' + san; };
  var NAMES = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };

  // ---------- Positions ----------
  function play(sans, from) {
    var pos = from || C.start(), out = [];
    for (var i = 0; i < sans.length; i++) {
      var legal = C.legal(pos), want = strip(sans[i]), m = null;
      for (var j = 0; j < legal.length; j++) if (strip(C.san(pos, legal[j])) === want) { m = legal[j]; break; }
      if (!m) return { pos: pos, moves: out, bad: sans[i], at: i, legal: legal.map(function (x) { return C.san(pos, x); }) };
      out.push({ m: m, san: C.san(pos, m), before: pos });
      pos = C.apply(pos, m);
    }
    return { pos: pos, moves: out };
  }
  function fen(pos) { return OL.fen(pos).replace(/ 0 1$/, ''); }
  function pieces(pos) {
    var w = [], b = [];
    pos.b.forEach(function (p, i) {
      if (p === '.') return;
      var t = (p.toUpperCase() === 'P' ? '' : p.toUpperCase()) + C.name(i);
      (p === p.toUpperCase() ? w : b).push(t);
    });
    return 'White: ' + w.join(' ') + '\nBlack: ' + b.join(' ');
  }
  // The coach's own engine (Stockfish when it loads), so its checks never stop the board view's search.
  function engine() { if (!E) E = OL.makeEngine(sample ? null : { light: true }); return E; }
  function evalText(score, turn) {
    if (Math.abs(score) > 90000) return (score > 0 ? 'mate for ' : 'mate against ') + (turn === 'w' ? 'White' : 'Black');
    var v = (score / 100).toFixed(1);
    return (score >= 0 ? '+' : '') + v + ' for ' + (turn === 'w' ? 'White' : 'Black');
  }
  function topMoves(pos, ms, n) {
    n = n || 3;
    return engine().run(pos, ms, { multipv: n }).then(function (r) {
      var legal = C.legal(pos);
      return (r.moves || []).slice(0, n).map(function (x) {
        var m = legal.filter(function (l) { return l.from === x.from && l.to === x.to; })[0];
        var after = m ? C.apply(pos, m) : null, rep = null;
        if (after && x.reply) { var rl = C.legal(after).filter(function (l) { return l.from === x.reply.from && l.to === x.reply.to; })[0]; if (rl) rep = C.san(after, rl); }
        return { san: m ? C.san(pos, m) : '?', eval: evalText(x.score, pos.turn), reply: rep, depth: r.depth };
      });
    });
  }

  // ---------- What the board views tell the coach ----------
  function context(o) {
    var changed = !ctx || ctx.board !== board || ctx.op !== o.op || ctx.mode !== o.mode;
    ctx = o; ctx.board = board;
    var key = (o.sans || []).join(' ') + (o.startPos ? OL.fen(o.startPos) : '');
    if (key !== context.key) { context.key = key; mark = history.length; told = null; }
    if (changed) { history = []; mark = 0; if (els.log) paintLog(); }
    if (els.chips) paintHead();
    visible();
  }
  function current() {
    if (!ctx) return null;
    var r = play(ctx.sans || [], ctx.startPos), op = ctx.op && OL.OPENINGS ? OL.OPENINGS.filter(function (x) { return x.id === ctx.op; })[0] : null;
    return { pos: r.pos, moves: r.moves, op: op, opName: ctx.openingName || (op ? op.name : 'this opening'),
      side: ctx.userColor || (op ? op.userSide : 'white') };
  }
  function describe(cur) {
    var c = ctx, pos = cur.pos, turn = pos.turn === 'w' ? 'White' : 'Black', legal = C.legal(pos);
    var line = cur.moves.map(function (m, i) { return moveLabel(i, m.san); }).join(' ');
    var t = 'Opening: ' + cur.opName + '. The student plays ' + (cur.side === 'black' ? 'Black' : 'White') + '.\n';
    t += 'Screen: ' + ({ lesson: 'a lesson that shows each move with its reason', quiz: 'a quiz: the student must find the move', explore: 'free exploring of every move', punish: 'punish-the-mistake practice', drill: 'a drill of positions the student got wrong before', play: 'playing on against the computer after the lesson', fix: 'training on a mistake from the student\'s own game', puzzle: 'a puzzle (a real position from a Lichess game): the student must find the best move. The move list starts from the puzzle position, not the start of the game' }[c.mode] || c.mode) + '.\n';
    t += 'Moves so far: ' + (line || '(start position)') + '\n';
    t += 'FEN: ' + fen(pos) + '\n' + pieces(pos) + '\n';
    t += turn + ' to move.' + (legal.length ? ' Legal moves: ' + legal.map(function (m) { return C.san(pos, m); }).join(' ') : ' No legal moves: the game is over.') + '\n';
    if (c.prev) t += 'Last move ' + c.prev.san + ', lesson reason: ' + c.prev.why + '\n';
    if (c.next) {
      if (c.hidden) t += 'The answer the student must find (do NOT reveal it unless they ask for it straight out; give hints about the idea instead): ' + c.next.san + '. Reason: ' + c.next.why + '\n';
      else t += 'Lesson move now' + (c.next.mine ? ' for the student' : ' for the opponent') + ': ' + c.next.san + '. Reason: ' + c.next.why + '\n';
    }
    if (c.played) t += 'In the student\'s real game they played ' + c.played + ' here, which was a mistake.\n';
    if (c.note) t += c.note + '\n';
    if (!legal.length) return Promise.resolve(t);
    return topMoves(pos, 1500, 3).then(function (top) {
      return t + (OL.engineName || 'Engine') + ' (side to move, depth ' + (top[0] ? top[0].depth : '?') + '): ' + top.map(function (x) { return x.san + ' (' + x.eval + (x.reply ? ', best reply ' + x.reply : '') + ')'; }).join('; ') + '\n';
    });
  }
  var RULES = 'You are the chess coach inside Tempo, a site where a student learns chess openings move by move. ' +
    'Teach like a kind, clear human coach. Use short, simple sentences: the student may not be a native English speaker. Answer in the language the student writes in. ' +
    'Keep answers short: 2 to 6 sentences, then offer to show more. No headings, lists only when they really help, **bold** for moves is fine. Write moves in normal chess notation (SAN) with move numbers, like 9…Bf5 or 10.exf5.\n' +
    'Be correct. Before you say a line wins or loses something, check it with the check_line tool (it runs Stockfish; its evaluation is from the side to move, +1.0 is about a pawn). Trust Stockfish over your own feeling about a position. Only use legal moves. ' +
    'When a line explains the point, play it on the student\'s board with show_line (at most 8 moves), and talk about what they will see. Both show_line and check_line can also start from an EARLIER move of the game: set instead_of to the move you want to replace, written as in the move list ("5. Nc3" for White\'s 5th move, "5… Nf6" for Black\'s), then give the other line from there. So for "what if he played 5.e5 instead of 5.Nc3?", use instead_of "5. Nc3" and moves ["e5", …]. Never say you cannot go back: you can. Use draw_arrows to point at a threat, a weak square or a plan. ' +
    'When the student asks "why not X?": check X, find the opponent\'s best answer, and explain what goes wrong (a piece is lost, the king gets unsafe, a key square or pawn is lost, time is wasted, the plan stops working). Show it on the board. If X is also good, say so honestly and say why the lesson prefers its move. ' +
    'The lesson reasons you are given are part of the site\'s repertoire: build on them. In a quiz or drill, do not give away the hidden answer unless the student asks for it directly.';
  function rules() { var p = me().persona; return RULES + (p ? '\nYour character: ' + p + ' Stay in character, but never let it make you less correct.' : '') + (OL.I18n.on ? '\nThe student uses the site in Arabic. Answer in simple Arabic, unless they write in another language. Keep moves and squares in Latin letters. Words: king ملك, queen وزير, rook قلعة, bishop فيل, knight حصان, pawn بيدق, check كش, castling تبييت.' : ''); }

  // where a line starts: the current position, or the position before an earlier move ("5. Nc3", "5… Nf6", or a ply count)
  function base(input) {
    var cur = current(); if (!cur) throw new Error('No board is open.');
    var sans = ctx.sans || [], ply = sans.length, note = null;
    if (input.instead_of != null && String(input.instead_of).trim()) {
      var t = String(input.instead_of).trim(), m = t.match(/^(\d+)\s*(\.\.\.|…|\.)?\s*(\S*)/);
      if (!m) return { error: 'Write instead_of like "5. Nc3" or "5… Nf6".' };
      var n = +m[1], black = m[2] === '...' || m[2] === '…';
      ply = (n - 1) * 2 + (black ? 1 : 0);
      if (!m[2] && m[3]) {   // "5 Nc3": work out the side from the move itself
        var w = strip(m[3]);
        if (sans[ply] && strip(sans[ply]) !== w && sans[ply + 1] && strip(sans[ply + 1]) === w) ply++;
      }
      if (m[3] && strip(sans[ply] || '') !== strip(m[3])) {   // wrong number but a real move: use the move with that name nearest to it
        var best = -1; sans.forEach(function (x, k) { if (strip(x) === strip(m[3]) && (best < 0 || Math.abs(k - ply) < Math.abs(best - ply))) best = k; });
        if (best >= 0) { note = 'Used ' + moveLabel(best, sans[best]) + ' (the move numbers were off).'; ply = best; }
        else if (sans[ply]) note = 'At that point the game has ' + moveLabel(ply, sans[ply]) + ', not ' + m[3] + '; the line starts before it.';
      }
      if (ply > sans.length) return { error: 'The game so far ends with ' + (sans.length ? moveLabel(sans.length - 1, sans[sans.length - 1]) : 'no moves') + ', so it cannot start at ' + t + '. Moves so far: ' + sans.map(function (x, k) { return moveLabel(k, x); }).join(' ') };
    } else if (input.from_ply != null) {
      ply = Math.max(0, Math.min(sans.length, Math.floor(+input.from_ply) || 0));
    }
    var b = ply === sans.length ? { pos: cur.pos } : play(sans.slice(0, ply), ctx.startPos);
    return { pos: b.pos, ply: ply, note: note, replaced: ply < sans.length ? moveLabel(ply, sans[ply]) : null };
  }
  var FROM = { instead_of: { type: 'string', description: 'Optional. Start from an earlier point: the game move to replace, written like "5. Nc3" (White\'s 5th move) or "5… Nf6" (Black\'s 5th). Leave it out to start from the current position.' } };

  // ---------- Tools Claude can use on the page ----------
  function tools() {
    return [
      { name: 'check_line', description: 'Play moves from the current position, or from an earlier move with instead_of (SAN, may be empty) and run the site chess engine on the position that results. Returns the moves played, any capture, whether it is check or mate, and Stockfish\'s best moves with their evaluation (side to move) and best replies. Use it before claiming a line wins or loses material.',
        inputSchema: { type: 'object', properties: Object.assign({ moves: { type: 'array', items: { type: 'string' }, description: 'Moves in SAN from the start point, e.g. ["Bf5","exf5"]' } }, FROM), required: ['moves'] },
        execute: function (input) {
          var bp = base(input); if (bp.error) return bp;
          var r = play(input.moves || [], bp.pos);
          if (r.bad) return { error: 'Illegal move ' + r.bad + ' at step ' + (r.at + 1) + '.', legal_moves_there: r.legal.join(' ') };
          var start = bp.ply, legal = C.legal(r.pos);
          var out = {
            starts: bp.replaced ? 'instead of ' + bp.replaced : 'from the current position',
            note: bp.note || undefined,
            line: r.moves.map(function (m, i) { return moveLabel(start + i, m.san); }).join(' '),
            captures: r.moves.filter(function (m) { return m.before.b[m.m.to] !== '.'; }).map(function (m) { return m.san + ' takes a ' + NAMES[m.before.b[m.m.to].toLowerCase()]; }),
            side_to_move: r.pos.turn === 'w' ? 'White' : 'Black',
            game_over: legal.length ? null : (C.inCheck && C.inCheck(r.pos) ? 'checkmate' : 'stalemate'),
            engine: OL.engineName || 'engine',
            pieces: pieces(r.pos)
          };
          if (!legal.length) { out.best_moves = []; return out; }
          return topMoves(r.pos, 2000, 3).then(function (top) { out.best_moves = top; out.engine = OL.engineName || 'engine'; return out; });
        } },
      { name: 'show_line', description: 'Play a line of moves on the student\'s board, one move at a time, starting from the current position or, with instead_of, from an earlier move of the game (to show what happens if a different move is played there). The student can step through it and then go back to their own position. Use it to show what happens.',
        inputSchema: { type: 'object', properties: Object.assign({ moves: { type: 'array', items: { type: 'string' }, description: 'Moves in SAN from the start point, at most 8.' }, title: { type: 'string', description: 'A short name for the line, e.g. "What if 5.e5 instead of 5.Nc3"' } }, FROM), required: ['moves'] },
        execute: function (input) {
          var bp = base(input); if (bp.error) return bp;
          var r = play((input.moves || []).slice(0, 8), bp.pos);
          if (r.bad) return { error: 'Illegal move ' + r.bad + ' at step ' + (r.at + 1) + '. Nothing was shown.', legal_moves_there: r.legal.join(' ') };
          startDemo(bp.pos, r.moves, input.title || (bp.replaced ? 'Instead of ' + bp.replaced : 'Coach line'), bp.ply);
          return { shown: r.moves.map(function (m, i) { return moveLabel(bp.ply + i, m.san); }).join(' '), starts: bp.replaced ? 'instead of ' + bp.replaced : 'from the current position', note: bp.note || undefined };
        } },
      { name: 'draw_arrows', description: 'Draw arrows on the board as it is shown now (the student\'s position, or the end of a line you showed). Colours: green for a good move or plan, red for a threat or mistake, blue for an idea.',
        inputSchema: { type: 'object', properties: { arrows: { type: 'array', items: { type: 'object', properties: { from: { type: 'string' }, to: { type: 'string' }, color: { type: 'string', enum: ['green', 'red', 'blue'] } }, required: ['from', 'to'] } } }, required: ['arrows'] },
        execute: function (input) {
          if (!board) throw new Error('No board is open.');
          var kind = { green: 'good', red: 'bad', blue: 'move' };
          var arrows = (input.arrows || []).slice(0, 6).filter(function (a) { return /^[a-h][1-8]$/.test(a.from) && /^[a-h][1-8]$/.test(a.to); }).map(function (a) { return { from: C.sq(a.from), to: C.sq(a.to), kind: kind[a.color] || 'move' }; });
          if (demo) { demo.arrows = arrows; paintDemo(); }
          else if (board._real) { var o = Object.assign({}, board._real.opts || {}); o.arrows = arrows; board._origSet(board._real.pos, o); }
          return { drawn: arrows.length };
        } }
    ];
  }

  // ---------- Showing lines on the board ----------
  function startDemo(pos, moves, title, ply0, stay) {
    stopDemo(true);
    demo = { frames: [{ pos: pos, last: null }].concat(moves.map(function (m) { return { pos: C.apply(m.before, m.m), last: m.m, san: m.san }; })), i: 0, title: title, ply0: ply0, arrows: [], timer: null };
    paintDemo();
    if (els.banner && narrow() && !stay) setTimeout(function () { if (demo && els.banner) els.banner.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 60);
    var step = function () { if (!demo) return; if (demo.i < demo.frames.length - 1) { demo.i++; paintDemo(); demo.timer = setTimeout(step, 1000); } };
    demo.timer = setTimeout(step, 700);
  }
  function stopDemo(silent) {
    if (!demo) return;
    clearTimeout(demo.timer); demo = null;
    if (board && board._real) board._origSet(board._real.pos, board._real.opts);
    paintEval();
    if (!silent) paintDemo(); else if (els.demo) { els.demo.hidden = true; if (els.banner) els.banner.hidden = true; }
  }
  function paintDemo() {
    if (!els.demo) return;
    if (!demo) { els.demo.hidden = true; els.banner.hidden = true; return; }
    var f = demo.frames[demo.i], n = demo.frames.length - 1;
    if (board) board._origSet(f.pos, { last: f.last, arrows: demo.i === n ? demo.arrows : [], interactive: false });
    var line = demo.frames.slice(1).map(function (x, j) { var on = j + 1 === demo.i; return '<button type="button" data-j="' + (j + 1) + '"' + (on ? ' class="on" aria-current="step"' : '') + '>' + esc(moveLabel(demo.ply0 + j, x.san)) + '</button>'; }).join('');
    els.demo.hidden = false;
    els.demo.innerHTML = '<div class="cc-demo-top"><strong>' + esc(demo.title) + '</strong><span>' + (demo.i ? 'Move ' + demo.i + ' of ' + n : 'Start') + '</span></div><div class="cc-demo-line">' + line + '</div>' +
      '<div class="cc-demo-btns"><button type="button" data-d="prev" aria-label="Previous move">‹</button><button type="button" data-d="next" aria-label="Next move">›</button><button type="button" data-d="replay">Replay</button></div>';
    var on = els.demo.querySelector('.on'), row = els.demo.querySelector('.cc-demo-line'); if (on && row) row.scrollLeft = on.offsetLeft - row.offsetLeft - row.clientWidth / 2 + on.offsetWidth / 2;
    els.banner.hidden = false;
    els.bannerText.textContent = 'The coach’s line, ' + (demo.i ? 'move ' + demo.i + ' of ' + n : 'start');
  }

  // ---------- Evaluation bar (its own engine worker, so it never stops the site's own searches) ----------
  var EV = { e: null, pos: null, t: null, score: null, depth: 0 };
  function evalOff() { return !ctx || (!demo && (ctx.hidden || /^(quiz|drill|fix)$/.test(ctx.mode))); }
  function paintEval() {
    var bar = els.evalBar; if (!bar) return;
    bar.hidden = evalOff();
    bar.classList.toggle('flip', !!(board && board.flipped));
    var s = EV.score, w;
    if (s == null) { bar.setAttribute('aria-label', 'Evaluation: working it out'); return; }
    var mate = Math.abs(s) > 90000, pawns = s / 100;
    w = mate ? (s > 0 ? 100 : 0) : Math.round(100 / (1 + Math.exp(-pawns / 2.2)));
    w = Math.max(4, Math.min(96, w)); if (mate) w = s > 0 ? 100 : 0;
    var txt = mate ? 'M' : Math.abs(pawns).toFixed(1), whiteUp = s >= 0;
    bar.querySelector('i').style.height = w + '%';
    var b = bar.querySelector('b'), whiteEndLow = !bar.classList.contains('flip');
    b.textContent = txt;
    b.className = (whiteUp === whiteEndLow ? 'lo' : 'hi') + ' ' + (whiteUp ? 'w' : 'k');
    bar.title = (OL.engineName || 'Engine') + (EV.depth ? ', depth ' + EV.depth : '') + (OL.sfStatus ? '. ' + OL.sfStatus : '');
    bar.setAttribute('aria-label', 'Evaluation: ' + (mate ? (whiteUp ? 'White' : 'Black') + ' has a forced mate' : (Math.abs(pawns) < 0.15 ? 'equal' : (whiteUp ? 'White' : 'Black') + ' better by ' + txt)));
  }
  function evalPos(pos) {
    if (!els.evalBar || evalOff()) return;
    if (EV.pos && EV.pos.b.join('') === pos.b.join('') && EV.pos.turn === pos.turn) return;
    EV.pos = pos;
    clearTimeout(EV.t);
    EV.t = setTimeout(function () {
      if (!C.legal(pos).length) { EV.score = C.inCheck && C.inCheck(pos) ? (pos.turn === 'w' ? -100000 : 100000) : 0; paintEval(); return; }
      if (!EV.e) EV.e = OL.makeEngine({ light: true });
      var sign = pos.turn === 'w' ? 1 : -1;
      EV.e.analyse(pos, 2500, function (r, done) {
        if (EV.pos !== pos) return;
        var mv = r && r.moves && r.moves[0];
        if (mv && (done || (r.depth || 0) >= 8)) { EV.score = sign * mv.score; EV.depth = r.depth; paintEval(); }
      }, { multipv: 1 });
    }, 120);
  }

  // ---------- The chat ----------
  function me() { return OL.Buddy ? OL.Buddy.coach() : { id: '', name: 'Your coach', persona: '' }; }
  function ava() { var c = me(), src = OL.Buddy && OL.Buddy.img(c.id, 'happy'); return src ? '<span class="cc-ava has-img" aria-hidden="true"><img alt="" src="' + src + '"></span>' : '<span class="cc-ava" aria-hidden="true">♞︎</span>'; }
  function md(s) {
    return esc(s).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\n{2,}/g, '</p><p>').replace(/\n/g, '<br>');
  }
  function aiMsg(html, live) { return '<div class="cc-row">' + ava() + '<div class="cc-msg ai' + (live ? ' live' : '') + '" dir="' + (AR.test(html) ? 'rtl' : 'auto') + '"><p>' + html + '</p></div></div>'; }
  function paintLog(streaming) {
    if (!els.log) return;
    var h = history.map(function (t) { return t.role === 'user' ? '<div class="cc-msg me" dir="auto"><p>' + esc(t.content) + '</p></div>' : aiMsg(md(t.content)); }).join('');
    if (streaming != null) h += aiMsg(streaming ? md(streaming) : '<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span> ' + esc(me().name) + ' is thinking…', true);
    if (els.panel) els.panel.classList.toggle('tk-empty', !history.length && streaming == null);
    els.log.innerHTML = h;
    if (els.head) els.head.textContent = 'Ask ' + me().name;
    if (els.barName) els.barName.textContent = 'Chat with ' + me().name;
    if (els.input) els.input.placeholder = 'Ask ' + me().name + ' about any move';
    els.clear.hidden = els.clear2.hidden = !history.length;
    if (!history.length && streaming == null) openChat(false);
    if (history.length || streaming != null) scrollEnd();
  }
  // the row that offers the coach's AI, and shows how far the download is
  var later = false; try { later = !!sessionStorage.getItem('tempo.brain.later'); } catch (e) {}
  function paintBrain() {
    var el = els.brain, B = brain(); if (!el) return;
    var s = B && B.state, n = esc(me().name), h = '';
    if (s && s.state === 'loading') h = '<p><b>Downloading ' + n + '’s AI</b> ' + Math.round(s.pct * 100) + '% of ' + B.size + '. You can keep playing.</p><button type="button" data-b="stop">Stop</button><i class="cc-load"><i style="width:' + (s.pct * 100).toFixed(1) + '%"></i></i>';
    else if (s && s.state === 'waking' && busy) h = '<p><b>' + n + ' is waking up…</b></p><i class="cc-load"><i style="width:' + (s.pct * 100).toFixed(1) + '%"></i></i>';
    else if (s && s.state === 'off' && !s.have && !later && (s.error || history.length > 1)) h = '<p>' + (s.error ? esc(s.error) : '<b>Talk freely with ' + n + '</b>, in your own words or in Arabic. Download the AI once: ' + B.size + ', free, and it stays on this computer.') + '</p><button type="button" class="go" data-b="get">' + (s.error ? 'Try again' : 'Download') + '</button><button type="button" data-b="later">Not now</button>';
    if (el._h !== h) { el._h = h; el.innerHTML = h; }
    el.hidden = !h;
  }
  if (OL.Brain) OL.Brain.on(paintBrain);
  function chips() {
    var c = ctx || {}, list = [], asked = history.slice(mark).filter(function (t) { return t.role === 'user'; }).map(function (t) { return t.q || t.content; });
    if (c.next && c.hidden) {
      list.push(c.look ? 'What do I look for?' : 'What is the plan?');
      if (c.prev) list.push('Why did they play ' + c.prev.san + '?');
      list.push(asked.some(function (t) { return /hint/i.test(t); }) ? 'Another hint' : 'Give me a hint', 'Show the answer');
      return list.filter(function (t) { return asked.indexOf(t) < 0 || t === 'Another hint'; });
    }
    if (c.look) return ['Why does this work?', 'Who is better now?'].filter(function (t) { return asked.indexOf(t) < 0; });
    if (c.next && c.next.mine) list.push('Why is ' + c.next.san + ' the move here?');
    list.push('What is the plan?');
    if (c.next && !c.next.mine) list.push('What comes next?');
    if (!c.next) list.push('Who is better here?');
    list.push('Why not another move?');
    if (c.prev) list.push('Why did they play ' + c.prev.san + '?');
    list.push('What are the threats?');
    return list.filter(function (t) { return asked.indexOf(t) < 0 || /^Why not/.test(t); }).slice(0, 4);
  }
  function paintHead() {
    paintBrain();
    if (!els.chips) return;
    els.chips.innerHTML = (history.length ? '<button type="button" class="cc-chip cc-open"><span>Read the chat</span></button>' : '') + chips().map(function (t) { return '<button type="button" class="cc-chip' + (t === 'Show the answer' ? ' quiet' : '') + '" data-q="' + esc(t) + '"><span>' + esc(t) + '</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>'; }).join('');
  }
  function ask(text) {
    text = String(text || '').trim();
    if (!text || busy) return;
    if (/^why not another move\?$/i.test(text)) { els.input.value = OL.I18n.on ? 'لماذا ليس ' : 'Why not '; els.input.focus(); return; }
    var said = OL.I18n.on ? OL.I18n.t(text) : text, full = null;   // on the Arabic site the quick questions show in Arabic
    if (sample && /^another hint$/i.test(text)) full = 'Give me another hint, a bit more direct, but still not the answer.';
    if (sample && /^show the answer$/i.test(text)) full = 'Show me the answer, please, and explain it.';
    if (full && !OL.I18n.on) said = full;
    var cur = current();
    if (cur && !sample) {
      busy = true; els.send.disabled = true; history.push({ role: 'user', content: said, q: text }); openChat(true); paintLog(''); paintHead();
      var here = ctx.op + ctx.mode, B = brain(), sp = (ctx.sans || []).join(' ');
      stopDemo();
      if (OL.Buddy) OL.Buddy.mood('think');
      var woke = B && B.state.have ? Promise.race([B.wake(), new Promise(function (ok) { setTimeout(ok, 25000); })]) : null;
      Promise.resolve(woke).then(function () { return look(text); }).catch(function () { return { text: 'I could not check that. Try again.', exact: true }; }).then(function (a) {
        var still = function () { return ctx && ctx.op + ctx.mode === here && (ctx.sans || []).join(' ') === sp && history.length; };
        return talking() ? speak(text, a).then(function (b) { if (still() && !b.painted) paint(b); return b.text; }) : (told = a.loose || a.exact ? told : a.text, still() && paint(a), OL.I18n.on || AR.test(text) ? arabicOf(a.text) : a.text);
      }).then(function (t) {
        busy = false; if (els.send) els.send.disabled = false;
        if (history.length) history.push({ role: 'assistant', content: t });
        if (OL.Buddy) OL.Buddy.mood('happy');
        paintLog(); paintHead();
      });
      return;
    }
    if (!cur) { history.push({ role: 'user', content: said }, { role: 'assistant', content: 'Open a lesson, a quiz or any board first, and then ask me about the position.' }); paintLog(); return; }
    stopDemo();
    busy = true; els.send.disabled = true;
    history.push({ role: 'user', content: said, q: text, full: full, situation: '' });
    var me = history[history.length - 1];
    openChat(true); paintLog(''); paintHead();
    describe(cur).then(function (situation) { me.situation = situation; send(); }, function () { send(); });
  }
  function send() {
    var turns = history.slice(-12), input = turns.map(function (t, i) {
      if (t.role === 'assistant') return { role: 'assistant', content: t.content };
      var last = i === turns.length - 1;
      return { role: 'user', content: (i === 0 ? rules() + '\n\n' : '') + (last ? 'The board now:\n' + t.situation + '\nThe student asks: ' : '') + (t.full || t.content) };
    });
    while (input.length && input[0].role !== 'user') input.shift();
    if (input[0] && input[0].content.indexOf(rules()) !== 0) input[0].content = rules() + '\n\n' + input[0].content;
    if (OL.Buddy) OL.Buddy.mood('think');
    abort = new AbortController();
    sample(input, { tools: tools(), modelTier: 'default', cache: false, signal: abort.signal, onText: function (x) { paintLog(x.text); } }).then(function (res) {
      history.push({ role: 'assistant', content: (res && res.text) || '…' });
      if (OL.Buddy) OL.Buddy.mood('happy');
    }).catch(function (e) {
      var msg = e && e.code === 'rate_limited' ? 'Claude is busy right now. Wait a minute and ask again.'
        : e && e.code === 'not_granted' ? 'The coach needs your permission to use Claude. Ask again and allow it.'
        : e && e.name === 'AbortError' ? 'Stopped.' : 'Something went wrong talking to Claude. Try again.';
      history.push({ role: 'assistant', content: (e && e.text ? e.text + '\n\n' : '') + msg });
    }).then(function () { busy = false; abort = null; if (els.send) els.send.disabled = false; paintLog(); paintHead(); });
  }

  // ---------- Answers without Claude ----------
  // look() works out what is asked and finds the true answer itself: the lesson's own notes, and Stockfish for the rest.
  // It gives back { text, facts, show, arrows, exact }. With the free AI (js/brain.js) the facts become the coach's own words;
  // without it the text is the answer. So a wrong move can never come from the AI.
  function words(score) {   // from the student's side
    if (score > 90000) return 'you have a forced mate';
    if (score < -90000) return 'you get mated';
    var p = Math.abs(score) / 100;
    return p < 0.35 ? 'the game is about equal' : (score > 0 ? 'you are ' : 'your opponent is ') + (p < 1 ? 'a little better' : p < 2.5 ? 'clearly better' : 'winning');
  }
  var SAN = /O-O-O|O-O|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?/g;
  function find(pos, tok) {
    var want = String(tok).toLowerCase();
    return C.legal(pos).filter(function (m) { return strip(C.san(pos, m)).toLowerCase() === want; })[0] || C.legal(pos).filter(function (m) { return strip(C.san(pos, m)).toLowerCase().replace('x', '') === want.replace('x', ''); })[0];
  }
  // "knight to f3", "castle", "0-0" → moves as chess players write them
  function plainMoves(t) {
    return String(t).replace(/0-0-0/g, 'O-O-O').replace(/0-0/g, 'O-O')
      .replace(/\b(king|queen|rook|bishop|knight|horse|pawn)s?\s+(?:goes\s+)?(?:to|on|takes(?:\s+on)?)?\s*([a-h][1-8])\b/gi, function (_, p, s) { return { king: 'K', queen: 'Q', rook: 'R', bishop: 'B', knight: 'N', horse: 'N', pawn: '' }[p.toLowerCase()] + s.toLowerCase(); })
      .replace(/\bcastl(?:e|es|ing)\b(?!\s*(?:long|queen))/gi, 'O-O').replace(/\bcastl(?:e|es|ing)\s*(?:long|queenside)\b/gi, 'O-O-O');
  }
  // The move the question is about, and the point of the game where it is played.
  function findMove(text, cur) {
    var t = plainMoves(text), ply = cur.moves.length, at = function (p) { return { pos: p === ply ? cur.pos : cur.moves[p].before, ply: p }; }, m, i, p, hit;
    var give = function (s, h) { return { m: h, san: C.san(s.pos, h), pos: s.pos, ply: s.ply }; };
    var ins = t.match(/(?:instead of|rather than|not)\s+(?:(\d{1,2})\s*(\.\.\.|…|\.)\s*)?(O-O-O|O-O|[KQRBN]?[a-h]?x?[a-h][1-8])/i), spot = null;
    if (ins && /instead|rather/i.test(ins[0])) {
      for (p = ply - 1; p >= 0; p--) if (strip(cur.moves[p].san).toLowerCase() === ins[3].toLowerCase()) { spot = at(p); break; }
      t = t.replace(ins[0], ' ');
    }
    var toks = t.match(SAN) || [];
    if (spot) for (i = 0; i < toks.length; i++) if ((hit = find(spot.pos, toks[i]))) return give(spot, hit);
    var re = /(\d{1,2})\s*(\.\.\.|…|\.)\s*(O-O-O|O-O|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8])/g;
    while ((m = re.exec(t))) { p = (m[1] - 1) * 2 + (m[2] === '.' ? 0 : 1); if (p <= ply && p >= 0) { spot = at(p); if ((hit = find(spot.pos, m[3]))) return give(spot, hit); } }
    for (i = 0; i < toks.length; i++) for (p = ply; p >= 0; p--) if ((hit = find(at(p).pos, toks[i]))) return give(at(p), hit);
    return null;
  }
  // "take the pawn with my knight", "push the d pawn two squares", "attack my bishop with the a pawn"
  function guess(text, cur, my) {
    var t = String(text).toLowerCase(), P = { pawn: 'p', knight: 'n', horse: 'n', bishop: 'b', rook: 'r', queen: 'q', king: 'k' }, W = '(pawn|knight|horse|bishop|rook|queen|king)';
    var side = /\bblack\b/.test(t) && !/black(’|')?s? (pawn|knight|bishop|rook|queen)/.test(t) ? 'b' : /\bwhite\b/.test(t) && !/white(’|')?s? (pawn|knight|bishop|rook|queen)/.test(t) ? 'w' : /\b(he|she|they|opponent|enemy)\b/.test(t) ? (my === 'w' ? 'b' : 'w') : my;
    var cap = t.match(new RegExp('\\b(?:take|grab|captur|eat|win|snatch)\\w*\\s+(?:the |his |her |their |my |that |on )?(?:[a-h][- ])?' + W)), by = t.match(new RegExp('with (?:my |his |her |their |the |a )?(?:([a-h])[- ])?(?:other )?' + W)) || t.match(new RegExp('(?:my|his|her|their|the) (?:([a-h])[- ])?' + W + ' (?:take|grab|capture|eat|attack|chase|kick)'));
    var push = t.match(/\b([a-h])[- ]pawn\b/), hit = t.match(new RegExp('\\b(?:attack|chas|kick|threaten|hit)\\w*\\s+(?:the |his |her |their |my )?' + W));
    if (!(cap || (push && /push|move|play|advance|with|two|one|go/.test(t)))) return null;
    var piece = by ? P[by[2]] : push ? 'p' : null, file = by && by[1] ? by[1] : push ? push[1] : null, ply = cur.moves.length;
    for (var p = ply; p >= Math.max(0, ply - 3); p--) {
      var pos = p === ply ? cur.pos : cur.moves[p].before; if (pos.turn !== side) continue;
      var list = C.legal(pos).filter(function (m) {
        var who = pos.b[m.from].toLowerCase(), prey = pos.b[m.to].toLowerCase();
        if (piece && who !== piece) return false;
        if (file && C.name(m.from)[0] !== file) return false;
        if (cap ? prey !== P[cap[1]] : (file && prey !== '.')) return false;
        if (!cap && /two/.test(t) && Math.abs(m.to - m.from) !== 16) return false;
        if (!cap && /\bone\b/.test(t) && Math.abs(m.to - m.from) !== 8) return false;
        if (hit && !cap && who === 'p') { var d = side === 'w' ? -1 : 1, r = (m.to >> 3) + d, f = m.to & 7; return [f - 1, f + 1].some(function (x) { return x >= 0 && x < 8 && r >= 0 && r < 8 && pos.b[r * 8 + x].toLowerCase() === P[hit[1]]; }); }
        return true;
      });
      if (list.length && list.length < 7) return { pos: pos, ply: p, list: list };
    }
    if (!cap) return null;
    // nobody can do that now; perhaps after the other side has moved
    var pn = Object.keys(P).filter(function (k) { return P[k] === piece; })[0], who1 = side === my ? 'You' : 'They', later = null;
    if (cur.pos.turn !== side && !C.inCheck(cur.pos)) {
      var fl = Object.assign({}, cur.pos, { turn: side, ep: -1 });
      later = C.legal(fl).filter(function (m) { return (!piece || fl.b[m.from].toLowerCase() === piece) && fl.b[m.to].toLowerCase() === P[cap[1]]; })[0];
      if (later) return { say: '**' + strip(C.san(fl, later)) + '** is possible, but not now: it is ' + (cur.pos.turn === 'w' ? 'White' : 'Black') + '’s turn first.' };
    }
    return { say: who1 + ' cannot do that now: no ' + (pn || 'piece') + ' can take a ' + cap[1] + ' here.' };
  }
  function byUci(pos, u) { var f = C.sq(u.slice(0, 2)), t = C.sq(u.slice(2, 4)); return C.legal(pos).filter(function (l) { return l.from === f && l.to === t; })[0]; }
  function pvLine(pos, pv, n) {
    var out = [];
    for (var i = 0; pv && i < pv.length && i < n; i++) { var m = byUci(pos, pv[i]); if (!m) break; out.push({ m: m, san: C.san(pos, m), before: pos }); pos = C.apply(pos, m); }
    return out;
  }
  function lineText(ms, ply) { return ms.map(function (x, i) { return ply + i & 1 && i ? x.san : moveLabel(ply + i, x.san); }).join(' '); }
  // the first reason for a move; the explainer talks to the side that moves, so for the opponent's moves the words are turned round
  function why1(pos, m, rows) {
    var my = current().side === 'black' ? 'b' : 'w', w = OL.Explain.whyMove(pos, m, pos.turn === my ? rows || null : null)[0] || '';
    if (pos.turn === my) return w;
    return w.replace(/so your opponent must/g, 'so you must').replace(/\byour\b/g, 'their').replace(/A useful improving move that keeps their position solid\./, 'A useful, solid move.');
  }
  // the lesson's own reason for a move already played (ply = its place in the game)
  function bookAt(ply) {
    var sans = (ctx.sans || []).map(strip), w = null;
    if (ctx.prev && ply === sans.length - 1) return ctx.prev;
    if (!ctx.op || ctx.startPos || !OL.Levels) return null;
    OL.Levels.levels(ctx.op).some(function (l) {
      if (l.steps.length <= ply) return false;
      for (var i = 0; i <= ply; i++) if (strip(l.steps[i].node.san) !== sans[i]) return false;
      w = { san: l.steps[ply].node.san, why: l.steps[ply].node.why }; return true;
    });
    return w;
  }
  // a move is named that nobody can play here: say why
  function cannot(text, cur, my) {
    var tok = (plainMoves(text).match(SAN) || [])[0], pos = cur.pos; if (!tok) return null;
    var flip = Object.assign({}, pos, { turn: pos.turn === 'w' ? 'b' : 'w', ep: -1 }), side = pos.turn === 'w' ? 'White' : 'Black';
    if (/[a-h][1-8]/.test(tok) || /^O/.test(tok)) {
      if (!C.inCheck(pos) && find(flip, tok)) return { text: '**' + tok + '** is possible, but not now: it is ' + side + '’s turn first.' };
      if (/^O/.test(tok)) {
        var long = tok.length > 3, row = my === 'w' ? 7 : 0, need = (long ? [1, 2, 3] : [5, 6]).filter(function (f) { return pos.b[row * 8 + f] !== '.'; }), right = (pos.castle || '').indexOf(my === 'w' ? (long ? 'Q' : 'K') : (long ? 'q' : 'k')) >= 0;
        return { text: !right ? 'You cannot castle ' + (long ? 'long' : 'here') + ': the king or that rook has already moved.' : C.inCheck(pos) && pos.turn === my ? 'You cannot castle while you are in check.' : need.length ? 'You cannot castle yet: first move the ' + need.map(function (f) { return NAMES[pos.b[row * 8 + f].toLowerCase()] + ' on ' + C.name(row * 8 + f); }).join(' and the ') + '.' : 'You cannot castle now: the king would go through or into an attacked square.' };
      }
      if (/^[KQRBN]|x/.test(tok) || /can|play|why|what if|not/i.test(text)) return { text: '**' + tok + '** is not a legal move here. Check which piece can reach that square, and ask me again.' };
    }
    return null;
  }
  // the rest of the lesson line from here
  function bookLine(n) {
    if (!ctx.op || ctx.startPos || !OL.Levels) return [];
    var sans = (ctx.sans || []).map(strip), want = ctx.next && strip(ctx.next.san), best = null;
    OL.Levels.levels(ctx.op).forEach(function (l) {
      if (l.watch || l.steps.length <= sans.length) return;
      for (var i = 0; i < sans.length; i++) if (strip(l.steps[i].node.san) !== sans[i]) return;
      if (want && strip(l.steps[sans.length].node.san) !== want) return;
      if (!best) best = l;
    });
    return best ? best.steps.slice(sans.length, sans.length + n).map(function (s) { return { san: s.node.san, why: s.node.why }; }) : [];
  }
  var TERMS = [
    [/\bfork|شوكة/, 'A fork is one piece attacking two things at the same time. The opponent can save only one of them.'],
    [/\bpin(s|ned)?\b|\bpin\b|تسمير/, 'A pin is when a piece cannot move, because a more valuable piece stands behind it on the same line.'],
    [/skewer/, 'A skewer attacks a valuable piece first. When it moves away, you take the piece behind it.'],
    [/discovered/, 'A discovered attack happens when one piece moves away and opens the line of the piece behind it.'],
    [/gambit/, 'A gambit gives a pawn (or more) in the opening, to get fast development or a strong centre for it.'],
    [/develop/, 'To develop means to bring your knights and bishops from their first squares into the game.'],
    [/(what is|what does|mean).*(centre|center)/, 'The centre is the four squares e4, d4, e5 and d5. Pieces near it reach more squares, so both sides fight for it.'],
    [/fianchetto/, 'A fianchetto puts a bishop on g2, b2, g7 or b7, after you move the knight’s pawn one step. It looks down the long diagonal.'],
    [/en passant/, 'En passant: when a pawn goes two steps and lands next to your pawn, you may take it as if it went one step. Only on the very next move.'],
    [/tempo\b/, 'A tempo is one move of time. You win a tempo when you make a useful move and your opponent must react.'],
    [/isolated/, 'An isolated pawn has no pawn of its own colour on the lines next to it, so only pieces can protect it.'],
    [/doubled/, 'Doubled pawns are two pawns of one colour on the same line. They are harder to protect.'],
    [/passed pawn/, 'A passed pawn has no enemy pawn in front of it or on the lines next to it, so it can run to become a queen.'],
    [/back.?rank/, 'A back-rank mate happens when a rook or queen checks on the last row and the king is shut in by its own pawns.'],
    [/stalemate/, 'Stalemate: the side to move has no legal move and is not in check. The game is a draw.'],
    [/zwischenzug|in-between move/, 'An in-between move is a surprise move, often a check, that you play before the move everybody expects.'],
    [/(what is|what does|mean|why|when).*castl/, 'Castling makes the king safe behind his pawns and brings the rook into the game, in one move.']
  ];
  function rate(f) {   // the best move here, and the score of the move asked about (looked at on its own if the list missed it)
    return engine().run(f.pos, 1500).then(function (r) {
      var rows = r.moves || [], has = function (x) { return x.from === f.m.from && x.to === f.m.to; };
      if (rows.some(has)) return rows;
      var after = C.apply(f.pos, f.m), uci = C.name(f.m.from) + C.name(f.m.to);
      if (!C.legal(after).length) return rows.concat([{ from: f.m.from, to: f.m.to, score: C.inCheck(after) ? 100000 : 0, reply: null, pv: [uci] }]).sort(function (a, b) { return b.score - a.score; });
      return engine().run(after, 900, { multipv: 1 }).then(function (q) {
        var x = q.moves && q.moves[0]; if (!x) return rows;
        return rows.concat([{ from: f.m.from, to: f.m.to, score: -x.score, reply: { from: x.from, to: x.to }, pv: [uci].concat(x.pv || []) }]).sort(function (a, b) { return b.score - a.score; });
      });
    });
  }
  function judge(f, book, mayTell) {
    return rate(f).then(function (rows) {
      var best = rows[0], me = rows.filter(function (x) { return x.from === f.m.from && x.to === f.m.to; })[0];
      if (!best || !me) return { text: 'I could not check that move. Try again.', exact: true };
      var san = moveLabel(f.ply, f.san), bestM = C.legal(f.pos).filter(function (l) { return l.from === best.from && l.to === best.to; })[0], bestSan = C.san(f.pos, bestM), loss = best.score - me.score;
      var after = C.apply(f.pos, f.m), rep = me.reply && C.legal(after).filter(function (l) { return l.from === me.reply.from && l.to === me.reply.to; })[0], why = why1(f.pos, f.m);
      var mine = f.pos.turn === (current().side === 'black' ? 'b' : 'w'), foe = mine ? 'Your opponent answers' : 'You answer';
      if (!book && !mine) mayTell = mayTell && loss > 35;
      var t = loss <= 35 ? '**' + san + '** is a good move too. ' + (why ? why + ' ' : '') : loss < 120 ? '**' + san + '** is playable, but not the best. ' : '**' + san + '** is a mistake. ';
      if (loss > 35 && rep) t += foe + ' **' + C.san(after, rep) + '**. ' + why1(after, rep) + ' ';
      if (loss > 900) t += (mine ? 'After that you are lost. ' : 'After that they are lost. ');
      else if (loss > 35) t += (mine ? 'You lose' : 'They lose') + ' about ' + (loss / 100).toFixed(1) + ' pawns. ';
      var b = book && book.san ? book.san : bestSan;
      if (mayTell && strip(b) !== strip(f.san) && (loss > 35 || (book && book.san))) t += (book && book.san ? (mine ? 'The lesson plays **' : 'In the lesson they play **') : 'Better is **') + b + '**' + (book && book.why ? ': ' + book.why.charAt(0).toLowerCase() + book.why.slice(1) : '.');
      var pv = pvLine(f.pos, me.pv, loss > 35 ? 6 : 5);
      return { text: t.trim(), facts: ['After ' + san + ' the best moves for both sides are: ' + lineText(pv, f.ply) + '. This line is being played on the student’s board now.'],
        show: pv.length ? { pos: f.pos, moves: pv, title: f.ply < current().moves.length ? 'What if ' + san : 'After ' + san, ply: f.ply } : null };
    });
  }
  // what the other side would do if it were their turn now
  function threats(cur, my) {
    var pos = cur.pos, mine = pos.turn === my;
    if (C.inCheck(pos)) return Promise.resolve({ text: mine ? 'You are in check. You must stop the check first: move the king, block it, or take the piece that gives it.' : 'You give check. Your opponent must stop it first.' });
    var flip = mine ? Object.assign({}, pos, { turn: pos.turn === 'w' ? 'b' : 'w', ep: -1 }) : pos;
    return engine().run(pos, 700, { multipv: 1 }).then(function (now) {
      return engine().run(flip, 900, { multipv: 1 }).then(function (r) {
        var x = r.moves && r.moves[0], n = now.moves && now.moves[0], m = x && C.legal(flip).filter(function (l) { return l.from === x.from && l.to === x.to; })[0];
        if (!m || !n) return { text: 'I see no threat right now.' };
        var gain = mine ? x.score + n.score : 0, san = C.san(flip, m), a = [{ from: C.name(m.from), to: C.name(m.to), color: 'red' }], w = why1(flip, m);
        if (!mine) return { text: 'It is your opponent’s turn. Their best move is **' + moveLabel(cur.moves.length, san) + '**. ' + w, arrows: a };
        if (gain < 110) return { text: 'There is no big threat now. Your opponent would like to play **' + san + '**. ' + w, arrows: a };
        return { text: 'Yes, watch out: your opponent wants to play **' + san + '**. ' + w + (gain > 900 ? ' If you do nothing, you lose the game.' : ' It would cost you about ' + (gain / 100).toFixed(1) + ' pawns if you do nothing.'), arrows: a };
      });
    });
  }
  function showBook(cur, from0) {
    var ply = from0 ? 0 : cur.moves.length, bl = from0 ? (ctx.sans || []).slice(0, 8).map(function (s) { return { san: s }; }) : bookLine(8);
    if (from0 && bl.length < 4) bl = bl.concat(bookLine(8 - bl.length));
    if (!bl.length) return null;
    var start = from0 ? (ctx.startPos || C.start()) : cur.pos, r = play(bl.map(function (x) { return x.san; }), start);
    if (!r.moves.length) return null;
    var n = bl.filter(function (x) { return x.why; }).slice(0, 3);
    return { text: 'Watch the board: **' + lineText(r.moves, ply) + '**. ' + (n[0] ? n[0].why : ''), facts: ['The lesson line is being played on the student’s board now: ' + lineText(r.moves, ply)].concat(n.map(function (x) { return x.san + ': ' + x.why; })),
      show: { pos: start, moves: r.moves, title: from0 ? 'From the start' : 'The lesson line', ply: ply } };
  }
  // Arabic questions say the same things: turn them into the English ones look() knows
  var ASK = [
    [/الشوكة|شوكة/, 'what is a fork'], [/الربط|التسمير|تسمير/, 'what is a pin'], [/السيخ/, 'what is a skewer'], [/المكشوف/, 'what is a discovered attack'], [/غامبيت|جامبيت/, 'what is a gambit'], [/التطوير|تطوير/, 'what does develop mean'], [/(ما هو|ما هي|شو هو|شو يعني|ما معنى|يعني شو).*الوسط/, 'what is the centre'], [/فيانكيتو/, 'what is a fianchetto'], [/الأخذ بالمرور|الاخذ بالمرور/, 'what is en passant'], [/تيمبو/, 'what is a tempo'], [/المعزول|معزول/, 'what is an isolated pawn'], [/المزدوج|مزدوج/, 'what are doubled pawns'], [/البيدق الحر/, 'what is a passed pawn'], [/الصف الأخير/, 'what is a back rank mate'], [/الخنق/, 'what is stalemate']
  ].map(function (x) { return [x[0], x[1], true]; }).concat([
    [/تلميح|ساعدني|ساعدوني|عالق|علقت/, 'give me a hint'],
    [/(الجواب|الحل|الإجابة|الاجابة)|(أرني|ارني|ورجيني|فرجيني|ما هي|شو) (هي )?النقلة( |$|؟)/, 'show me the answer'],
    [/أبسط|ابسط|أسهل|اسهل|لم أفهم|لم افهم|ما فهمت|مش فاهم|مو فاهم|اشرح|إشرح/, 'explain'],
    [/تهديد|يهدد|بهدد|خطر|(ماذا|شو|ايش|إيش) (يريد|بدو|بده|يخطط)/, 'what are the threats'],
    [/من الأفضل|من الافضل|من أفضل|(مين|من) (أحسن|احسن|الأحسن|الاحسن|يفوز|عم يفوز|رابح)|التقييم|(أفضل|افضل|أحسن|احسن) (نقلة|حركة)|هل (أنا )?(أفوز|أخسر)|كيف وضعي/, 'who is better'],
    [/(أرني|ارني|ورجيني|فرجيني|وريني|شغل|العب).*(الخط|الرقعة|البداية|الافتتاح)|^\s*(نعم|اه|أه|أيوه|ايوه|تمام|أكمل|كمل)/, 'show me the line'],
    [/(ماذا|شو|ايش|إيش) (يأتي|ياتي|بعد|بيجي)|بعدها|بعدين|التالي|الجاي|(ماذا|شو) سيلعب/, 'what comes next'],
    [/خطة|الخطه|فكرة|الفكرة|هدف|ماذا (أفعل|افعل|ألعب|العب)|شو (أعمل|اعمل|بعمل|بلعب|العب)/, 'what is the plan'],
    [/لماذا|ليش|ليه|ما سبب|شو سبب/, 'why did they play that']
  ]);
  function fromArabic(text) {
    if (!AR.test(text)) return text;
    var t = text.replace(/[\u064B-\u0652\u0640\u2066\u2069]/g, '').replace(/(?:ال|بال|لل)?(ملك|وزير|قلعة|رخ|فيل|حصان|بيدق)\s+(?:إلى|الى|على|ع|لـ?|يأخذ|ياخذ)\s*(?:على\s*)?([a-h][1-8])/g, function (_, p, s) { return ' ' + { ملك: 'K', وزير: 'Q', قلعة: 'R', رخ: 'R', فيل: 'B', حصان: 'N', بيدق: '' }[p] + s + ' '; });
    var moves = (t.match(SAN) || []).join(' ') || (/تبييت|أبيت|ابيت|بيت الملك/.test(t) && !/(ما هو|ما هي|لماذا|شو هو|شو يعني) التبييت/.test(t) ? 'O-O' : '');
    if (/(ما هو|ما هي|شو هو|شو يعني|ما فائدة) التبييت/.test(t)) return 'what does castling mean';
    if (moves) return (/(لماذا|ليش|ليه) (لعب|لعبوا|لعبت|النقلة)/.test(t) ? 'why ' : /(ليس|ليست|لا|مش|مو|ما)( |$)|لو |بدل|هل |أستطيع|بقدر|فيني|ممكن/.test(t) ? 'why not ' : /لماذا|ليش|ليه/.test(t) ? 'why ' : 'what if ') + moves;
    var hit = ASK.filter(function (x) { return x[0].test(t) && (!x[2] || /ما هو|ما هي|ما ال|شو|يعني|معنى|اشرح|إشرح/.test(t)); })[0];
    return hit ? hit[1] : text;
  }
  // the checked answer in Arabic (the texts come with the Arabic site; an Arabic question on the English site loads them)
  function arabicOf(text) { return OL.I18n.load().then(function (ok) { return ok ? OL.I18n.t(text) : text; }); }
  function look(text) {
    text = fromArabic(text);
    var c = ctx, cur = current(), q = plainMoves(text).toLowerCase(), n = c.next, my = cur.side === 'black' ? 'b' : 'w', turn = cur.pos.turn, ply = cur.moves.length, hunt = c.mode === 'punish' && /must find/.test(c.note || ''), secret = !!(c.hidden && n) || hunt;
    var arrow = function (san, color) { var m = find(cur.pos, strip(san)); return m ? [{ from: C.name(m.from), to: C.name(m.to), color: color || 'green' }] : null; };
    if (hunt && !n && /hint|stuck|help me|تلميح|ساعدني|answer|best move|what should|better|who/.test(q)) return engine().run(cur.pos, 1200, { multipv: 1 }).then(function (r) {
      var b = r.moves[0], open = /answer|best move/.test(q), m = C.legal(cur.pos).filter(function (l) { return l.from === b.from && l.to === b.to; })[0], san = C.san(cur.pos, m);
      if (open) return { text: 'The move is **' + moveLabel(ply, san) + '**. ' + why1(cur.pos, m), arrows: [{ from: C.name(m.from), to: C.name(m.to), color: 'green' }], open: true };
      var used = history.slice(mark).filter(function (t) { return t.role === 'user' && /hint|تلميح|ساعدني/i.test((t.q || '') + t.content); }).length, piece = NAMES[cur.pos.b[m.from].toLowerCase()];
      return { text: used > 1 ? 'Move your ' + piece + ' on ' + C.name(m.from) + ' to ' + C.name(m.to) + '.' : 'Look at your ' + piece + ' on ' + C.name(m.from) + '. What can it attack or take?', exact: true };
    });
    if (/hint|stuck|help me|تلميح|ساعدني/.test(q) && secret) {
      var legal = find(cur.pos, strip(n.san)), used = history.slice(mark).filter(function (t) { return t.role === 'user' && /hint|تلميح|ساعدني/i.test((t.q || '') + t.content); }).length;
      if (!legal) return { text: 'Look at checks, captures and threats.', exact: true };
      var piece = NAMES[cur.pos.b[legal.from].toLowerCase()];
      return used > 1 ? { text: 'Move your ' + piece + ' to ' + C.name(legal.to) + '.', exact: true } : { text: 'Look at your ' + piece + ' on ' + C.name(legal.from) + '. Where does it go?', exact: true };
    }
    if (/show (me )?the (answer|move)|what is the (answer|best move)|tell me the (answer|move)|give me the answer|شو الجواب|الحل/.test(q) && n) return { text: 'The move is **' + n.san + '**. ' + (n.why || ''), arrows: arrow(n.san), open: true };
    if (/look for/.test(q) && c.look) return { text: c.look, exact: true };
    if (/why does (this|it) work/.test(q) && c.idea) return { text: c.idea };
    var term = TERMS.filter(function (t) { return t[0].test(q); })[0];
    if (term && /what|mean|explain|why do|شو|يعني|ما هو|ما هي/.test(q)) return { text: term[1] };
    var f = findMove(text, cur);
    if (f && secret && n && f.ply === ply && strip(f.san) === strip(n.san)) return { text: 'Try it on the board and see.', exact: true };
    if (f) {
      var same = function (x) { return x && strip(x.san) === strip(f.san); };
      if (!/why not|instead|what if|what about|can i|could i|is .* (good|bad|ok)|ليش مش|لو /.test(q)) {
        if (same(n) && f.ply === ply) return { text: '**' + moveLabel(f.ply, f.san) + '**: ' + n.why, arrows: arrow(n.san) };
        for (var bp = ply - 1; bp >= 0; bp--) if (strip(cur.moves[bp].san) === strip(f.san)) { var bk = bookAt(bp); if (bk && bk.why) return { text: '**' + moveLabel(bp, bk.san) + '**: ' + bk.why }; break; }
      }
      return judge(f, f.ply === ply ? (secret ? null : n) : bookAt(f.ply), !secret || f.ply < ply);
    }
    var g = guess(text, cur, my), take = function (m) { var x = { m: m, san: C.san(g.pos, m), pos: g.pos, ply: g.ply }; return n && secret && g.ply === ply && strip(x.san) === strip(n.san) ? { text: 'Try it on the board and see.', exact: true } : judge(x, g.ply === ply ? (secret ? null : n) : bookAt(g.ply), !secret || g.ply < ply); };
    if (g && g.say) return { text: g.say };
    if (g) return g.list.length === 1 ? take(g.list[0]) : engine().run(g.pos, 1200).then(function (r) { var b = (r.moves || []).map(function (x) { return g.list.filter(function (m) { return m.from === x.from && m.to === x.to; })[0]; }).filter(Boolean)[0]; return take(b || g.list[0]); });
    var no = cannot(text, cur, my); if (no) return no;
    if (/threat|danger|attack(ing|s)? me|scared|\bsafe\b|what (does|do|is|are) (he|she|they|black|white|my opponent) (want|up to|trying|threaten)|تهديد|خطر|شو بدو|شو بده/.test(q)) return threats(cur, my);
    var show = /\bshow\b|play it|play the line|main line|continue|from the start|first moves|^\s*(yes|yeah|ok|okay|sure|please)\b|ورجيني|فرجيني|وريني|^\s*(نعم|اه|أه|تمام)/.test(q);
    if (show && !secret && !/threat/.test(q)) { var sb = showBook(cur, /start|first moves|beginning|البداية/.test(q) || !bookLine(1).length); if (sb) return sb; }
    if (/\bplan|idea|goal|what now|what am i trying|what (do|should) i (do|play)|خطة|شو (بلعب|اعمل|أعمل)/.test(q)) {
      if (c.look && c.hidden) return { text: c.look, exact: true };
      if (cur.op) return { text: cur.op.intro + (n && !c.hidden && n.mine ? ' Your next step is **' + moveLabel(ply, n.san) + '**: ' + n.why : ''), arrows: n && !c.hidden && n.mine ? arrow(n.san) : null };
      if (c.idea) return { text: c.idea };
    }
    if (/next|answer me|will (he|they|she|white|black)|reply|بعدين|الجاي/.test(q) && n && !c.hidden) return { text: (n.mine ? 'You play **' : (turn === 'w' ? 'White' : 'Black') + ' usually plays **') + moveLabel(ply, n.san) + '**. ' + (n.why || ''), arrows: arrow(n.san, n.mine ? 'green' : 'blue') };
    if (/understand|confus|explain|again|مش فاهم|ما فهمت|اشرح/.test(q) && !secret && (c.prev || n)) return { text: (c.prev && c.prev.why ? '**' + moveLabel(ply - 1, c.prev.san) + '**: ' + c.prev.why + ' ' : '') + (n && n.why ? (n.mine ? 'Now you play' : 'Now they play') + ' **' + moveLabel(ply, n.san) + '**: ' + n.why : ''), arrows: n ? arrow(n.san, n.mine ? 'green' : 'blue') : null };
    if (/why|ليش|لماذا/.test(q) && c.prev && c.prev.why && !/not/.test(q)) return { text: '**' + moveLabel(ply - 1, c.prev.san) + '**: ' + c.prev.why };
    if (!C.legal(cur.pos).length) return { text: C.inCheck(cur.pos) ? 'It is checkmate. The game is over.' : 'No legal moves: it is a draw.', exact: true };
    var evalQ = !/every game|all my games|always|all the time/.test(q) && /better|winning|losing|who('s| is) (ahead|better|winning)|score|eval|good for (me|him|white|black)|in trouble|am i (ok|fine|good|lost)|best move|strong player|مين (أحسن|احسن)|أحسن نقلة/.test(q);
    if (secret && evalQ) return { text: 'Find the move first, then I tell you. Do you want a hint? Ask me for one.', exact: true };
    if (!c.hidden && !secret && evalQ) return engine().run(cur.pos, 1200, { multipv: 1 }).then(function (r) {
      var b = r.moves[0], m = C.legal(cur.pos).filter(function (l) { return l.from === b.from && l.to === b.to; })[0], sc = turn === my ? b.score : -b.score, w = words(sc), san = C.san(cur.pos, m);
      var t = w.charAt(0).toUpperCase() + w.slice(1) + '. ' + (turn === my ? 'The best move now is **' : 'Their best move now is **') + moveLabel(ply, san) + '**. ' + why1(cur.pos, m, r.moves);
      return { text: t, arrows: evalQ ? [{ from: C.name(m.from), to: C.name(m.to), color: turn === my ? 'green' : 'red' }] : null, loose: !evalQ };
    });
    return { text: 'I can answer questions about moves. Write a move, like “why not Nc3?”, and I check it with Stockfish. Or ask “what is the plan?”, “what are the threats?”, “show me the line” or “who is better?”.', loose: true };
  }
  function localAnswer(text) { return Promise.resolve(look(text)).then(function (a) { return a.text; }); }

  // ---------- The free AI on this computer (js/brain.js) ----------
  // A checked answer is shown word for word. The AI does what code cannot: it understands free questions, says an answer
  // again in simpler words or in Arabic, and makes small talk. It is never asked to judge a position.
  var AR = /[\u0600-\u06FF]/, MOVES = /O-O-O|O-O|[KQRBN][a-h]?[1-8]?x?[a-h][1-8]|[a-h]x[a-h][1-8]/g, told = null;
  var EASY = /like i.?(a)?m (a |an )?(\d+|five|six|seven|eight|nine|ten|kid|child|baby|beginner|new|stupid|dumb)|for (a )?(kid|child|beginner)|\beasier\b|\bsimpl(er|y|e words)\b|\btoo (hard|long|complicated)|\bshorter\b|بشكل ابسط|ببساطة|أبسط|ابسط|أسهل|اسهل/i;
  function brain() { return !sample && OL.Brain ? OL.Brain : null; }
  function talking() { var b = brain(); return !!(b && b.state.state === 'ready'); }
  function run(messages, onText, max, warm) { return brain().chat(messages, onText && function (p) { var t = tidy(p); if (t) onText(t); }, { max: max, temperature: warm || 0 }).then(function (r) { return tidy(r.text); }); }
  function tidy(s) { return String(s || '').replace(/<think>[\s\S]*?(<\/think>|$)/g, '').replace(/^\s*#+\s*/gm, '').replace(/^\s*[-*•]\s+/gm, '').trim(); }
  var KINDS = 'You sort a chess student\'s messages. Reply with one label only.\n' +
    'PLAN = what is my goal, what am I trying to do in this opening\nTHREAT = danger, what does the opponent want, is my piece safe\nWHO = who is better, is a side in trouble, is my position ok\n' +
    'LINE = play or show the next moves on the board\nLAST = why the last move was played, what is the point of it\nNEXT = what to play now, what comes next, what would a strong player do\n' +
    'SIMPLE = did not understand, wants an easier explanation\nTALK = greeting, feelings, thanks, or a question not about this board';
  var KIND_EX = [['what is my goal here?', 'PLAN'], ['what is he up to', 'THREAT'], ['is my queen safe', 'THREAT'], ['what is he cooking', 'THREAT'], ['what is the story with that knight', 'LAST'], ['did I mess up?', 'WHO'], ['let me see it on the board', 'LINE'], ['what was that move for', 'LAST'], ['so what now', 'NEXT'], ['I am lost, too complicated', 'SIMPLE'], ['good morning!', 'TALK'], ['I lose all the time', 'TALK'], ['how can I get better at chess', 'TALK'], ['who invented this', 'TALK'], ['شو بدو الخصم', 'THREAT']];
  function kind(text) {
    var m = [{ role: 'system', content: KINDS }];
    KIND_EX.forEach(function (e) { m.push({ role: 'user', content: e[0] }, { role: 'assistant', content: e[1] }); });
    return run(m.concat([{ role: 'user', content: text.slice(0, 300) }]), null, 6).then(function (t) { return (t.match(/PLAN|THREAT|WHO|LINE|LAST|NEXT|SIMPLE|TALK/) || ['TALK'])[0]; });
  }
  function again() {   // what "I did not understand" is about: the last checked answer, or else the last move
    if (told) return Promise.resolve({ text: told });
    return Promise.resolve(look('explain'));
  }
  function understand(text) {
    return kind(text).then(function (k) {
      speak.kind = k;
      if (k === 'TALK') return { talk: true };
      if (k === 'SIMPLE') return again().then(function (a) { return { text: a.text, easy: true }; });
      var c = ctx, ask = { PLAN: 'what is the plan', THREAT: 'what are the threats', WHO: 'who is better', LINE: 'show me the line', LAST: 'why did they play that', NEXT: c.hidden ? 'give me a hint' : c.next ? 'what comes next' : 'what is the best move' }[k];
      if (k === 'WHO' && c.hidden) ask = 'what is the plan';
      return Promise.resolve(look(ask));
    });
  }
  // the AI may use only the moves of the checked answer, and must keep its verdict
  function faithful(out, src, arabic) {
    var ok = {}; (src.match(MOVES) || []).forEach(function (m) { ok[m.replace('x', '')] = 1; });
    if ((out.match(MOVES) || []).some(function (m) { return !ok[m.replace('x', '')]; })) return false;
    if (out.length < Math.min(40, src.length * .3)) return false;
    if (arabic) return AR.test(out);
    return (!/is a mistake/.test(src) || /mistake|bad|lose|wrong|not (a )?good/i.test(out)) && (!/about equal/.test(src) || /equal|even|same|balanced/i.test(out)) && (!/cannot|not now|not a legal/.test(src) || /can.?t|cannot|not|n.t\b/i.test(out));
  }
  function rewrite(src, arabic, easy) {
    var sys = arabic ? 'Translate the chess coach\'s answer into simple, natural Arabic for a student' + (easy ? ', with very easy words, in 2 to 4 short sentences' : '. Translate every sentence') + '. Add nothing. Keep chess moves and squares in Latin letters, like **Nf3** and e5. Chess words: king ملك, queen وزير, rook قلعة, bishop فيل, knight حصان, pawn بيدق, check كش, castle تبييت, opening افتتاحية. Write only the translation.'
      : 'Say the chess coach\'s answer again for a 10 year old child, in 2 to 4 very short sentences with easy words. Keep the moves, and keep what is good and what is bad. Add no new move and no new fact. Write only the new answer.';
    return run([{ role: 'system', content: sys }, { role: 'user', content: src }], function (t) { paintLog(t); }, 320).then(function (out) { speak.last = { src: src, out: out, kept: faithful(out, src, arabic) }; return speak.last.kept ? out : src; });
  }
  function chatter(text) {
    var who = me(), cur = current(), past = history.slice(0, -1).slice(-4).map(function (t) { return { role: t.role, content: t.content.slice(0, 300) }; });
    while (past.length && past[0].role !== 'user') past.shift();
    var sys = (who.persona || '') + ' You are a chess coach on a website where people learn chess openings. The student learns this now: ' + cur.opName + '. ' + (cur.op ? 'About it: ' + cur.op.intro + ' ' : '') +
      'Answer the message in 1 to 3 short, simple sentences. You may use general chess knowledge, but say nothing about the position on the board and name no moves. If you are not sure about a fact, say that you are not sure. If the message is not about chess, answer kindly that you only know chess. ' + (AR.test(text) || OL.I18n.on || who.id === 'karim' ? 'Answer in simple Arabic.' : 'Answer in the language of the message.');
    return run([{ role: 'system', content: sys }].concat(past, [{ role: 'user', content: text }]), function (t) { paintLog(t); }, 160, 0.3).then(function (out) {
      speak.last = { out: out, kept: !!out && !out.match(MOVES) };
      return speak.last.kept ? out : AR.test(text) || OL.I18n.on ? arabicOf(HERE) : HERE;
    });
  }
  var HERE = 'I am here for this opening. Ask me about a move, the plan, the threats, or who is better.';
  // From the question and what look() found, to the words the student reads. Gives { text, show, arrows }.
  function speak(text, a) {
    var plain = text.replace(SAN, ''), arabic = AR.test(text) || OL.I18n.on || (me().id === 'karim' && !/[a-z]{3}/i.test(plain)), easy = EASY.test(text);
    speak.last = speak.kind = null;
    var first = !a.loose ? Promise.resolve(a) : easy && told ? again() : understand(text);
    return first.then(function (b) {
      if (b.talk) return chatter(text).then(function (t) { return { text: t }; });
      if (b.loose) b = { text: b.text };
      if (!b.exact && !b.loose) told = b.text;
      if (!arabic && !easy && !b.easy) return b;
      paint(b);
      var hard = easy || b.easy, done = function (t) { return { text: t, show: b.show, arrows: b.arrows, painted: true }; };
      if (arabic && !hard) return arabicOf(b.text).then(function (t) { return AR.test(t) ? t : rewrite(b.text, true, false); }).then(done);   // our own Arabic first, the AI only for a text we do not have
      return rewrite(b.text, arabic, hard).then(done);
    }).catch(function () { return a; });
  }
  function paint(a) {
    if (a.show) startDemo(a.show.pos, a.show.moves, a.show.title, a.show.ply, true);   // on a phone the page stays at the answer; Replay goes to the board
    if (a.arrows) tools()[2].execute({ arrows: a.arrows });
  }

  // ---------- The docked panel: the coach lives in the view's own side panel, next to the board ----------
  function narrow() { return window.matchMedia('(max-width: 960px)').matches; }
  // the end of the chat, but never past the question you asked last: you read an answer from its first word
  function scrollEnd() {
    var asked = els.log.querySelectorAll('.cc-msg.me'), q = asked[asked.length - 1];
    if (narrow()) { if (q) q.scrollIntoView({ block: 'start' }); return; }
    var sc = els.scroll, end = sc.scrollHeight - sc.clientHeight;
    sc.scrollTop = q ? Math.min(end, sc.scrollTop + q.getBoundingClientRect().top - sc.getBoundingClientRect().top - 8) : end;
  }
  // On a short panel the chat takes the room of the lesson while you talk (see .tk-chat in the styles).
  // It gives the room back when you close it, or when something new happens on the board.
  function openChat(on) {
    if (!els.panel) return;
    var was = els.panel.classList.contains('tk-chat');
    on = !!(on && (history.length || busy));
    if (was === on) return;
    els.panel.classList.toggle('tk-chat', on);
    paintHead();
    if (on) scrollEnd(); else if (!narrow()) els.scroll.scrollTop = 0;
  }
  function news() { if (!busy && !(els.input && els.input.value.trim())) openChat(false); }
  function sizePanel() {
    if (!els.panel || !els.panel.isConnected) return;
    var pb = els.playBoard.getBoundingClientRect().height;
    els.panel.closest('.play').style.setProperty('--cc-dock-h', els.dock.offsetHeight + 'px');
    // phones and tablets: the page scrolls and the question box stays pinned to the bottom of the screen
    els.panel.style.height = '';
  }
  function dock() {
    var play = board.el.closest('.play'), panel = play && play.querySelector('.panel'), pb = play && play.querySelector('.play-board');
    if (!panel || !pb) return false;
    if (panel._cc) { els = panel._cc; return true; }
    play.classList.add('cc-docked');
    var scroll = document.createElement('div');
    scroll.className = 'cc-scroll';
    while (panel.firstChild) scroll.appendChild(panel.firstChild);
    var thread = document.createElement('section');
    thread.className = 'cc-thread'; thread.setAttribute('aria-label', 'Chat with the coach');
    thread.innerHTML = '<div class="cc-thread-head"><strong class="cc-who">Your coach</strong><button type="button" class="cc-new">Clear chat</button></div><div class="cc-log" aria-live="polite"></div><div class="cc-brain" role="status" hidden></div>';
    scroll.appendChild(thread);
    var dk = document.createElement('div');
    dk.className = 'cc-dock';
    var uid = 'cc-in-' + Math.random().toString(36).slice(2, 7);
    dk.innerHTML = '<div class="cc-demo" hidden></div><div class="cc-chips" role="group" aria-label="Quick questions"></div>' +
      '<form class="cc-form"><label class="visually-hidden" for="' + uid + '">Ask the coach</label><textarea id="' + uid + '" rows="1" placeholder="Ask why about any move…"></textarea><button type="submit" class="cc-send" aria-label="Send"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button></form>' +
      '';
    var bar2 = document.createElement('div');
    bar2.className = 'cc-bar';
    bar2.innerHTML = '<strong></strong><button type="button" class="cc-new">Clear chat</button><button type="button" class="cc-close">Close chat</button>';
    panel.appendChild(bar2); panel.appendChild(scroll); panel.appendChild(dk);
    var banner = document.createElement('div');
    banner.className = 'cc-banner'; banner.hidden = true;
    banner.innerHTML = '<span></span><button type="button">Back to my position</button>';
    pb.insertBefore(banner, pb.firstChild);
    var frame = pb.querySelector('.board-frame'), bar = document.createElement('div');
    bar.className = 'cc-eval'; bar.setAttribute('role', 'img'); bar.hidden = true;
    bar.innerHTML = '<i></i><b></b>';
    if (frame) frame.appendChild(bar);
    els = { head: thread.querySelector('.cc-who'), panel: panel, playBoard: pb, scroll: scroll, dock: dk, log: thread.querySelector('.cc-log'), clear: thread.querySelector('.cc-new'), clear2: bar2.querySelector('.cc-new'), barName: bar2.querySelector('strong'), chips: dk.querySelector('.cc-chips'), demo: dk.querySelector('.cc-demo'), brain: thread.querySelector('.cc-brain'),
      input: dk.querySelector('textarea'), send: dk.querySelector('.cc-send'), banner: banner, bannerText: banner.querySelector('span'), evalBar: frame ? bar : null };
    panel._cc = els;
    var form = dk.querySelector('form');
    els.clear.onclick = els.clear2.onclick = function () { if (abort) abort.abort(); if (brain()) brain().halt(); history = []; mark = 0; stopDemo(); paintLog(); paintHead(); };
    form.onsubmit = function (e) { e.preventDefault(); var v = els.input.value; els.input.value = ''; els.input.style.height = ''; ask(v); };
    els.input.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
    els.input.addEventListener('input', function () { var t = els.input; t.style.height = ''; t.style.height = Math.min(120, t.scrollHeight + 2) + 'px'; });
    els.chips.addEventListener('click', function (e) { var b = e.target.closest('.cc-chip'); if (b && b.classList.contains('cc-open')) openChat(true); else if (b) ask(b.dataset.q); });
    els.input.addEventListener('focus', function () { openChat(true); if (brain()) brain().wake(); });
    els.brain.addEventListener('click', function (e) {
      var b = e.target.closest('[data-b]'), B = brain(); if (!b || !B) return;
      if (b.dataset.b === 'get') B.start();
      if (b.dataset.b === 'stop') B.stop();
      if (b.dataset.b === 'later') { later = true; try { sessionStorage.setItem('tempo.brain.later', '1'); } catch (x) {} paintBrain(); }
    });
    bar2.querySelector('.cc-close').onclick = function () { els.input.blur(); openChat(false); };
    banner.querySelector('button').onclick = function () { stopDemo(); };
    els.demo.addEventListener('click', function (e) {
      if (!demo) return;
      var j = e.target.closest('[data-j]'), b = e.target.closest('[data-d]');
      if (!j && !b) return;
      clearTimeout(demo.timer);
      if (j) { demo.i = +j.dataset.j; return paintDemo(); }
      var d = b.dataset.d;
      if (d === 'prev') demo.i = Math.max(0, demo.i - 1);
      if (d === 'next') demo.i = Math.min(demo.frames.length - 1, demo.i + 1);
      if (d === 'replay') { var fr = demo.frames, t = demo.title, p0 = demo.ply0, ar = demo.arrows; startDemo(fr[0].pos, fr.slice(1).map(function (f, k) { return { m: f.last, san: f.san, before: fr[k].pos }; }), t, p0); demo.arrows = ar; return; }
      paintDemo();
    });
    // the view's sticky buttons move to a footer at the very bottom of the panel, under the chat, so they never cover the text
    var foot = document.createElement('div');
    foot.className = 'cc-foot'; foot.hidden = true; panel.appendChild(foot);
    var src = null;
    function moveBars(recs) {
      if (src && recs && recs.some(function (r) { return r.target === src || !src.isConnected; })) { foot.replaceChildren(); src = null; }
      var bar = scroll.querySelector('.actionbar.sticky');
      if (bar) { src = bar.parentElement; foot.replaceChildren(bar); mo.takeRecords(); }   // our own move is not a re-render
      foot.hidden = !foot.firstElementChild;
    }
    var mo = new MutationObserver(moveBars); mo.observe(scroll, { childList: true, subtree: true });
    if (OL.Talk) OL.Talk.dress(panel, scroll, board);
    moveBars();
    if (window.ResizeObserver) { var ro = new ResizeObserver(sizePanel); ro.observe(pb); ro.observe(dk); }
    sizePanel();
    paintLog(); paintHead();
    return true;
  }
  function visible() {
    var on = !!(ready && ctx && board && ctx.board === board && board.el && board.el.isConnected);
    if (!on) { stopDemo(true); return; }
    if (!dock()) return;
    paintEval();
    if (board._real) evalPos(demo ? demo.frames[demo.i].pos : board._real.pos);
  }
  // Every board the site makes comes through here, so the coach always knows the board on screen.
  function attach(b) {
    if (b._origSet) return;
    var orig = b.set.bind(b), flip = b.flip.bind(b);
    b._origSet = function (pos, opts) { orig(pos, opts); if (board === b && ready) evalPos(pos); };
    b.set = function (pos, opts) {
      var moved = !b._real || b._real.pos !== pos;
      b._real = { pos: pos, opts: opts };
      if (demo && board === b) return;
      b._origSet(pos, opts);
      if (moved && board === b && els.scroll && els.panel && els.panel.isConnected && !busy && !narrow() && document.activeElement !== els.input) els.scroll.scrollTop = 0;
    };
    b.flip = function (f) { flip(f); if (board === b) paintEval(); };
    if (board !== b) { stopDemo(true); board = b; ctx = null; EV.pos = null; EV.score = null; }
    dock();
    setTimeout(visible, 0);
  }
  window.addEventListener('resize', function () { sizePanel(); });
  document.addEventListener('coachchange', function () { if (els.log && els.log.isConnected) paintLog(); });

  // Claude is only there in the claude.ai copy of the site.
  if (window.claude && typeof window.claude.use === 'function') {
    OL.inClaude = true;
    window.claude.use('sample').then(function (s) {
      if (!s) return;
      sample = s; E = null;
      document.documentElement.classList.add('cc-ready');
      if (els.chips) { paintLog(); paintHead(); }
      visible();
    }).catch(function () {});
  }

  return { _look: look, _speak: speak, _kind: kind, attach: attach, context: context, ask: ask, news: news, _play: play, _fen: fen, _describe: function () { var c = current(); return c ? describe(c) : null; }, _tools: tools,
    _local: localAnswer, _test: function (s) { sample = s; ready = true; visible(); } };
})();
