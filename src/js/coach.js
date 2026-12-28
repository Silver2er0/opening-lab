/* Tempo coach: a chess teacher you can talk to while you practise.
   It runs on Claude through the page's "sample" capability (the claude.ai copy of the site uses the viewer's own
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
    if (key !== context.key) { context.key = key; mark = history.length; }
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
  function rules() { var p = me().persona; return RULES + (p ? '\nYour character: ' + p + ' Stay in character, but never let it make you less correct.' : ''); }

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
  function startDemo(pos, moves, title, ply0) {
    stopDemo(true);
    demo = { frames: [{ pos: pos, last: null }].concat(moves.map(function (m) { return { pos: C.apply(m.before, m.m), last: m.m, san: m.san }; })), i: 0, title: title, ply0: ply0, arrows: [], timer: null };
    paintDemo();
    if (els.banner && narrow()) setTimeout(function () { if (demo && els.banner) els.banner.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 60);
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
  function aiMsg(html, live) { return '<div class="cc-row">' + ava() + '<div class="cc-msg ai' + (live ? ' live' : '') + '" dir="auto"><p>' + html + '</p></div></div>'; }
  function paintLog(streaming) {
    if (!els.log) return;
    var h = history.map(function (t) { return t.role === 'user' ? '<div class="cc-msg me"><p>' + esc(t.content) + '</p></div>' : aiMsg(md(t.content)); }).join('');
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
  function chips() {
    var c = ctx || {}, list = [], asked = history.slice(mark).filter(function (t) { return t.role === 'user'; }).map(function (t) { return t.content; });
    if (c.next && c.hidden) {
      list.push(c.look ? 'What do I look for?' : 'What is the plan?');
      if (c.prev) list.push('Why did they play ' + c.prev.san + '?');
      if (sample) list.push(asked.some(function (t) { return /hint/i.test(t); }) ? 'Another hint' : 'Give me a hint', 'Show the answer');
      return list.filter(function (t) { return asked.indexOf(t) < 0 || t === 'Another hint'; });
    }
    if (c.look) return ['Why does this work?', 'Who is better now?'].filter(function (t) { return asked.indexOf(t) < 0; });
    if (c.next && c.next.mine) list.push('Why is ' + c.next.san + ' the move here?');
    list.push('What is the plan?');
    if (c.next && !c.next.mine) list.push('What comes next?');
    if (!c.next) list.push('Who is better here?');
    list.push('Why not another move?');
    if (c.prev && sample) list.push('Why did they play ' + c.prev.san + '?');
    if (sample) list.push('What are the threats?');
    return list.filter(function (t) { return asked.indexOf(t) < 0 || /^Why not/.test(t); }).slice(0, 4);
  }
  function paintHead() {
    if (!els.chips) return;
    els.chips.innerHTML = (history.length ? '<button type="button" class="cc-chip cc-open"><span>Read the chat</span></button>' : '') + chips().map(function (t) { return '<button type="button" class="cc-chip' + (t === 'Show the answer' ? ' quiet' : '') + '"><span>' + esc(t) + '</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>'; }).join('');
  }
  function ask(text) {
    text = String(text || '').trim();
    if (!text || busy) return;
    if (/^why not another move\?$/i.test(text)) { els.input.value = 'Why not '; els.input.focus(); return; }
    if (sample && /^another hint$/i.test(text)) text = 'Give me another hint, a bit more direct, but still not the answer.';
    if (sample && /^show the answer$/i.test(text)) text = 'Show me the answer, please, and explain it.';
    var cur = current();
    if (cur && !sample) {
      busy = true; els.send.disabled = true; history.push({ role: 'user', content: text }); openChat(true); paintLog(''); paintHead();
      var here = ctx;
      Promise.resolve().then(function () { return localAnswer(text); }).catch(function () { return 'I could not check that. Try again.'; }).then(function (a) {
        busy = false; if (els.send) els.send.disabled = false;
        if (history.length) history.push({ role: 'assistant', content: a });
        paintLog(); paintHead();
      });
      return;
    }
    if (!cur) { history.push({ role: 'user', content: text }, { role: 'assistant', content: 'Open a lesson, a quiz or any board first, and then ask me about the position.' }); paintLog(); return; }
    stopDemo();
    busy = true; els.send.disabled = true;
    history.push({ role: 'user', content: text, situation: '' });
    var me = history[history.length - 1];
    openChat(true); paintLog(''); paintHead();
    describe(cur).then(function (situation) { me.situation = situation; send(); }, function () { send(); });
  }
  function send() {
    var turns = history.slice(-12), input = turns.map(function (t, i) {
      if (t.role === 'assistant') return { role: 'assistant', content: t.content };
      var last = i === turns.length - 1;
      return { role: 'user', content: (i === 0 ? rules() + '\n\n' : '') + (last ? 'The board now:\n' + t.situation + '\nThe student asks: ' : '') + t.content };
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

  // ---------- Answers without Claude: the lesson's own notes, and Stockfish for any other move ----------
  function words(score) {   // from the student's side
    if (score > 90000) return 'you have a forced mate';
    if (score < -90000) return 'you get mated';
    var p = Math.abs(score) / 100;
    return p < 0.35 ? 'the game is about equal' : (score > 0 ? 'you are ' : 'your opponent is ') + (p < 1 ? 'a little better' : p < 2.5 ? 'clearly better' : 'winning');
  }
  // the first move written in the question that is legal in one of the positions we can look at
  function findMove(text, spots) {
    var toks = String(text).replace(/0-0-0/g, 'O-O-O').replace(/0-0/g, 'O-O').match(/O-O-O|O-O|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?/g) || [];
    for (var i = 0; i < toks.length; i++) for (var j = 0; j < spots.length; j++) {
      var hit = C.legal(spots[j].pos).filter(function (m) { return strip(C.san(spots[j].pos, m)).toLowerCase() === toks[i].toLowerCase(); })[0];
      if (hit) return { m: hit, san: C.san(spots[j].pos, hit), pos: spots[j].pos, ply: spots[j].ply };
    }
    return null;
  }
  function judge(f, book) {
    return engine().run(f.pos, 1500).then(function (r) {
      var rows = r.moves || [], best = rows[0], me = rows.filter(function (x) { return x.from === f.m.from && x.to === f.m.to; })[0];
      if (!best || !me) return 'I could not check that move. Try again.';
      var san = moveLabel(f.ply, f.san), bestSan = C.san(f.pos, C.legal(f.pos).filter(function (l) { return l.from === best.from && l.to === best.to; })[0]), loss = best.score - me.score;
      var after = C.apply(f.pos, f.m), rep = me.reply && C.legal(after).filter(function (l) { return l.from === me.reply.from && l.to === me.reply.to; })[0], why = OL.Explain.whyMove(f.pos, f.m, null)[0];
      var t = loss <= 35 ? '**' + san + '** is a good move too. ' + (why ? why + ' ' : '') : loss < 120 ? '**' + san + '** is playable, but not the best. ' : '**' + san + '** is a mistake. ';
      if (loss > 35 && rep) t += 'Your opponent answers **' + C.san(after, rep) + '**. ' + (OL.Explain.whyMove(after, rep, null)[0] || '') + ' ';
      if (loss > 35) t += 'You lose about ' + (Math.min(loss, 2000) / 100).toFixed(1) + ' pawns. ';
      var b = book && book.san ? book.san : bestSan;
      if (strip(b) !== strip(f.san)) t += (book && book.san ? 'The lesson plays **' : 'Better is **') + b + '**' + (book && book.why ? ': ' + book.why.charAt(0).toLowerCase() + book.why.slice(1) : '.');
      return t;
    });
  }
  function localAnswer(text) {
    var c = ctx, cur = current(), q = text.toLowerCase(), n = c.next, my = cur.side === 'black' ? 'b' : 'w', turn = cur.pos.turn;
    var ply = cur.moves.length, spots = [{ pos: cur.pos, ply: ply }];
    if (ply) spots.push({ pos: cur.moves[ply - 1].before, ply: ply - 1 });
    if (/^another hint|hint|stuck|help/.test(q) && n && c.hidden) {
      var from = cur.moves, legal = C.legal(cur.pos).filter(function (m) { return strip(C.san(cur.pos, m)) === strip(n.san); })[0];
      var used = history.slice(mark).filter(function (t) { return t.role === 'user' && /hint/i.test(t.content); }).length;
      if (!legal) return n.why || 'Look at checks, captures and threats.';
      return used > 1 ? 'Move your ' + NAMES[cur.pos.b[legal.from].toLowerCase()] + ' to ' + C.name(legal.to) + '.' : 'Look at your ' + NAMES[cur.pos.b[legal.from].toLowerCase()] + ' on ' + C.name(legal.from) + '. Where does it go?';
    }
    if (/show (me )?the (answer|move)|what is the (answer|best move)|tell me the (answer|move)/.test(q) && n) return 'The move is **' + n.san + '**. ' + (n.why || '');
    if (/look for/.test(q) && c.look) return c.look;
    if (/why does (this|it) work/.test(q) && c.idea) return c.idea;
    var f = findMove(text, spots);
    if (f && c.hidden && n && strip(f.san) === strip(n.san)) return 'Try it on the board and see.';
    if (f) {
      var same = function (x) { return x && strip(x.san) === strip(f.san); };
      if (!/why not|instead|what if|what about|can i|is .* (good|bad|ok)/.test(q)) { if (same(n)) return '**' + moveLabel(f.ply, f.san) + '**: ' + n.why; if (same(c.prev)) return '**' + moveLabel(f.ply, f.san) + '**: ' + c.prev.why; }
      return judge(f, f.ply === ply ? (c.hidden ? null : n) : null).then(function (t) { return c.hidden ? t.replace(/ ?(The lesson plays|Better is) [\s\S]*$/, '') : t; });
    }
    if (/plan|idea|goal|what now/.test(q)) {
      if (c.look && c.hidden) return c.look;
      if (cur.op) return cur.op.intro + (n && !c.hidden && n.mine ? ' Your next step is **' + moveLabel(ply, n.san) + '**.' : '');
      if (c.idea) return c.idea;
    }
    if (/next|answer me|will (he|they|she|white|black)|reply/.test(q) && n && !c.hidden) return (n.mine ? 'You play **' : (turn === 'w' ? 'White' : 'Black') + ' usually plays **') + moveLabel(ply, n.san) + '**. ' + (n.why || '');
    if (/why/.test(q) && c.prev && !/not/.test(q)) return '**' + moveLabel(ply - 1, c.prev.san) + '**: ' + c.prev.why;
    if (!C.legal(cur.pos).length) return C.inCheck(cur.pos) ? 'It is checkmate. The game is over.' : 'No legal moves: it is a draw.';
    if (/better|winning|who|score|eval|good for|position|best/.test(q) && !c.hidden) return engine().run(cur.pos, 1200, { multipv: 1 }).then(function (r) {
      var b = r.moves[0], m = C.legal(cur.pos).filter(function (l) { return l.from === b.from && l.to === b.to; })[0], sc = turn === my ? b.score : -b.score, w = words(sc);
      return w.charAt(0).toUpperCase() + w.slice(1) + '. The best move now is **' + moveLabel(ply, C.san(cur.pos, m)) + '**. ' + (OL.Explain.whyMove(cur.pos, m, r.moves)[0] || '');
    });
    return 'I can answer questions about moves. Write a move, like “why not Nc3?”, and I check it with Stockfish. Or ask “what is the plan?”, “what comes next?” or “who is better?”.';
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
    thread.innerHTML = '<div class="cc-thread-head"><strong class="cc-who">Your coach</strong><button type="button" class="cc-new">Clear chat</button></div><div class="cc-log" aria-live="polite"></div>';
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
    els = { head: thread.querySelector('.cc-who'), panel: panel, playBoard: pb, scroll: scroll, dock: dk, log: thread.querySelector('.cc-log'), clear: thread.querySelector('.cc-new'), clear2: bar2.querySelector('.cc-new'), barName: bar2.querySelector('strong'), chips: dk.querySelector('.cc-chips'), demo: dk.querySelector('.cc-demo'),
      input: dk.querySelector('textarea'), send: dk.querySelector('.cc-send'), banner: banner, bannerText: banner.querySelector('span'), evalBar: frame ? bar : null };
    panel._cc = els;
    var form = dk.querySelector('form');
    els.clear.onclick = els.clear2.onclick = function () { if (abort) abort.abort(); history = []; mark = 0; stopDemo(); paintLog(); paintHead(); };
    form.onsubmit = function (e) { e.preventDefault(); var v = els.input.value; els.input.value = ''; els.input.style.height = ''; ask(v); };
    els.input.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
    els.input.addEventListener('input', function () { var t = els.input; t.style.height = ''; t.style.height = Math.min(120, t.scrollHeight + 2) + 'px'; });
    els.chips.addEventListener('click', function (e) { var b = e.target.closest('.cc-chip'); if (b && b.classList.contains('cc-open')) openChat(true); else if (b) ask(b.textContent); });
    els.input.addEventListener('focus', function () { openChat(true); });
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

  return { attach: attach, context: context, ask: ask, news: news, _play: play, _fen: fen, _describe: function () { var c = current(); return c ? describe(c) : null; }, _tools: tools,
    _local: localAnswer, _test: function (s) { sample = s; ready = true; visible(); } };
})();
