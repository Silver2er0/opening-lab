/* Board: squares as buttons (keyboard + screen readers), an animated piece layer, and an arrow layer.
   Input: click-click or drag. Calls onMove(from, to) only for legal moves it was given. */
window.OL = window.OL || {};
(function (OL) {
  var C = OL.Chess;
  var NAMES = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };
  // Classic Staunton set by Colin M.L. Burnett (CC BY-SA 3.0 / GPL / BSD), as used on Lichess and Wikipedia.
  // body: filled shapes, line: inner detail lines, dot: filled with the outline colour, hi: black-only highlight.
  var SET = {
    p: { body: ['M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03C15.41 27.09 11 31.58 11 39.5h23c0-7.92-4.41-12.41-7.41-13.47C28.06 24.84 29 23.03 29 21c0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z'] },
    r: { body: ['M9 39h27v-3H9z', 'M12 36v-4h21v4z', 'M11 14V9h4v2h5V9h5v2h5V9h4v5z', 'M34 14l-3 3H14l-3-3z', 'M31 17v12.5H14V17z', 'M31 29.5l1.5 2.5h-20l1.5-2.5z'],
         line: ['M11 14h23'], lineB: ['M12 35.5h21', 'M13 31.5h19', 'M14 29.5h17', 'M14 16.5h17', 'M11 14h23'] },
    n: { body: ['M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21', 'M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.04-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.99-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.99 2.5-3c1 0 1 3 1 3'],
         dot: ['M9.5 25.5a.5.5 0 1 1-1 0 .5.5 0 1 1 1 0z', 'M15 15.5a.5 1.5 0 1 1-1 0 .5 1.5 0 1 1 1 0z'],
         hi: ['M24.55 10.4l-.45 1.45.5.15c3.15 1 5.65 2.49 7.9 6.75S35.75 29.06 35.25 39l-.05.5h2.25l.05-.5c.5-10.06-.88-16.85-3.25-21.34-2.37-4.49-5.79-6.64-9.19-7.16l-.51-.1z'] },
    b: { body: ['M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.35.49-2.32.47-3-.5 1.35-1.46 3-2 3-2z',
               'M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z',
               'M25 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z'],
         line: ['M17.5 26h10M15 30h15M22.5 15.5v5M20 18h5'] },
    q: { body: ['M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5z',
               'M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1 2.5-1 2.5-1.5 1.5 0 2.5 0 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z',
               'M8 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0z', 'M16 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0z', 'M24.5 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0z', 'M33 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0z', 'M41 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0z'],
         line: ['M11.5 30c3.5-1 18.5-1 22 0', 'M12 33.5c6-1 15-1 21 0'] },
    k: { cross: ['M22.5 11.63V6', 'M20 8h5'],
         body: ['M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5',
               'M12.5 37c5.5 3.5 14.5 3.5 20 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-2.5-7.5-12-10.5-16-4-3 6 6 10.5 6 10.5v7'],
         line: ['M12.5 30c5.5-3 14.5-3 20 0', 'M12.5 33.5c5.5-3 14.5-3 20 0', 'M12.5 37c5.5-3 14.5-3 20 0'] }
  };
  function pieceSvg(p, set) {
    var name = set || (OL.User && OL.User.settings ? OL.User.settings().pieces || 'maestro' : 'maestro'), S = OL.PIECESETS && OL.PIECESETS[name];
    if (S) return '<img class="pc" src="' + S[(p === p.toUpperCase() ? 'w' : 'b') + p.toUpperCase()] + '" alt="" draggable="false">';
    var w = p === p.toUpperCase(), d = SET[p.toLowerCase()];
    var fill = w ? '#ffffff' : '#000000', detail = w ? '#000000' : '#ececec';
    var path = function (list, attrs) { return (list || []).map(function (x) { return '<path d="' + x + '" ' + attrs + '/>'; }).join(''); };
    var lines = !w && d.lineB ? d.lineB : d.line;
    return '<svg viewBox="0 0 45 45" class="pc" aria-hidden="true"><g stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none">' +
      path(d.cross, 'stroke-linejoin="miter"') + path(d.body, 'fill="' + fill + '"') + path(lines, 'stroke="' + detail + '"') +
      path(d.dot, 'fill="' + (w ? '#000' : '#ececec') + '" stroke="' + (w ? '#000' : '#ececec') + '"') + (w ? '' : path(d.hi, 'fill="#ececec" stroke="none"')) + '</g></svg>';
  }
  OL.pieceSvg = pieceSvg;

  function Board(el, opts) {
    this.el = el;
    this.flipped = !!(opts && opts.flipped);
    this.pos = C.start();
    this.state = { last: null, arrows: [], marks: {}, interactive: false, legal: [] };
    this.sel = -1;
    this.focusSq = this.flipped ? 4 : 60;
    this.pieces = []; // {id, p, sq, node}
    this.uid = 0;
    this.onMove = function () {};
    this.build();
    this.sync(true);
  }

  Board.prototype.build = function () {
    var self = this, html = '';
    for (var d = 0; d < 64; d++) html += '<button type="button" class="sq" data-d="' + d + '" tabindex="-1"></button>';
    this.el.classList.add('board');
    this.el.innerHTML = '<div class="sqs" role="grid" aria-label="Chess board">' + html + '</div><svg class="ann-sq" viewBox="0 0 800 800" aria-hidden="true"></svg><div class="pcs" aria-hidden="true"></div>' +
      '<svg class="arrows" viewBox="0 0 800 800" aria-hidden="true"><defs>' +
      ['move', 'good', 'bad'].map(function (k) { return '<marker id="ah-' + k + '-' + (self.uidBoard = (self.uidBoard || Math.random().toString(36).slice(2, 7))) + '" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto-start-reverse"><path d="M0 0L10 5 0 10z" class="ah-' + k + '"/></marker>'; }).join('') +
      '</defs><g class="arrow-g"></g></svg><svg class="ann-ar" viewBox="0 0 800 800" aria-hidden="true"></svg>';
    this.sqEls = [].slice.call(this.el.querySelectorAll('.sq'));
    this.pcsEl = this.el.querySelector('.pcs');
    this.arrowG = this.el.querySelector('.arrow-g');
    this.annSqEl = this.el.querySelector('.ann-sq');
    this.annArEl = this.el.querySelector('.ann-ar');
    this.ann = { arrows: [], squares: {} };

    // ---- your own arrows and highlights, like chess.com: right-click and drag for an arrow, right-click a square
    // to highlight it. Shift = green, Option/Alt = blue, Shift+Option = red. A left click or the next move clears them.
    var annDraw = null;
    var annColor = function (e) { return e.shiftKey && e.altKey ? 'red' : e.shiftKey ? 'green' : e.altKey ? 'blue' : 'orange'; };
    var isAnnStart = function (e) { return e.button === 2 || (e.button === 0 && e.ctrlKey && e.pointerType === 'mouse'); };
    this.el.addEventListener('pointerdown', function (e) {
      if (isAnnStart(e)) {
        var i = self.idxAt(e); if (i < 0) return;
        annDraw = { from: i, to: i, color: annColor(e), id: e.pointerId };
        try { self.el.setPointerCapture(e.pointerId); } catch (x) {}
        e.preventDefault(); e.stopImmediatePropagation();
        return;
      }
      if (e.button === 0 && (self.ann.arrows.length || Object.keys(self.ann.squares).length)) self.clearAnnotations();
    }, true);
    this.el.addEventListener('pointermove', function (e) {
      if (!annDraw || e.pointerId !== annDraw.id) return;
      var i = self.idxAt(e);
      if (i >= 0 && i !== annDraw.to) { annDraw.to = i; self.renderAnn(annDraw); }
    });
    var annEnd = function (e) {
      if (!annDraw || e.pointerId !== annDraw.id) return;
      var a = annDraw; annDraw = null;
      try { self.el.releasePointerCapture(e.pointerId); } catch (x) {}
      var to = self.idxAt(e); if (to < 0) to = a.to;
      if (to === a.from) {
        var sc = a.color === 'orange' ? 'red' : a.color;   // a plain right-click marks the square red, like chess.com
        if (self.ann.squares[a.from] === sc) delete self.ann.squares[a.from]; else self.ann.squares[a.from] = sc;
      } else {
        var same = self.ann.arrows.filter(function (x) { return x.from === a.from && x.to === to; })[0];
        self.ann.arrows = self.ann.arrows.filter(function (x) { return x !== same; });
        if (!same || same.color !== a.color) self.ann.arrows.push({ from: a.from, to: to, color: a.color });
      }
      self.renderAnn();
      e.stopImmediatePropagation();
    };
    this.el.addEventListener('pointerup', annEnd, true);
    this.el.addEventListener('pointercancel', function (e) { if (annDraw && e.pointerId === annDraw.id) { annDraw = null; self.renderAnn(); } }, true);
    this.el.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    var drag = null;
    // put a lifted piece back on its square and forget the drag (used whenever a drag ends without a move)
    var cancel = function () {
      if (!drag) return;
      var d = drag; drag = null;
      d.node.classList.remove('dragging');
      try { self.el.releasePointerCapture(d.id); } catch (e) {}
      var p = self.pieces.filter(function (x) { return x.node === d.node; })[0];
      if (p) self.place(p);
    };
    this.cancelDrag = cancel;
    this.el.addEventListener('pointerdown', function (e) {
      if (drag) cancel();   // a drag that never finished (lost pointer): clean it up first
      var i = self.idxAt(e);
      if (i < 0 || !self.state.interactive) return;
      if (self.sel >= 0 && self.targets(self.sel).indexOf(i) >= 0) { self.tryMove(self.sel, i); e.preventDefault(); return; }
      if (self.isMine(i)) {
        self.select(i);
        var pc = self.pieceAt(i);
        if (pc) {
          drag = { from: i, node: pc.node, id: e.pointerId, moved: false, sx: e.clientX, sy: e.clientY };
          self.el.setPointerCapture(e.pointerId);
        }
        e.preventDefault();
      } else self.select(-1);
    });
    this.el.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 4) return;
      drag.moved = true;
      var r = self.el.getBoundingClientRect(), s = r.width / 8;
      drag.node.classList.add('dragging');
      drag.node.style.transform = 'translate(' + (e.clientX - r.left - s / 2) + 'px,' + (e.clientY - r.top - s / 2) + 'px)';
    });
    var end = function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var d = drag; drag = null;
      d.node.classList.remove('dragging');
      if (!d.moved) return; // a plain click: keep the selection
      var to = self.idxAt(e);
      if (to >= 0 && self.targets(d.from).indexOf(to) >= 0) {
        var before = self.pos;
        self.tryMove(d.from, to, true);
        // the page did not take the move (wrong move, or still busy): send the piece back to its square
        if (self.pos === before) { var p = self.pieces.filter(function (x) { return x.node === d.node; })[0]; if (p) self.place(p); }
      }
      else { self.place(self.pieceAt(d.from)); if (to >= 0 && to !== d.from) { self.el.dispatchEvent(new CustomEvent('illegal')); if (OL.Sound && OL.User && OL.User.settings().sound) OL.Sound('illegal'); } }
    };
    this.el.addEventListener('pointerup', end);
    // the browser took the pointer away (scrolling, a right-click menu, another window): no move, piece goes back
    this.el.addEventListener('pointercancel', function (e) { if (drag && e.pointerId === drag.id) cancel(); });
    this.el.addEventListener('lostpointercapture', function (e) { if (drag && e.pointerId === drag.id) setTimeout(function () { if (drag && drag.id === e.pointerId) cancel(); }, 0); });
    this.el.addEventListener('contextmenu', function () { cancel(); });
    window.addEventListener('blur', function () { cancel(); });

    this.el.addEventListener('keydown', function (e) {
      var t = e.target.closest && e.target.closest('.sq');
      if (!t) return;
      var d = +t.dataset.d, r = d >> 3, c = d & 7;
      var mv = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
      if (mv) {
        e.preventDefault();
        r = Math.max(0, Math.min(7, r + mv[0])); c = Math.max(0, Math.min(7, c + mv[1]));
        self.focusSq = self.real(r * 8 + c); self.paint(); self.sqEls[r * 8 + c].focus();
      } else if (e.key === 'Escape') self.select(-1);
    });
    this.el.addEventListener('click', function (e) {
      // keyboard activation (Enter/Space) arrives as a click with detail 0
      var t = e.target.closest && e.target.closest('.sq');
      if (!t || e.detail !== 0 || !self.state.interactive) return;
      var i = self.real(+t.dataset.d);
      if (self.sel >= 0 && self.targets(self.sel).indexOf(i) >= 0) self.tryMove(self.sel, i);
      else if (self.isMine(i)) self.select(i); else self.select(-1);
    });
  };

  Board.prototype.real = function (d) { return this.flipped ? 63 - d : d; };
  Board.prototype.idxAt = function (e) {
    var r = this.el.getBoundingClientRect();
    var c = Math.floor((e.clientX - r.left) / (r.width / 8)), row = Math.floor((e.clientY - r.top) / (r.height / 8));
    if (c < 0 || c > 7 || row < 0 || row > 7) return -1;
    return this.real(row * 8 + c);
  };
  Board.prototype.isMine = function (i) { return C.colorOf(this.pos.b[i]) === this.pos.turn && this.targets(i).length > 0; };
  Board.prototype.targets = function (i) { return this.state.legal.filter(function (m) { return m.from === i; }).map(function (m) { return m.to; }); };
  Board.prototype.pieceAt = function (i) { return this.pieces.filter(function (p) { return p.sq === i; })[0]; };
  Board.prototype.select = function (i) { this.sel = i; if (i >= 0) this.focusSq = i; this.paint(); };
  Board.prototype.tryMove = function (from, to, dragged) {
    this.sel = -1;
    this.onMove(from, to, dragged);
  };

  // Update the position. Pieces that persist slide to their new squares.
  Board.prototype.set = function (pos, st) {
    var prev = this.pos;
    if (this.cancelDrag && prev && prev.b.join('') !== pos.b.join('')) { this.cancelDrag(); this.clearAnnotations(); }
    this.pos = pos;
    this.state = Object.assign({ last: null, arrows: [], marks: {}, interactive: false }, st || {});
    // move sounds (Settings): only when the position really changed by one move
    if (OL.Sound && OL.User && OL.User.settings().sound && prev && this.state.last && prev.b.join('') !== pos.b.join('')) {
      var count = function (b) { return b.filter(function (x) { return x !== '.'; }).length; };
      var L = this.state.last, cap = count(pos.b) < count(prev.b), kingMove = /k/i.test(pos.b[L.to] || '') && Math.abs((L.to % 8) - (L.from % 8)) === 2;
      var check = C.inCheck && C.inCheck(pos);
      OL.Sound(cap ? (check ? 'capture+check' : 'capture') : kingMove ? 'castle' : check ? 'check' : 'move');
    }
    this.state.legal = this.state.interactive ? C.legal(pos) : [];
    if (this.sel >= 0 && !this.isMine(this.sel)) this.sel = -1;
    this.sync(false);
    // the piece that just moved settles onto its square
    if (prev && this.state.last && prev.b.join('') !== pos.b.join('')) {
      var mp = this.pieceAt(this.state.last.to);
      if (mp) { var n = mp.node; n.classList.remove('land'); void n.offsetWidth; n.classList.add('land'); clearTimeout(n._landT); n._landT = setTimeout(function () { n.classList.remove('land'); }, 800); }
    }
  };
  Board.prototype.flip = function (f) { this.flipped = f === undefined ? !this.flipped : !!f; this.sync(true); if (this.renderAnn) this.renderAnn(); };

  Board.prototype.sync = function (instant) {
    var self = this, b = this.pos.b, keep = [], gone = this.pieces.slice(), add = [];
    for (var i = 0; i < 64; i++) {
      if (b[i] === '.') continue;
      var same = gone.filter(function (p) { return p.sq === i && p.p === b[i]; })[0];
      if (same) { keep.push(same); gone.splice(gone.indexOf(same), 1); } else add.push(i);
    }
    add.forEach(function (i) {
      var best = null, bd = 99;
      gone.forEach(function (p) {
        if (p.p !== b[i]) return;
        var dd = Math.abs((p.sq >> 3) - (i >> 3)) + Math.abs((p.sq & 7) - (i & 7));
        if (dd < bd) { bd = dd; best = p; }
      });
      if (best) { gone.splice(gone.indexOf(best), 1); best.sq = i; keep.push(best); }
      else {
        var node = document.createElement('div');
        node.className = 'pc-wrap' + (instant ? '' : ' enter');
        node.innerHTML = pieceSvg(b[i]);
        self.pcsEl.appendChild(node);
        var np = { id: ++self.uid, p: b[i], sq: i, node: node };
        keep.push(np);
        if (!instant) requestAnimationFrame(function () { node.classList.remove('enter'); });
      }
    });
    gone.forEach(function (p) {
      p.node.classList.add('leave');
      setTimeout(function () { p.node.remove(); }, instant ? 0 : 220);
    });
    this.pieces = keep;
    this.el.classList.toggle('no-anim', !!instant);
    keep.forEach(function (p) { self.place(p); });
    if (instant) requestAnimationFrame(function () { self.el.classList.remove('no-anim'); });
    this.paint();
  };

  Board.prototype.place = function (p) {
    if (!p) return;
    var d = this.flipped ? 63 - p.sq : p.sq;
    p.node.style.transform = 'translate(' + (d & 7) * 100 + '%,' + (d >> 3) * 100 + '%)';
  };

  Board.prototype.paint = function () {
    var self = this, st = this.state, b = this.pos.b;
    var targets = this.sel >= 0 ? this.targets(this.sel) : [];
    var check = C.inCheck(this.pos) ? C.kingSq(this.pos, this.pos.turn) : -1;
    this.sqEls.forEach(function (el, d) {
      var i = self.real(d), r = i >> 3, c = i & 7, light = (r + c) % 2 === 0, p = b[i];
      var cls = 'sq ' + (light ? 'l' : 'd');
      if (st.last && (st.last.from === i || st.last.to === i)) cls += ' last';
      if (i === self.sel) cls += ' sel';
      if (targets.indexOf(i) >= 0) cls += p === '.' ? ' dot' : ' ring';
      if (i === check) cls += ' check';
      if (st.marks[i]) cls += ' mark-' + st.marks[i];
      el.className = cls;
      el.tabIndex = i === self.focusSq ? 0 : -1;
      var coord = '';
      if ((d >> 3) === 7) coord += '<span class="cf">' + 'abcdefgh'[c] + '</span>';
      if ((d & 7) === 0) coord += '<span class="cr">' + (8 - r) + '</span>';
      el.innerHTML = coord;
      el.setAttribute('aria-label', C.name(i) + (p === '.' ? '' : ', ' + (p === p.toUpperCase() ? 'white ' : 'black ') + NAMES[p.toLowerCase()]) +
        (i === self.sel ? ', selected' : targets.indexOf(i) >= 0 ? ', can move here' : ''));
    });
    var center = function (i) { var d = self.real(i); return [(d & 7) * 100 + 50, (d >> 3) * 100 + 50]; };
    this.arrowG.innerHTML = (st.arrows || []).map(function (a) {
      var f = center(a.from), t = center(a.to), dx = t[0] - f[0], dy = t[1] - f[1], len = Math.hypot(dx, dy);
      var ex = t[0] - dx / len * 30, ey = t[1] - dy / len * 30;
      return '<line x1="' + f[0] + '" y1="' + f[1] + '" x2="' + ex + '" y2="' + ey + '" class="ar ar-' + (a.kind || 'move') + '" marker-end="url(#ah-' + (a.kind || 'move') + '-' + self.uidBoard + ')"/>';
    }).join('');
    this.el.classList.toggle('is-interactive', !!st.interactive);
    // a picked-up piece lifts off the board
    this.pieces.forEach(function (p) { p.node.classList.toggle('lifted', p.sq === self.sel); });
  };

  var ANN = { orange: '#FFA800', green: '#2E9A3E', blue: '#2F7FE0', red: '#E2483A' };
  Board.prototype.clearAnnotations = function () {
    if (!this.ann) return;
    this.ann = { arrows: [], squares: {} };
    this.renderAnn();
  };
  // arrow shapes in an 800x800 box (a square is 100): a straight arrow, or an L for a knight's jump (long side first)
  function arrowPolys(f, t) {
    var W = 10.5, HW = 26, HL = 38, START = 34;
    var dx = t[0] - f[0], dy = t[1] - f[1], knight = (Math.abs(dx) === 100 && Math.abs(dy) === 200) || (Math.abs(dx) === 200 && Math.abs(dy) === 100);
    var seg = function (a, b, startOff, head) {
      var vx = b[0] - a[0], vy = b[1] - a[1], L = Math.hypot(vx, vy), ux = vx / L, uy = vy / L, nx = -uy, ny = ux;
      var sx = a[0] + ux * startOff, sy = a[1] + uy * startOff;
      var ex = head ? b[0] - ux * HL : b[0] + ux * W, ey = head ? b[1] - uy * HL : b[1] + uy * W;
      var p = [[sx + nx * W, sy + ny * W], [ex + nx * W, ey + ny * W]];
      if (head) p.push([ex + nx * HW, ey + ny * HW], [b[0], b[1]], [ex - nx * HW, ey - ny * HW]);
      p.push([ex - nx * W, ey - ny * W], [sx - nx * W, sy - ny * W]);
      return '<polygon points="' + p.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ') + '"/>';
    };
    if (!knight) return seg(f, t, START, true);
    var c = Math.abs(dx) > Math.abs(dy) ? [t[0], f[1]] : [f[0], t[1]];
    return seg(f, c, START, false) + seg(c, t, 0, true);
  }
  Board.prototype.renderAnn = function (draft) {
    if (!this.annSqEl) return;
    var self = this;
    var center = function (i) { var d = self.real(i); return [(d & 7) * 100 + 50, (d >> 3) * 100 + 50]; };
    var sq = '';
    Object.keys(this.ann.squares).forEach(function (k) { var c = center(+k); sq += '<rect x="' + (c[0] - 50) + '" y="' + (c[1] - 50) + '" width="100" height="100" fill="' + ANN[self.ann.squares[k]] + '" opacity=".72"/>'; });
    if (draft && draft.from === draft.to) { var c0 = center(draft.from); sq += '<rect x="' + (c0[0] - 50) + '" y="' + (c0[1] - 50) + '" width="100" height="100" fill="' + ANN[draft.color === 'orange' ? 'red' : draft.color] + '" opacity=".45"/>'; }
    this.annSqEl.innerHTML = sq;
    var list = this.ann.arrows.slice();
    if (draft && draft.from !== draft.to) list.push({ from: draft.from, to: draft.to, color: draft.color, draft: true });
    this.annArEl.innerHTML = list.map(function (a) {
      return '<g fill="' + ANN[a.color] + '" opacity="' + (a.draft ? '.6' : '.82') + '">' + arrowPolys(center(a.from), center(a.to)) + '</g>';
    }).join('');
  };

  OL.Board = Board;
})(window.OL);
