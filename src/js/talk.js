/* Tempo talk panel: the coach stands next to a white speech bubble that explains the board.
   Every board view writes its cards into #p as before; this layer reads the card that matters right now and shows it
   in the bubble, with a header, a progress row and the buttons at the bottom. */
window.OL = window.OL || {};
OL.Talk = (function () {
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var T = null;   // the panel on screen
  var svg = function (d, w) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (w || 2) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var I = { back: '<path d="M20 12H5M11 5.500L4.500 12l6.500 6.500"/>', flip: '<path d="M7 4v16M7 4L3 8M7 4l4 4M17 20V4M17 20l-4-4M17 20l4-4"/>',
    sound: '<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.500 8.500a5 5 0 0 1 0 7M18.500 5.500a9 9 0 0 1 0 13"/>', mute: '<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M16 9l5 6M21 9l-5 6"/>' };
  var stroke = function (d) { return '<path d="' + d + '" fill="none" stroke="#fff" stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round"/>'; };
  var dot = function (cls, inner) { return '<svg class="tk-ic ' + cls + '" viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="13"/>' + inner + '</svg>'; };
  var MARK = {
    ok: dot('ok', stroke('M7.500 13.500l3.800 3.800 7.200-8')), bad: dot('bad', stroke('M8.800 8.800l8.400 8.400M17.200 8.800l-8.400 8.400')),
    tip: dot('tip', '<path d="M13 5.500a5 5 0 0 0-2.900 9.100c.5.4.7.9.7 1.400h4.400c0-.5.2-1 .7-1.400A5 5 0 0 0 13 5.500z" fill="#fff"/><rect x="10.900" y="17.300" width="4.200" height="2.700" rx="1.300" fill="#fff"/>'),
    w: '<span class="tk-ic side w" aria-hidden="true"></span>', b: '<span class="tk-ic side b" aria-hidden="true"></span>',
    wait: '<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>'
  };
  var hex = function (n, label) { return '<span class="tk-hex" role="img" aria-label="' + esc(label) + '"><svg viewBox="0 0 40 40" aria-hidden="true"><path class="lo" d="M20 3l14.500 8.300v17.400L20 37 5.500 28.700V11.300z"/><path class="hi" d="M20 2l14.500 8v16.500L20 34.500 5.500 26.500V10z"/></svg><b>' + esc(n) + '</b></span>'; };
  var view = function () { return location.hash.slice(1).split('-')[0]; };

  // ---------- build the panel once per page ----------
  function dress(panel, scroll, board) {
    var play = panel.closest('.play'), buddy = panel.querySelector('.buddy'), h1 = scroll.querySelector('h1'), crumb = scroll.querySelector('.crumb');
    OL.I18n.en(crumb);
    var steps = scroll.querySelector('#steps'), page = play.parentElement, picker = page && page.querySelector(':scope > .page-head .picker');
    play.classList.add('tk'); play.dataset.view = view();
    var head = document.createElement('div'); head.className = 'tk-head';
    var link = crumb && crumb.querySelector('a');
    head.innerHTML = '<a class="tk-btn tk-back" href="' + esc(link ? link.getAttribute('href') : '#home') + '" aria-label="Back to ' + esc(link ? link.textContent.trim() : 'My openings') + '" title="Back to ' + esc(link ? link.textContent.trim() : 'My openings') + '">' + svg(I.back, 2.8) + '</a><div class="tk-title"></div>' +
      '<div class="tk-tools"><button type="button" class="tk-btn tk-sound"></button><button type="button" class="tk-btn tk-flip" aria-label="Flip the board" title="Flip the board">' + svg(I.flip, 2.2) + '</button></div>';
    var title = head.querySelector('.tk-title');
    if (picker) { title.appendChild(picker); if (h1) h1.classList.add('visually-hidden'); }
    if (h1) title.appendChild(h1);
    var talk = document.createElement('div'); talk.className = 'tk-talk';
    if (buddy) talk.appendChild(buddy);
    var bub = buddy && buddy.querySelector('.buddy-bubble');
    var body = document.createElement('div'); body.className = 'tk-say';
    if (bub) { bub.appendChild(body); bub.insertAdjacentHTML('afterbegin', '<svg class="tk-tail" viewBox="0 0 20 28" aria-hidden="true"><path d="M20 0C16 8 9 13 0 15c5 5 13 8 20 6z"/></svg>'); }
    var score = document.createElement('div'); score.className = 'tk-score'; score.hidden = true;
    score.innerHTML = '<div class="tk-nums"><strong></strong><em></em><span class="tk-sub"></span><span class="tk-note"></span></div><div class="tk-bar"><div class="tk-track"></div></div><p class="tk-line" aria-hidden="true"></p>';
    var note = score.querySelector('.tk-note'), track = score.querySelector('.tk-track');
    var info = (crumb && crumb.querySelector('span[id]')) || play.querySelector('.board-tools #score, .board-tools #dcount');
    if (info) note.appendChild(info);
    if (steps) track.appendChild(steps); else track.innerHTML = '<span class="tk-fill"></span>';
    if (crumb) crumb.hidden = true;
    panel.insertBefore(score, scroll); panel.insertBefore(talk, score); panel.insertBefore(head, talk);
    T = { play: play, panel: panel, scroll: scroll, board: board, title: title, say: body, buddy: buddy, score: score, note: note, p: scroll.querySelector('#p') };
    var m = /^#(learn|quiz|play)-.+-(\d+)$/.exec(location.hash), z = /^#puzzle-(tactics|defend|endgame)-(\d+)$/.exec(location.hash);
    if (m) level(+m[2] + 1); else if (z) level(+z[2]);
    head.querySelector('.tk-flip').onclick = function () { var f = play.querySelector('#flip'); if (f) f.click(); place(); };
    var sb = head.querySelector('.tk-sound');
    var paintSound = function () { var on = OL.User.settings().sound; sb.innerHTML = svg(on ? I.sound : I.mute, 2.2); sb.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on'); sb.title = on ? 'Sound on' : 'Sound off'; };
    sb.onclick = function () { OL.User.setSetting('sound', !OL.User.settings().sound); paintSound(); if (OL.User.settings().sound && OL.Sound) OL.Sound('move'); };
    paintSound();
    if (T.p) { var mo = new MutationObserver(function () { if (T && T.p && T.p.isConnected) { paint(); mo.takeRecords(); } }); mo.observe(T.p, { childList: true, subtree: true }); }
    paint();
  }
  function on() { return T && T.panel.isConnected; }

  // ---------- header badge and progress row ----------
  function level(n, what) {
    if (!on()) return;
    var old = T.title.querySelector('.tk-hex'); if (old) old.remove();
    if (n) T.title.insertAdjacentHTML('afterbegin', hex(n, (what || 'Level') + ' ' + n));
  }
  // o: { num, add, sub, pct, next }
  function score(o) {
    if (!on()) return;
    var s = T.score; s.hidden = !o; if (!o) return;
    s.querySelector('strong').textContent = o.num == null ? '' : o.num;
    var add = s.querySelector('em'); add.textContent = o.add ? (o.add > 0 ? '+' : '−') + Math.abs(o.add) : ''; add.className = o.add < 0 ? 'down' : '';
    s.querySelector('.tk-sub').textContent = o.sub || '';
    var fill = s.querySelector('.tk-fill'), bar = s.querySelector('.tk-bar');
    bar.hidden = o.pct == null && !!fill; if (fill && o.pct != null) fill.style.width = Math.max(2, Math.min(100, o.pct)) + '%';
    var old = bar.querySelector('.tk-hex'); if (old) old.remove();
    if (o.next) bar.insertAdjacentHTML('beforeend', hex(o.next, 'Next: level ' + o.next));
  }

  // ---------- what the coach says: read from the view's cards ----------
  var txt = function (el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; };
  var isMove = function (t) { return /^\d+\s*(\.|…)/.test(t); };
  function read(card) {
    var top = card.querySelector('.coach-top'), sp = top && top.querySelector(':scope > span:not(.chip):not(.chips)');
    var bare = top ? (sp ? txt(sp) : [].filter.call(top.childNodes, function (n) { return n.nodeType === 3; }).map(function (n) { return n.data; }).join('').trim() || (top.querySelector('.chip') ? '' : txt(top))) : '';
    return { el: card, turn: card.classList.contains('coach-turn'), label: txt(card.querySelector('.label')), top: bare, move: txt(card.querySelector('.coach-move')),
      chips: [].map.call(card.querySelectorAll('.coach-top .chip'), txt).filter(function (t) { return t !== 'Book'; }), tag: card.dataset.tag || '',
      why: [].map.call(card.querySelectorAll('.coach-why'), function (e) { return e.innerHTML; }), hint: [].map.call(card.querySelectorAll('.coach-hint'), txt), wait: txt(card.querySelector('.thinking')) };
  }
  function kind(c) {
    var k = c.el.classList;
    if (/^Checking /.test(c.label) || (c.wait && !c.why.length && !c.move)) return 'wait';
    return k.contains('is-wrong') && !(c.turn) ? 'bad' : k.contains('is-correct') || k.contains('is-done') ? 'ok' : k.contains('is-also') || k.contains('is-tip') ? 'tip' : '';
  }
  function paint() {
    if (!on() || !T.p) return;
    OL.I18n.en(T.p); OL.I18n.en(T.buddy);   // the cards are read in English; the language layer translates the bubble again
    var p = T.p, v = T.play.dataset.view, cards = [].filter.call(p.querySelectorAll('.coach'), function (c) { return !c.parentElement.closest('.coach'); }).map(read);
    cards.forEach(function (c) { c.el.classList.remove('tk-used'); });
    var turn = cards.filter(function (c) { return c.turn; })[0], rest = cards.filter(function (c) { return !c.turn; }), main = rest[rest.length - 1] || turn;
    if (turn && (v === 'explore' || /punishment/i.test(turn.top) || (v === 'punish' && turn.why.length))) main = turn;
    var wait = !cards.length && p.querySelector('.thinking');
    if (!main) {
      if (wait) say('wait', txt(wait), '', [], '');
      else if (T.buddy) say('', txt(T.buddy.querySelector('.buddy-say')), '', [], '');
      line(); return;
    }
    var k = kind(main), title, tag = '', why = main.why.slice(), foot = '';
    var chip = main.chips[0] || '', plain = /^(Best move|Good|Only move|Engine)/.test(chip);
    if (main.label) { title = main.label; if (main.move) why.unshift('<b>' + esc(main.move) + '</b>'); }
    else if (isMove(main.move)) {
      title = main.move;
      tag = /^You played$/.test(main.top) ? chip : main.top + (chip && !plain ? ', ' + chip.toLowerCase() : '');
    } else { title = main.top || main.move; if (main.move && main.top) why.unshift(esc(main.move)); }
    if (main.tag) tag = main.tag;
    if (/^Your move$/.test(tag) && !k) foot = 'Follow the arrow.';
    if (main.wait && k !== 'wait') foot = main.wait;
    if (main.turn && main.hint.length && !foot) foot = main.hint[0];
    if (v === 'punish' && main === turn && main.why.length && !/punishment/i.test(main.top)) { k = 'bad'; title = 'Not that one'; }
    if (/punishment/i.test(main.top) && !k) k = 'tip';
    if (turn && main !== turn) {
      if (v === 'learn') foot = k === 'bad' || k === 'tip' || k === 'wait' ? '' : (/mistake/i.test(turn.top) ? 'Play the mistake to see the trap: ' : 'Your move: ') + turn.move + '. Follow the arrow.';
      else if (k !== 'wait') foot = (turn.move || txt({ textContent: (turn.why[0] || turn.top || '').replace(/<[^>]+>/g, '') })) + (turn.hint.length ? ' ' + turn.hint.join(' ') : '');
      turn.el.classList.add('tk-used');
    }
    main.el.classList.add('tk-used');
    if (!k) { var t = T.board && T.board.pos ? T.board.pos.turn : 'w'; k = main.turn || !/played/.test(main.top + main.label) ? t : (t === 'w' ? 'b' : 'w'); }
    say(k, title, tag, why, foot);
    line();
  }
  var lastHtml = '';
  function say(k, title, tag, why, foot) {
    var plain = why.join(' ').replace(/<[^>]+>/g, ''), size = plain.length > 330 ? ' is-long' : plain.length > 190 ? ' is-mid' : '';
    var h = '<div class="tk-top">' + (MARK[k] || '') + '<strong>' + esc(title) + '</strong>' + (tag ? '<span class="tk-tag k-' + k + '">' + esc(tag) + '</span>' : '') + '</div>' +
      (why.length ? '<div class="tk-why' + size + '">' + why.map(function (w) { return '<p>' + w + '</p>'; }).join('') + '</div>' : '') + (foot ? '<p class="tk-foot' + (/^(Your move|Play the mistake)/.test(foot) ? ' is-move' : '') + '">' + esc(foot) + '</p>' : '');
    if (h === lastHtml && T.say.firstChild) return;
    lastHtml = h; T.say.innerHTML = h; T.say.scrollTop = 0;
    if (OL.Coach && OL.Coach.news) OL.Coach.news();   // something new on the board: show it, not the chat
  }
  // the last moves as one quiet line under the bar
  function line() {
    var el = T.score.querySelector('.tk-line'), sheet = T.p.querySelector('.sheet table'), out = [];
    if (sheet) [].slice.call(sheet.querySelectorAll('tr'), -4).forEach(function (r) { out.push(txt(r.cells[0]) + '. ' + txt(r.cells[1]) + (txt(r.cells[2]) ? ' ' + txt(r.cells[2]) : '')); });
    el.textContent = out.join('   ');
  }

  // ---------- a check or a cross on the square you just played ----------
  var B = null;
  function badge(sq, ok) { B = sq == null || sq < 0 ? null : { sq: sq, ok: ok }; place(); }
  function place() {
    if (!on()) return;
    var frame = T.play.querySelector('.board-frame'), bd = frame && frame.querySelector('.board'), el = frame && frame.querySelector('.tk-mark');
    if (!B || !bd) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('span'); el.className = 'tk-mark'; el.setAttribute('aria-hidden', 'true'); frame.appendChild(el); }
    var d = T.board.flipped ? 63 - B.sq : B.sq, key = B.sq + (B.ok ? 'o' : 'x') + (T.board.flipped ? 'f' : '');
    el.style.left = ((d & 7) + 1) * 12.5 + '%'; el.style.top = (d >> 3) * 12.5 + '%';
    if (el.dataset.k !== key) { el.dataset.k = key; el.innerHTML = B.ok ? MARK.ok : MARK.bad; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); }
  }

  // ---------- the coach and a bubble at the top of the list pages ----------
  function hello(title, text) {
    var c = OL.Buddy.coach();
    return '<div class="tk-hello"><button type="button" class="buddy-ava" data-pick-coach aria-label="Your coach is ' + esc(c.name) + '. Change coach"><img alt="" src="' + OL.Buddy.img(c.id, 'happy') + '"></button>' +
      '<div class="buddy-bubble"><svg class="tk-tail" viewBox="0 0 20 28" aria-hidden="true"><path d="M20 0C16 8 9 13 0 15c5 5 13 8 20 6z"/></svg><h1>' + esc(title) + '</h1><p>' + text + '</p></div></div>';
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-pick-coach]')) OL.Buddy.picker(); });
  document.addEventListener('coachchange', function () { var c = OL.Buddy.coach(); [].forEach.call(document.querySelectorAll('.tk-hello img'), function (i) { i.src = OL.Buddy.img(c.id, 'happy'); i.parentNode.setAttribute('aria-label', 'Your coach is ' + c.name + '. Change coach'); }); });

  return { dress: dress, paint: paint, score: score, level: level, badge: badge, hello: hello };
})();
