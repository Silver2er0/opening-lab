/* Tempo app: hash router + views (home, levels, learn, quiz, explore). */
(function (OL) {
  var C = OL.Chess, L = OL.Levels, U = OL.User;
  var app = document.getElementById('app');
  var cleanup = null;

  // ---------- helpers ----------
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var label = function (ply, san) { return (Math.floor(ply / 2) + 1) + (ply % 2 ? '… ' : '. ') + san; };
  var RATING = { best: 'Best move', good: 'Good', gambit: 'Gambit', dubious: 'Dubious', trap: 'Trap', blunder: 'Mistake', only: 'Only move' };
  var chip = function (r) { return '<span class="chip r-' + r + '">' + RATING[r] + '</span>'; };
  var ICON = {
    back: '<path d="M15 18l-6-6 6-6"/>', next: '<path d="M9 18l6-6-6-6"/>',
    flip: '<path d="M7 4v16M7 4L3 8M7 4l4 4M17 20V4M17 20l-4-4M17 20l4-4"/>',
    sound: '<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>', mute: '<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M16 9l5 6M21 9l-5 6"/>',
    restart: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    pause: '<path d="M8 5v14M16 5v14"/>', play: '<path d="M7 5l12 7-12 7z"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    star: '<path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"/>',
    list: '<path d="M4 6h16M4 12h16M4 18h10"/>', search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', games: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16"/>',
    gear: '<path d="M12.2 2h-.4a2 2 0 0 0-2 2v.2a2 2 0 0 1-1 1.7l-.4.3a2 2 0 0 1-2 0l-.2-.1a2 2 0 0 0-2.7.7l-.2.4a2 2 0 0 0 .7 2.7l.2.1a2 2 0 0 1 1 1.7v.5a2 2 0 0 1-1 1.7l-.2.1a2 2 0 0 0-.7 2.7l.2.4a2 2 0 0 0 2.7.7l.2-.1a2 2 0 0 1 2 0l.4.3a2 2 0 0 1 1 1.7v.2a2 2 0 0 0 2 2h.4a2 2 0 0 0 2-2v-.2a2 2 0 0 1 1-1.7l.4-.3a2 2 0 0 1 2 0l.2.1a2 2 0 0 0 2.7-.7l.2-.4a2 2 0 0 0-.7-2.7l-.2-.1a2 2 0 0 1-1-1.7v-.5a2 2 0 0 1 1-1.7l.2-.1a2 2 0 0 0 .7-2.7l-.2-.4a2 2 0 0 0-2.7-.7l-.2.1a2 2 0 0 1-2 0l-.4-.3a2 2 0 0 1-1-1.7V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20.5 14.2A8.5 8.5 0 1 1 9.8 3.5a6.8 6.8 0 0 0 10.7 10.7z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    shuffle: '<path d="M3 7h4c4 0 6 10 10 10h4M17 21l4-4-4-4M3 17h4c1.5 0 2.7-1.4 3.8-3.2M13.2 9.2C14.3 7.4 15.5 7 17 7h4M17 3l4 4-4 4"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', upload: '<path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>', cpu: '<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 9h6v6H9zM9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>'
  };
  var icon = function (n) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[n] + '</svg>'; };
  var STAR = 'M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z';
  var stars = function (n, cls) {
    var s = '';
    for (var i = 0; i < 3; i++) s += '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + STAR + '" class="' + (i < n ? 'star-on' : 'star-off') + '"/></svg>';
    return '<span class="stars ' + (cls || '') + '" role="img" aria-label="' + n + ' of 3 stars">' + s + '</span>';
  };
  var userIdx = function (op) { return op.userSide === 'white' ? 0 : 1; };
  var sideName = function (op) { return op.userSide === 'white' ? 'White' : 'Black'; };
  var posAfter = function (lvl, k) { return k < lvl.steps.length ? lvl.steps[k].before : lvl.finalPos; };
  var lastOf = function (lvl, k) { return k > 0 ? { from: lvl.steps[k - 1].from, to: lvl.steps[k - 1].to } : null; };
  var totalDue = function () { return OL.OPENINGS.reduce(function (s, o) { return s + L.dueCount(o.id); }, 0); };
  var SIDE_ICON = function (white) { return OL.pieceSvg(white ? 'K' : 'k'); };
  // how long the computer waits before its move: Settings › How fast the opponent moves
  var spd = function (ms) { return Math.round(ms * ({ slow: 1.8, normal: 1, fast: 0.45 }[U.settings().speed] || 1)); };
  var exists = function (id) { return OL.OPENINGS.some(function (o) { return o.id === id; }); };
  function starBtn(o, big) {
    var on = U.isFav(o.id);
    return '<button type="button" class="' + (big ? 'fav-pill' : 'star-btn') + '" data-fav="' + o.id + '" aria-pressed="' + on + '" aria-label="' + (on ? 'Remove ' + esc(o.name) + ' from My openings' : 'Add ' + esc(o.name) + ' to My openings') + '">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + STAR + '"/></svg>' + (big ? '<span>' + (on ? 'In My openings' : 'Add to My openings') + '</span>' : '') + '</button>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-fav]');
    if (!b) return;
    var op = L.opening(b.dataset.fav), on = U.toggleFav(op.id);
    b.setAttribute('aria-pressed', on);
    b.setAttribute('aria-label', (on ? 'Remove ' : 'Add ') + op.name + (on ? ' from My openings' : ' to My openings'));
    var t = b.querySelector('span'); if (t) t.textContent = on ? 'In My openings' : 'Add to My openings';
    if (b.dataset.rerender) route();
  });
  function playSans(sans) {
    var pos = C.start();
    for (var i = 0; i < sans.length; i++) {
      var m = C.legal(pos).filter(function (x) { return C.san(pos, x).replace(/[+#]/g, '') === sans[i].replace(/[+#]/g, ''); })[0];
      if (!m) return null;
      pos = C.apply(pos, m);
    }
    return pos;
  }
  function tabiya(op) {
    var toks = op.moves.split(/\s+/).filter(function (t) { return t && !/^\d+\.+$/.test(t); });
    var pos = playSans(toks);
    if (pos) return pos;
    var l0 = L.levels(op.id)[0];
    return posAfter(l0, Math.min(6, l0.steps.length));
  }
  function miniBoard(pos, flipped, labelText) {
    var h = '';
    for (var d = 0; d < 64; d++) {
      var i = flipped ? 63 - d : d, light = ((i >> 3) + (i & 7)) % 2 === 0, p = pos.b[i];
      h += '<span class="' + (light ? 'l' : 'd') + '">' + (p !== '.' ? OL.pieceSvg(p) : '') + '</span>';
    }
    return '<div class="mini-board" role="img" aria-label="' + esc(labelText) + '">' + h + '</div>';
  }
  var ago = function (t) {
    var d = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5);
    return d <= 0 ? 'Today' : d === 1 ? 'Yesterday' : d < 7 ? d + ' days ago' : d < 14 ? 'Last week' : Math.round(d / 7) + ' weeks ago';
  };
  var passedOf = function (o) { return L.levels(o.id).filter(function (_, i) { return L.status(o.id, i).passed; }).length; };

  function sheetHtml(sans, cur, clickable) {
    if (!sans.length) return '<div class="sheet"><h2>Scoresheet</h2><p class="empty">No moves yet.</p></div>';
    var rows = '';
    for (var i = 0; i < sans.length; i += 2) {
      var cell = function (j) {
        if (j >= sans.length) return '<td></td>';
        var t = esc(sans[j]);
        if (j === cur) t = '<span class="cur" aria-current="step">' + t + '</span>';
        else if (clickable) t = '<button type="button" data-jump="' + (j + 1) + '">' + t + '</button>';
        return '<td>' + t + '</td>';
      };
      rows += '<tr><td>' + (i / 2 + 1) + '</td>' + cell(i) + cell(i + 1) + '</tr>';
    }
    return '<div class="sheet"><h2>Scoresheet</h2><table><caption class="visually-hidden">Moves played</caption><tbody>' + rows + '</tbody></table></div>';
  }

  // menu icons in color, one per page
  var NAVI = {
    star: ['#5FB4F2', '<path d="M3 5.5C6 4 9.5 4.2 12 6v14c-2.5-1.7-6-1.9-9-.5z"/><path d="M21 5.5C18 4 14.5 4.2 12 6v14c2.500-1.700 6-1.900 9-.5z" fill-opacity=".62"/>'],
    list: ['#3FBF9B', '<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2" fill-opacity=".55"/><rect x="3" y="13" width="8" height="8" rx="2" fill-opacity=".55"/>'],
    target: ['#F0894F', '<path d="M9.6 5a2.4 2.4 0 0 1 4.8 0v1.5H19a1 1 0 0 1 1 1V12h-1.5a2.4 2.4 0 0 0 0 4.8H20V20a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7.500a1 1 0 0 1 1-1h4.600z"/>'],
    search: ['#B79BF0', '<path fill-rule="evenodd" d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19zm4.800 4.700l-2.900 6.700-6.700 2.900 2.900-6.700z"/>'],
    bolt: ['#F2C14E', '<path d="M13.5 2L4.5 13.5h6L9.5 22l9.500-12.500h-6.200z"/>'],
    games: ['#E77C8E', '<path d="M12 2.5a3.7 3.7 0 0 0-2.300 6.600H8v2h2.200c-.2 3-1.200 5-3.200 6.900h10c-2-1.900-3-3.900-3.200-6.900H16v-2h-1.700A3.700 3.700 0 0 0 12 2.500zM5.500 19h13v2.500h-13z"/>']
  };
  function navIcon(n) { return NAVI[n] ? '<svg class="nav-c" viewBox="0 0 24 24" fill="' + NAVI[n][0] + '" aria-hidden="true">' + NAVI[n][1] + '</svg>' : icon(n); }
  function header(active) {
    var due = totalDue(), mineNow = active === 'levels' && U.isFav(lastOpening());
    return '<a class="skip" href="#main">Skip to content</a><header class="top"><div class="wrap">' +
      '<a class="brand" href="#home">' + brandMark() + '<span>Tempo</span></a>' +
      '<nav class="nav" aria-label="Main">' +
      navLink('#home', 'star', 'My openings', active === 'home' || mineNow, due ? '<span class="due-pill" aria-label="' + due + ' due for review">' + (due > 99 ? '99+' : due) + '</span>' : '') +
      navLink('#openings', 'list', 'All openings', active === 'openings' || active === 'levels' && !mineNow) +
      navLink('#puzzles', 'target', 'Puzzles', active === 'puzzles') +
      navLink('#explore-' + lastOpening(), 'search', 'Explore', active === 'explore') +
      navLink('#punish-' + lastOpening(), 'bolt', 'Punish', active === 'punish') +
      navLink(OL.Analyze && OL.Analyze.latest() ? '#report' : '#games', 'games', 'My games', active === 'games') +
      '<a class="nav-gear" href="#options" aria-label="Settings"' + (active === 'settings' ? ' aria-current="page"' : '') + '>' + icon('gear') + '<span class="nav-t">Settings</span></a>' +
      '</nav><button class="mode-btn" type="button" aria-label="' + (isDark() ? 'Switch to light mode' : 'Switch to dark mode') + '" title="' + (isDark() ? 'Light mode' : 'Dark mode') + '">' + icon(isDark() ? 'sun' : 'moon') + '<span class="nav-t">' + (isDark() ? 'Light mode' : 'Dark mode') + '</span></button>' + langButton() + '</div></header>';
  }
  function langButton() {   // the name of the other language, in that language
    var ar = OL.I18n.on, name = ar ? 'English' : 'العربية';
    return '<button class="mode-btn lang-btn" type="button" data-notr data-lang="' + (ar ? 'en' : 'ar') + '" lang="' + (ar ? 'en' : 'ar') + '" aria-label="' + name + '" title="' + name + '"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.600 2.600 4 5.700 4 9s-1.400 6.400-4 9c-2.600-2.600-4-5.700-4-9s1.400-6.400 4-9z"/></svg><span class="nav-t">' + name + '</span><b class="lang-s" aria-hidden="true">' + (ar ? 'EN' : 'ع') + '</b></button>';
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-lang]'); if (b && b.dataset.lang !== OL.I18n.lang) OL.I18n.set(b.dataset.lang); });
  function navLink(href, ic, text, on, extra) {
    return '<a href="' + href + '"' + (on ? ' aria-current="page"' : '') + '>' + navIcon(ic) + '<span class="nav-t">' + text + '</span>' + (extra || '') + '</a>';
  }
  function brandMark() {
    // Tempo: a chess-clock face, the hand caught mid-move
    return '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#172033"/><rect x="13" y="4.5" width="6" height="3" rx="1.2" fill="#E6CFA4"/><circle cx="16" cy="18" r="9" fill="none" stroke="#E6CFA4" stroke-width="2.6"/><path d="M16 18V12.4" stroke="#E6CFA4" stroke-width="2.6" stroke-linecap="round"/><path d="M16 18l4.6 2.6" stroke="#3CC7A8" stroke-width="2.6" stroke-linecap="round"/><circle cx="16" cy="18" r="1.7" fill="#3CC7A8"/></svg>';
  }
  var lastOpening = function () { try { return localStorage.getItem('openingLab.lastOpening') || 'italian'; } catch (e) { return 'italian'; } };
  var rememberOpening = function (id) { try { localStorage.setItem('openingLab.lastOpening', id); } catch (e) {} };

  function mount(active, body) {
    app.innerHTML = header(active) + '<main id="main" tabindex="-1">' + body + '</main>';
  }
  function makeBoard(el, flipped) { var b = new OL.Board(el, { flipped: flipped }); if (OL.Buddy) OL.Buddy.mount(el.closest('.play')); if (OL.Coach) OL.Coach.attach(b); if (!el.closest('.play.tk')) soundButton(el); return b; }
  var Talk = OL.Talk;
  function react(kind, weak) { if (OL.Buddy) OL.Buddy.react(kind, weak); }
  // a sound on/off switch under every board
  function soundButton(el) {
    var tools = el.closest('.play-board') && el.closest('.play-board').querySelector('.board-tools');
    if (!tools || tools.querySelector('.sound-btn')) return;
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'btn btn-quiet sound-btn';
    var paint = function () { var on = U.settings().sound; btn.innerHTML = icon(on ? 'sound' : 'mute') + (on ? 'Sound on' : 'Sound off'); btn.setAttribute('aria-pressed', on ? 'true' : 'false'); };
    btn.onclick = function () { U.setSetting('sound', !U.settings().sound); paint(); if (U.settings().sound && OL.Sound) OL.Sound('move'); };
    paint();
    var flip = tools.querySelector('#flip');
    if (flip) tools.insertBefore(btn, flip); else tools.appendChild(btn);
  }
  function coachCtx(o) { if (OL.Coach) OL.Coach.context(o); }
  function shake(boardEl) { boardEl.classList.remove('shake'); void boardEl.offsetWidth; boardEl.classList.add('shake'); }

  // ---------- Home ----------
  function welcome() {
    var lvl = L.levels('italian')[0];
    mount('home', '<section class="hero"><div class="wrap">' +
      '<div><h1>Know every line of your opening, and why each move is played.</h1>' +
      '<p class="lede">Pick an opening. The computer plays your opponent and shows you every move you should make, with the reason. Then it quizzes you, and brings old lines back so you remember them at the board.</p>' +
      '<div class="actions"><a class="btn btn-primary" href="#openings">Choose your opening</a><a class="btn" href="#levels-' + lastOpening() + '">Continue learning</a></div></div>' +
      '<div class="demo"><div class="board-frame"><div id="demo-board"></div></div>' +
      '<div class="demo-caption" aria-live="polite"><span class="demo-move" id="demo-move"></span><span class="demo-name" id="demo-name"></span><span class="demo-why" id="demo-why"></span>' +
      '<button type="button" class="demo-pause" id="demo-pause" aria-label="Pause the demo">' + icon('pause') + '</button></div></div>' +
      '</div></section>' +
      '<section class="section" id="choose"><div class="wrap"><h2>Choose an opening</h2><p class="sub">' + OL.OPENINGS.length + ' openings for White and for Black, each with its main line, common sidelines and traps.</p>' + catalogHtml() + '</div></section>' +
      '<section class="section"><div class="wrap"><h2>How a level works</h2><ol class="flow">' +
      '<li><span class="node"></span><h3>Learn</h3><p>The computer plays your opponent and explains each reply. On your turn an arrow shows the move and why, and you play it.</p></li>' +
      '<li><span class="node"></span><h3>Quiz</h3><p>Now play the line from memory, no arrows. The computer replies. Make three mistakes and you replay the level until you have it.</p></li>' +
      '<li><span class="node"></span><h3>Review</h3><p>Lines you passed come back after 1, 3, 7, 16 and 35 days, and surprise questions from earlier levels appear mid-training.</p></li>' +
      '</ol></div></section><footer class="foot"><div class="wrap">Tempo keeps your progress in this browser. Chess pieces by Colin M.L. Burnett, CC BY-SA 3.0.</div></footer>');

    bindCatalog();
    var board = makeBoard(document.getElementById('demo-board'), false);
    var k = 0, timer = null, paused = false;
    var mv = document.getElementById('demo-move'), nm = document.getElementById('demo-name'), why = document.getElementById('demo-why');
    function show() {
      board.set(posAfter(lvl, k), { last: lastOf(lvl, k), arrows: k ? [lastOf(lvl, k)] : [] });
      if (!k) { mv.textContent = ''; nm.textContent = 'Italian Game'; why.textContent = 'Watch the main line, one move at a time.'; return; }
      var s = lvl.steps[k - 1];
      mv.textContent = label(k - 1, s.node.san);
      nm.textContent = RATING[s.node.rating];
      why.textContent = s.node.why;
    }
    function tick() { k = k >= lvl.steps.length ? 0 : k + 1; show(); timer = setTimeout(tick, k >= lvl.steps.length ? 4500 : 2800); }
    show(); timer = setTimeout(tick, 1600);
    var btn = document.getElementById('demo-pause');
    btn.addEventListener('click', function () {
      paused = !paused;
      if (paused) clearTimeout(timer); else timer = setTimeout(tick, 600);
      btn.innerHTML = icon(paused ? 'play' : 'pause');
      btn.setAttribute('aria-label', paused ? 'Play the demo' : 'Pause the demo');
    });
    return function () { clearTimeout(timer); };
  }

  // ---------- Repertoire tree: every reply in the book and your answer ----------
  function repertoireHtml(op) {
    var ls = L.levels(op.id), user = userIdx(op), leafOf = new Map();
    ls.forEach(function (lvl, i) { leafOf.set(lvl.steps[lvl.steps.length - 1].node, i); });
    var side = user === 0 ? 'Black' : 'White';
    var link = function (path) { return '#explore-' + op.id + (path.length ? '-m-' + path.map(function (n) { return n.from + n.to; }).join('-') : ''); };
    var lvlLink = function (n) { var i = leafOf.get(n); return i === undefined ? '' : '<a class="rep-lvl" href="#learn-' + op.id + '-' + i + '">Level ' + (i + 1) + ': ' + esc(ls[i].name) + '</a>'; };
    function firstLeaf(n) { while (n.replies.length) n = n.replies[0]; return n; }
    function rep(kids, ply, path, skipFirst) {
      var chain = [], alts = [];
      while (kids.length) {
        if (ply % 2 === user) {
          if (kids.length > 1) alts = alts.concat(kids.slice(1).map(function (a) { return { n: a, ply: ply }; }));
          chain.push({ n: kids[0], ply: ply }); path = path.concat(kids[0]); kids = kids[0].replies; ply++;
        } else if (kids.length === 1) { chain.push({ n: kids[0], ply: ply }); path = path.concat(kids[0]); kids = kids[0].replies; ply++; }
        else break;
      }
      var h = '';
      if (skipFirst) chain = chain.slice(1);
      if (chain.length) h += '<p class="rep-line">' + chain.map(function (c) { return '<span class="' + (c.ply % 2 === user ? 'you' : 'them') + '">' + esc(label(c.ply, c.n.san)) + '</span>'; }).join(' ') + '</p>';
      alts.forEach(function (a) { h += '<p class="rep-alt">Also in your lessons: ' + esc(label(a.ply, a.n.san)) + ', ' + lvlLink(firstLeaf(a.n)) + '</p>'; });
      if (!kids.length) { h += '<p class="rep-end">' + lvlLink(path[path.length - 1]) + '<a class="rep-ex" href="' + link(path) + '">Explore from here</a></p>'; return h; }
      h += '<p class="rep-q">If ' + side + ' plays…</p><ul class="rep">' + kids.map(function (k) {
        var r = k.replies[0];
        var sum = '<span class="them">' + esc(label(ply, k.san)) + '</span>' + chip(k.rating) +
          (r ? '<span class="rep-arrow" aria-hidden="true">→</span><span class="you">' + esc(label(ply + 1, r.san)) + '</span>' : '') +
          (r ? '<span class="rep-why">' + esc(r.why) + '</span>' : '');
        var body = r ? rep(k.replies, ply + 1, path.concat(k), true) : '<p class="rep-end">' + lvlLink(k) + '</p>';
        return '<li><details><summary>' + sum + '</summary><div class="rep-body">' + body + '</div></details></li>';
      }).join('') + '</ul>';
      return h;
    }
    var count = 0; (function walk(kids, ply) { kids.forEach(function (k) { if (ply % 2 !== user) count++; walk(k.replies, ply + 1); }); })(op.tree, 0);
    return '<section class="repertoire" id="rep" aria-labelledby="rep-h"><h2 id="rep-h">Whatever they play</h2>' +
      '<p class="sub">All ' + count + ' ' + side + ' moves your lessons cover, and your answer to each. Open a move to see how the game goes on. For any other move, <a href="#explore-' + op.id + '">Every possible move</a> shows the engine’s best answer.</p>' +
      rep(op.tree, 0, []) + '</section>';
  }

  // ---------- Levels ----------
  // courses that belong together: what to do when the opponent leaves your main line early
  var ALSO = {
    petrov: [['vs-kings-gambit', 'White plays 2. f4 instead of 2. Nf3? Learn your answer to the King’s Gambit']],
    'vs-kings-gambit': [['petrov', 'White plays 2. Nf3? That is your Petrov']],
    'ruy-lopez': [['vs-caro-kann', 'Black answers 1. e4 with 1…c6? Learn your answer to the Caro-Kann']],
    'vs-caro-kann': [['ruy-lopez', 'Black plays 1…e5? That is your Ruy Lopez']]
  };
  // the list pages: press a row to see it on the right, press it again (or double click) to open it
  function listPick(sel, preview) {
    var list = document.querySelector('.lv-list'), box = document.getElementById('lv-prev');
    var show = function (b, go) {
      if (go) { var a = box.querySelector('.btn-go'); if (a) { location.hash = a.getAttribute('href'); return; } }
      list.querySelectorAll('.lv-row').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      box.innerHTML = preview(+b.dataset.lv);
      if (box.getBoundingClientRect().top < 0) box.scrollIntoView({ block: 'start', behavior: 'smooth' });
    };
    list.addEventListener('click', function (e) { var b = e.target.closest('.lv-row'); if (b) show(b, b.getAttribute('aria-pressed') === 'true'); });
    var on = list.querySelector('[aria-pressed="true"]'); if (on && on.offsetTop > list.clientHeight) list.scrollTop = on.offsetTop - list.clientHeight / 2;
  }
  function levelsView(opId, toTree) {
    var op = L.opening(opId); rememberOpening(op.id); U.visit(op.id);
    var ls = L.levels(op.id), sts = ls.map(function (_, i) { return L.status(op.id, i); });
    var passed = sts.filter(function (s) { return s.passed; }).length;
    var current = sts.findIndex(function (s) { return !s.passed && !s.locked; });
    var firstLocked = sts.findIndex(function (s) { return s.locked; });
    var pool = L.reviewPool(op.id, -1), due = pool.filter(function (x) { return x.st.due; }).length;
    var next = pool.length ? new Date(pool[0].st.dueAt) : null;
    var review = pool.length
      ? '<div class="review' + (due ? ' is-due' : '') + '"><div><strong>' + (due ? due + (due === 1 ? ' line is' : ' lines are') + ' due for review' : 'No reviews due') + '</strong><span>' +
        (due ? 'A quick replay keeps them fresh. Each pass pushes the next review further out.' : 'Next review ' + relDay(next) + '. You can practise anyway.') + '</span></div>' +
        '<a class="btn ' + (due ? 'btn-primary' : '') + '" href="#review-' + op.id + '">' + (due ? 'Review now' : 'Practise passed lines') + '</a></div>'
      : '<div class="review"><div><strong>Reviews start after your first quiz</strong><span>Lines you pass come back here so they stick.</span></div></div>';
    var actsOf = function (i) {
      var lvl = ls[i], st = sts[i], u = op.id + '-' + i;
      var A = function (view, text, go) { return '<a class="btn' + (go ? ' btn-go' : '') + '" href="#' + view + '-' + u + '">' + text + '</a>'; };
      if (st.locked) return '<span class="lock-note">' + icon('lock') + 'Pass level ' + i + ' to unlock this one</span>';
      if (lvl.watch) return A('learn', st.seen ? 'Watch again' : 'Watch the trap', true);
      if (!st.learned) return A('learn', 'Learn this line', true);
      if (!st.passed) return A('quiz', 'Take the quiz', true) + A('learn', 'Learn again');
      return A('quiz', st.due ? 'Review now' : 'Test me', true) + A('learn', 'Learn again');
    };
    var lineOf = function (lvl) { return lvl.steps.map(function (s, j) { return j % 2 ? s.node.san : (j / 2 + 1) + '. ' + s.node.san; }).join(' '); };
    var preview = function (i) {
      var lvl = ls[i], st = sts[i], user = userIdx(op), count = lvl.steps.filter(function (_, j) { return j % 2 === user; }).length;
      return miniBoard(lvl.finalPos, user === 1, 'The position at the end of ' + lvl.name) + '<div class="lv-info"><h2>' + esc(lvl.name) + '</h2><p class="sub">Level ' + (i + 1) + ', ' + (lvl.watch ? 'a trap to watch' : 'you learn ' + count + ' moves') + (st.due ? ', due for review' : '') + '</p>' +
        '<p class="lv-line">' + esc(lineOf(lvl)) + '</p><div class="lv-acts">' + actsOf(i) + '</div></div>';
    };
    var sel = current >= 0 ? current : 0;
    var rungs = ls.map(function (lvl, i) {
      var st = sts[i];
      return '<li><button type="button" class="lv-row' + (st.locked ? ' is-locked' : '') + '" data-lv="' + i + '" aria-pressed="' + (i === sel) + '"><span class="lv-n">' + (i + 1) + '</span><span class="lv-name">' + esc(lvl.name) + '</span>' +
        (st.locked ? '<span class="lv-ic" role="img" aria-label="Locked">' + icon('lock') + '</span>' : st.due ? '<span class="lv-tag due">Review</span>' : lvl.watch ? '<span class="lv-tag">' + (st.seen ? 'Trap, seen' : 'Trap') + '</span>' : st.passed ? stars(st.stars) : st.learned ? '<span class="lv-tag go">Quiz next</span>' : '') + '</button></li>';
    }).join('');
    var done = passed === ls.length, learnedAny = sts.some(function (s) { return s.learned; });
    var npos = positionPool(op, !done && learnedAny).length;
    var practice = '<section class="practice' + (done ? ' is-done' : '') + '" aria-labelledby="pr-h"><div class="practice-head">' +
      (done ? '<span class="practice-badge">' + icon('check') + 'Course complete</span>' : '') +
      '<h2 id="pr-h">' + (done ? 'Keep it sharp' : 'Practise what you have learned') + '</h2>' +
      '<p>' + (done ? 'You passed all ' + ls.length + ' levels. A few minutes a day and you will never forget a line.' : learnedAny ? 'Mix up the lines you have learned so far, in a random order.' : 'Learn a level first, then practise it here in a random order.') + '</p></div>' +
      '<div class="practice-opts"><a class="practice-opt" href="#positions-' + op.id + '"><span class="po-ic" aria-hidden="true">' + icon('target') + '</span><span><strong>Random positions</strong>' +
      '<span>Jump straight into a random position from your lines and find your move. ' + npos + ' positions; the ones you miss come back more often.</span></span></a>' +
      '<a class="practice-opt" href="#mix-' + op.id + '"><span class="po-ic" aria-hidden="true">' + icon('shuffle') + '</span><span><strong>Random full lines</strong>' +
      '<span>Play from move 1. ' + (op.userSide === 'white' ? 'Black' : 'White') + ' can pick any line your repertoire covers, so you never know which one is coming.</span></span></a></div></section>';
    mount('levels', '<div class="wrap lv"><div class="lv-grid"><section class="lv-left" aria-label="Lines">' +
      Talk.hello(op.name, ls.length + ' lines. You play ' + sideName(op) + '. ' + (passed ? '<b>' + passed + ' of ' + ls.length + '</b> passed.' : 'Pick one and I teach you.')) +
      '<div class="lv-tools">' + pickerHtml('levels', op.id) + starBtn(op, true) + '</div><ol class="lv-list" aria-label="Levels">' + rungs + '</ol></section>' +
      '<aside class="lv-prev" id="lv-prev" aria-live="polite">' + preview(sel) + '</aside></div>' +
      '<div class="lv-more">' + (ALSO[op.id] || []).filter(function (x) { return L.opening(x[0]); }).map(function (x) { return '<a class="also-link" href="#levels-' + x[0] + '">' + icon('next') + '<span>' + esc(x[1]) + '</span></a>'; }).join('') +
      (done ? practice : '') + review + '</div>' + (done ? '' : practice) + repertoireHtml(op) +
      '<div class="extra-drills">' +
      '<a class="drill" href="#explore-' + op.id + '"><strong>Every possible move</strong><span>See every move ' + (op.userSide === 'white' ? 'Black' : 'White') + ' can play, your best answer to each, and why.</span></a>' +
      '<a class="drill" href="#punish-' + op.id + '"><strong>Punish mistakes</strong><span>The computer plays a real mistake in this opening. Find the move that wins for you.</span></a>' +
      '<a class="drill" href="#progress-' + op.id + '"><strong>Progress and weak spots</strong><span>Which lines you know well, which are shaky, and the moves you miss most.</span></a>' +
      '<a class="drill" href="#mistakes-' + op.id + '"><strong>Mistake bank</strong><span>' + (U.mistakes(op.id).length ? U.mistakes(op.id).length + ' positions you got wrong, ready to drill.' : 'Positions you get wrong in quizzes collect here.') + '</span></a></div></div>');
    listPick(sel, preview);
    if (toTree) setTimeout(function () { var r = document.getElementById('rep'); if (r) r.scrollIntoView(); }, 0);
    bindPicker('levels');
  }
  // ---------- Random positions: a quick-fire quiz from anywhere in the opening ----------
  // Every position where it is your move, from every line (only the lines you have learned until the course
  // is done). Positions you miss, or have not seen for a while, come up more often.
  function positionPool(op, onlyLearned) {
    var ls = L.levels(op.id), user = userIdx(op), seen = {}, pool = [];
    ls.forEach(function (lvl, i) {
      if (lvl.watch) return;
      if (onlyLearned && !L.status(op.id, i).learned) return;
      lvl.steps.forEach(function (st, j) {
        if (j % 2 !== user || st.node.rating === 'dubious' || st.node.rating === 'blunder') return;
        var key = lvl.steps.slice(0, j).map(function (s) { return s.node.san; }).join(' ');
        if (seen[key]) { if (seen[key].lines.indexOf(lvl.name) < 0) seen[key].lines.push(lvl.name); return; }
        pool.push(seen[key] = { key: key, step: st, prev: j ? lvl.steps[j - 1] : null, ply: j, level: i, lines: [lvl.name] });
      });
    });
    return pool;
  }
  var POS_KEY = 'openingLab.positions.v1';
  function positionsView(opId) {
    var op = L.opening(opId), user = userIdx(op); rememberOpening(op.id);
    var ls = L.levels(op.id), done = ls.every(function (_, i) { return L.status(op.id, i).passed; });
    var learnedAny = ls.some(function (_, i) { return L.status(op.id, i).learned; });
    var pool = positionPool(op, !done && learnedAny);
    if (!pool.length) { location.hash = '#levels-' + op.id; return; }
    var all = {}; try { all = JSON.parse(localStorage.getItem(POS_KEY)) || {}; } catch (e) {}
    var D = all[op.id] || (all[op.id] = {}), save = function () { try { localStorage.setItem(POS_KEY, JSON.stringify(all)); } catch (e) {} };
    var recent = [], session = { right: 0, wrong: 0 }, P = null, alive = true, board;
    var good = function (n) { return n.rating === 'best' || n.rating === 'good' || n.rating === 'gambit'; };
    function pick() {
      var now = Date.now();
      var w = pool.map(function (p) {
        if (recent.indexOf(p.key) >= 0 && pool.length > recent.length) return 0;
        var s = D[p.key] || {}, days = s.t ? (now - s.t) / 864e5 : 30;
        return (1 + 3 * Math.min(5, s.m || 0)) * (1 + Math.min(3, days / 3)) / (1 + 0.4 * (s.s || 0));
      });
      var t = w.reduce(function (a, b) { return a + b; }, 0) * Math.random();
      for (var i = 0; i < pool.length; i++) { t -= w[i]; if (t <= 0 && w[i] > 0) return pool[i]; }
      return pool[Math.floor(Math.random() * pool.length)];
    }
    mount('levels', '<div class="wrap play"><div class="play-board"><div class="board-frame"><div id="b"></div></div>' +
      '<div class="board-tools"><span class="kbd">Drag a piece, or click it and then a square</span><button class="btn btn-quiet" id="flip" type="button">' + icon('flip') + 'Flip board</button></div></div>' +
      '<section class="panel" aria-label="Random positions"><div class="crumb"><a href="#levels-' + op.id + '">' + icon('back') + esc(op.name) + '</a><span id="pcount"></span></div>' +
      '<h1>Random positions</h1><div id="p" class="panel-body" aria-live="polite"></div></section></div>');
    board = makeBoard(document.getElementById('b'), user === 1);
    document.getElementById('flip').onclick = function () { board.flip(); };
    board.el.addEventListener('illegal', function () { shake(board.el); });
    board.onMove = onMove;
    function next() {
      var p = pick();
      recent.push(p.key); if (recent.length > Math.min(6, pool.length - 1)) recent.shift();
      P = { p: p, phase: 'ask', fb: null, hint: false };
      render();
    }
    function answers() { var st = P.p.step; return [st.node].concat(st.siblings.filter(good)); }
    function record(ok) {
      var s = D[P.p.key] || (D[P.p.key] = {});
      s.s = (s.s || 0) + 1; s.t = Date.now(); if (!ok) s.m = (s.m || 0) + 1; else if (s.m) s.m = Math.max(0, s.m - 0.5);
      save();
      var st = P.p.step, info = { right: st.node.san, why: st.node.why, ply: P.p.ply, level: P.p.level };
      U.answer(op.id, P.p.key, ok, info);
      if (ok) session.right++; else session.wrong++;
    }
    function onMove(from, to) {
      if (!P || P.phase === 'done' || P.phase === 'checking') return;
      var st = P.p.step, san = C.san(st.before, { from: from, to: to });
      var hit = answers().filter(function (n) { return C.sq(n.from) === from && C.sq(n.to) === to; })[0];
      if (hit) {
        if (P.phase === 'ask') record(true);
        P.fb = { kind: P.phase === 'wrong' ? 'fixed' : hit === st.node ? 'right' : 'alt', n: hit };
        P.phase = 'done'; P.played = { from: from, to: to }; render(); return;
      }
      var bad = st.siblings.filter(function (n) { return C.sq(n.from) === from && C.sq(n.to) === to; })[0];
      var wrong = function (sf) {
        if (P.phase === 'ask') { record(false); U.addMistake({ op: op.id, sans: P.p.key, wrong: san, right: st.node.san, why: st.node.why, ply: P.p.ply, level: P.p.level }); }
        P.phase = 'wrong'; P.fb = { kind: 'wrong', san: san, bad: bad, sf: sf, played: { from: from, to: to } }; shake(board.el); render();
      };
      if (bad || P.phase === 'wrong') return wrong(null);
      P.phase = 'checking'; P.fb = { kind: 'checking', san: san }; render();
      var at = P;
      sfJudge(st.before, from, to, st, function (v) {
        if (!alive || P !== at) return;
        if (v && v.verdict === 'good') { P.phase = 'ask'; P.fb = { kind: 'also', san: san, sf: v }; render(); return; }
        P.phase = 'ask'; wrong(v);
      });
    }
    function render() {
      var c = document.getElementById('pcount'); if (!c) return;
      c.textContent = pool.length + ' positions';
      var p = P.p, st = p.step, k = p.ply, fb = P.fb;
      var arrows = [], marks = {};
      if (P.phase === 'wrong') { arrows.push({ from: st.from, to: st.to, kind: 'good' }); if (fb.played) arrows.push({ from: fb.played.from, to: fb.played.to, kind: 'bad' }); }
      if (P.hint && P.phase === 'ask') marks[st.from] = 'hint';
      var pos = P.phase === 'done' ? C.apply(st.before, P.played) : st.before;
      var last = P.phase === 'done' ? P.played : p.prev ? { from: p.prev.from, to: p.prev.to } : null;
      coachCtx({ mode: 'quiz', op: op.id, sans: p.key ? p.key.split(' ') : [], next: { san: st.node.san, why: st.node.why, mine: true },
        prev: p.prev ? { san: p.prev.node.san, why: p.prev.node.why } : null, hidden: P.phase === 'ask' || P.phase === 'checking' });
      board.set(pos, { last: last, arrows: arrows, marks: marks, interactive: P.phase !== 'done' && P.phase !== 'checking' });
      Talk.badge(P.phase === 'done' ? P.played.to : P.phase === 'wrong' && fb.played ? fb.played.to : null, P.phase === 'done');
      Talk.score({ num: session.right, sub: 'right, ' + session.wrong + ' wrong', pct: session.right + session.wrong ? 100 * session.right / (session.right + session.wrong) : 0 });
      var moves = (p.key ? p.key.split(' ') : []).map(function (s, i) { return (i % 2 ? '' : (i / 2 + 1) + '.') + s; }).join(' ');
      var h = '<p class="mix-moves" aria-label="Moves so far">' + (moves ? esc(moves) : 'Starting position') + '</p>';
      if (p.prev) h += '<div class="coach"><span class="label">' + icon('info') + (user ? 'White' : 'Black') + ' just played ' + esc(label(k - 1, p.prev.node.san)) + '</span>' + (P.phase !== 'ask' ? '<p class="coach-why">' + esc(p.prev.node.why || '') + '</p>' : '') + '</div>';
      if (P.phase === 'ask' && (!fb || fb.kind !== 'also')) {
        h += '<div class="coach coach-turn"><div class="coach-top"><span>Your move</span></div><p class="coach-why">' + (P.hint ? 'The orange square is the piece to move. Where does it go?' : 'What does your repertoire play here?') + '</p></div>';
      } else if (fb && fb.kind === 'checking') {
        h += '<div class="coach"><span class="label">' + icon('info') + 'Checking ' + esc(label(k, fb.san)) + ' with ' + (OL.engineName === 'built-in' ? 'the engine' : 'Stockfish') + '…</span></div>';
      } else if (fb && fb.kind === 'also') {
        h += '<div class="coach is-also"><span class="label">' + icon('info') + esc(sfTitle(label(k, fb.san), fb.sf)) + '</span><p class="coach-why">' + sfText(fb.san, st.node.san, fb.sf) + '</p><p class="coach-why">No mistake counted. Now find the move your repertoire plays.</p></div>';
      } else if (fb && fb.kind === 'wrong') {
        h += '<div class="coach is-wrong"><span class="label">' + icon('x') + (fb.bad ? esc(label(k, fb.bad.san)) + ' is a ' + RATING[fb.bad.rating].toLowerCase() : fb.sf ? esc(sfTitle(label(k, fb.san), fb.sf)) : 'Not your repertoire move') + '</span>' +
          (fb.bad ? '<p class="coach-why">' + esc(fb.bad.why || '') + '</p>' : fb.sf ? '<p class="coach-why">' + sfText(fb.san, st.node.san, fb.sf) + '</p>' : '') +
          '<p class="coach-why">Your move here is <b>' + esc(label(k, st.node.san)) + '</b> (green arrow): ' + esc(st.node.why || '') + ' Play it to continue.</p></div>';
      } else if (P.phase === 'done') {
        h += '<div class="coach is-correct"><span class="label">' + icon('check') + esc(label(k, fb.n.san)) + (fb.kind === 'fixed' ? ', now you have it' : fb.kind === 'alt' ? ' is also in your repertoire' : ' is right') + '</span><p class="coach-why">' + esc(fb.n.why || '') + '</p>' +
          '<p class="coach-why sub">From ' + esc(p.lines.slice(0, 2).join(', ')) + (p.lines.length > 2 ? ' and ' + (p.lines.length - 2) + ' more' : '') + '.</p></div>';
      }
      if (P.phase === 'done') h += '<div class="actionbar sticky"><a class="btn" href="#mix-' + op.id + '">Play a full line</a><button class="btn btn-go grow" id="pnext" type="button">Next position' + icon('next') + '</button></div>';
      else h += '<div class="actionbar sticky"><button class="btn" id="pskip" type="button">Skip</button><button class="btn btn-go grow" id="phint" type="button"' + (P.phase !== 'ask' ? ' disabled' : '') + '>Give me a hint</button></div>';
      h += '<p class="sub">' + pool.length + ' positions from ' + (!done && learnedAny ? 'the lines you have learned' : 'every line of this opening') + '. The ones you miss come back more often.</p>';
      document.getElementById('p').innerHTML = h;
      var q = function (id) { return document.getElementById(id); };
      if (q('pnext')) { q('pnext').onclick = next; }
      if (q('phint')) q('phint').onclick = function () { P.hint = true; render(); };
      if (q('pskip')) q('pskip').onclick = next;
    }
    var onKey = function (e) {
      if (!P || P.phase !== 'done' || e.altKey || e.ctrlKey || e.metaKey) return;
      var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable || (t.closest && t.closest('.board')))) return;
      if (e.key === 'Enter' || e.key === 'ArrowRight') { if (t && t.tagName === 'BUTTON' && e.key === 'Enter') return; e.preventDefault(); next(); }
    };
    document.addEventListener('keydown', onKey);
    next();
    return function () { alive = false; document.removeEventListener('keydown', onKey); };
  }

  // ---------- Random opponent: they can play any move from your repertoire ----------
  // Lessons are fixed lines. Here the opponent picks among all the moves your repertoire covers, so you never
  // know which line is coming. Positions you miss, and lines you have not met yet, come up more often.
  var MIX_KEY = 'openingLab.mix.v1';
  function mixLoad() { try { return JSON.parse(localStorage.getItem(MIX_KEY)) || {}; } catch (e) { return {}; } }
  function mixSave(d) { try { localStorage.setItem(MIX_KEY, JSON.stringify(d)); } catch (e) {} }
  function mixView(opId) {
    var op = L.opening(opId), user = userIdx(op), me = op.userSide === 'white' ? 'w' : 'b';
    rememberOpening(op.id);
    var all = mixLoad(), D = all[op.id] || (all[op.id] = { miss: {}, pick: {}, lines: {}, games: 0 });
    var good = function (n) { return n.rating === 'best' || n.rating === 'good' || n.rating === 'gambit'; };
    var leaves = 0; (function c(k) { k.forEach(function (n) { if (!n.replies.length) leaves++; c(n.replies); }); })(op.tree);
    // misses anywhere below a node, so the opponent steers toward your weak lines
    function subMiss(n, path) { var key = path.concat(n.san).join(' '), m = D.miss[key] || 0; n.replies.forEach(function (r) { m += subMiss(r, path.concat(n.san)); }); return m; }
    // every line about equally likely (so a move that leads to many lines comes up more often),
    // more often where you made mistakes, less often where you have just been
    function lines(n) { return n._lines || (n._lines = n.replies.length ? n.replies.reduce(function (a, r) { return a + lines(r); }, 0) : 1); }
    function choose(kids, path) {
      var key = path.join(' ');
      var w = kids.map(function (n) { return lines(n) * (1 + 2 * Math.min(5, subMiss(n, path))) / (1 + 0.5 * (D.pick[key + '>' + n.san] || 0)); });
      var t = w.reduce(function (a, b) { return a + b; }, 0) * Math.random();
      for (var i = 0; i < kids.length; i++) { t -= w[i]; if (t <= 0) return kids[i]; }
      return kids[kids.length - 1];
    }
    var G, timer = null, board, alive = true, session = { games: 0, right: 0, wrong: 0 };
    mount('levels', '<div class="wrap play"><div class="play-board"><div class="board-frame"><div id="b"></div></div>' +
      '<div class="board-tools"><span class="kbd">Drag a piece, or click it and then a square</span><button class="btn btn-quiet" id="flip" type="button">' + icon('flip') + 'Flip board</button></div></div>' +
      '<section class="panel" aria-label="Random opponent"><div class="crumb"><a href="#levels-' + op.id + '">' + icon('back') + esc(op.name) + '</a><span id="mcount"></span></div>' +
      '<h1>Random full lines</h1><div id="p" class="panel-body" aria-live="polite"></div></section></div>');
    board = makeBoard(document.getElementById('b'), user === 1);
    document.getElementById('flip').onclick = function () { board.flip(); };
    board.el.addEventListener('illegal', function () { shake(board.el); });
    board.onMove = onMove;

    function newGame() {
      clearTimeout(timer);
      G = { pos: C.start(), path: [], nodes: [], kids: op.tree, phase: 'play', fb: null, hint: false, last: null, misses: 0 };
      render(); next();
    }
    function mine() { return G.path.length % 2 === user; }
    function options() { return G.kids.filter(good); }
    function play(n) {
      var m = C.legal(G.pos).filter(function (x) { return C.name(x.from) === n.from && C.name(x.to) === n.to && C.san(G.pos, x) === n.san; })[0];
      G.pos = C.apply(G.pos, m); G.last = m; G.path.push(n.san); G.nodes.push(n); G.kids = n.replies;
    }
    function next() {
      clearTimeout(timer);
      var done = !G.kids.length || (mine() && !options().length);
      if (done) return finish();
      if (!mine()) timer = setTimeout(function () {
        if (!alive) return;
        var key = G.path.join(' '), n = choose(G.kids, G.path);
        D.pick[key + '>' + n.san] = (D.pick[key + '>' + n.san] || 0) + 1; mixSave(all);
        var ply = G.path.length; play(n);
        G.fb = { kind: 'theirs', n: n, ply: ply, prev: G.fb && (G.fb.kind === 'correct' || G.fb.kind === 'fixed') ? G.fb : null };
        render(); next();
      }, spd(G.path.length ? 800 : 400));
    }
    function finish() {
      var n = G.nodes[G.nodes.length - 1], name = n && n.line || '';
      G.phase = 'done';
      session.games++; D.games = (D.games || 0) + 1;
      if (name) D.lines[name] = (D.lines[name] || 0) + 1;
      mixSave(all); render();
    }
    function onMove(from, to) {
      if (G.phase === 'done' || !mine()) return;
      var opts = options(), key = G.path.join(' '), ply = G.path.length;
      var hit = opts.filter(function (n) { return C.sq(n.from) === from && C.sq(n.to) === to; })[0];
      if (hit) {
        if (G.phase === 'wrong') G.fb = { kind: 'fixed', n: hit, ply: ply };
        else { session.right++; G.fb = { kind: 'correct', n: hit, ply: ply }; }
        react('good');
        G.phase = 'play'; G.hint = false; play(hit); render(); next(); return;
      }
      var main = opts[0], bad = G.kids.filter(function (n) { return C.sq(n.from) === from && C.sq(n.to) === to; })[0];
      var san = C.san(G.pos, { from: from, to: to });
      var wrong = function (sf) {
        if (G.phase !== 'wrong') { session.wrong++; G.misses++; D.miss[key] = (D.miss[key] || 0) + 1; mixSave(all); }
        G.phase = 'wrong'; G.fb = { kind: 'wrong', san: san, ply: ply, main: main, bad: bad, sf: sf, played: { from: from, to: to } };
        shake(board.el); render();
      };
      if (bad) { react('mistake'); return wrong(null); }
      G.fb = { kind: 'checking', san: san, ply: ply }; render();
      var at = G.path.join(' '), before = G.pos;
      sfJudge(before, from, to, { from: C.sq(main.from), to: C.sq(main.to) }, function (v) {
        if (!alive || G.path.join(' ') !== at) return;
        if (v && v.verdict === 'good') { G.fb = { kind: 'also', san: san, ply: ply, main: main, sf: v }; render(); return; }
        wrong(v);
      });
    }
    function render() {
      var mc = document.getElementById('mcount'); if (!mc) return;
      mc.textContent = session.games ? plural(session.games, 'game') + ' played' : '';
      var opts = G.phase !== 'done' && mine() ? options() : [], main = opts[0], arrows = [], marks = {};
      if (G.phase === 'wrong' && main) { arrows.push({ from: C.sq(main.from), to: C.sq(main.to), kind: 'good' }); arrows.push({ from: G.fb.played.from, to: G.fb.played.to, kind: 'bad' }); }
      else if (G.last) arrows.push({ from: G.last.from, to: G.last.to });
      if (G.hint && main) marks[C.sq(main.from)] = 'hint';
      var prevNode = G.nodes[G.nodes.length - 1];
      coachCtx({ mode: 'quiz', op: op.id, sans: G.path.slice(), next: main ? { san: main.san, why: main.why, mine: true } : null,
        prev: prevNode && !mine() ? null : prevNode ? { san: prevNode.san, why: prevNode.why } : null, hidden: G.phase !== 'wrong' && !!main });
      board.set(G.pos, { last: G.last, arrows: arrows, marks: marks, interactive: G.phase !== 'done' && mine() });
      var gk = G.fb && G.fb.kind; Talk.badge(G.phase === 'wrong' && G.fb.played ? G.fb.played.to : (gk === 'correct' || gk === 'fixed') && G.last ? G.last.to : null, G.phase !== 'wrong');
      Talk.score({ num: session.right, sub: 'right, ' + session.wrong + ' wrong', pct: session.right + session.wrong ? 100 * session.right / (session.right + session.wrong) : 0 });

      var moves = G.path.map(function (s, i) { return (i % 2 ? '' : (i / 2 + 1) + '.') + s; }).join(' ');
      var h = '<p class="sub">Your opponent can play <b>any</b> move your repertoire covers, so you never know which line is coming. Lines you miss come back more often.</p>';
      h += '<p class="mix-moves" aria-label="Moves so far">' + (moves ? esc(moves) : 'Starting position') + '</p>';
      var fb = G.fb;
      if (fb && fb.kind === 'theirs') {
        if (fb.prev) h += '<div class="coach is-correct"><span class="label">' + icon('check') + esc(label(fb.prev.ply, fb.prev.n.san)) + ' is right</span></div>';
        h += '<div class="coach' + (fb.n.rating === 'blunder' || fb.n.rating === 'dubious' ? ' is-wrong' : '') + '"><span class="label">' + icon('info') + 'They played ' + esc(label(fb.ply, fb.n.san)) +
          (fb.n.rating === 'blunder' || fb.n.rating === 'dubious' ? ', a ' + RATING[fb.n.rating].toLowerCase() + '. Punish it!' : '') + '</span><p class="coach-why">' + esc(fb.n.why || '') + '</p></div>';
      } else if (fb && (fb.kind === 'correct' || fb.kind === 'fixed')) {
        h += '<div class="coach is-correct"><span class="label">' + icon('check') + esc(label(fb.ply, fb.n.san)) + (fb.kind === 'correct' ? ' is right' : ', now you have it') + '</span><p class="coach-why">' + esc(fb.n.why || '') + '</p></div>';
      } else if (fb && fb.kind === 'checking') {
        h += '<div class="coach"><span class="label">' + icon('info') + 'Checking ' + esc(label(fb.ply, fb.san)) + ' with ' + (OL.engineName === 'built-in' ? 'the engine' : 'Stockfish') + '…</span></div>';
      } else if (fb && fb.kind === 'also') {
        h += '<div class="coach is-also"><span class="label">' + icon('info') + esc(sfTitle(label(fb.ply, fb.san), fb.sf)) + '</span><p class="coach-why">' + sfText(fb.san, fb.main.san, fb.sf) +
          '</p><p class="coach-why">No mistake counted. Your repertoire plays ' + esc(fb.main.san) + ', so play that to continue.</p></div>';
      } else if (fb && fb.kind === 'wrong') {
        h += '<div class="coach is-wrong"><span class="label">' + icon('x') + (fb.bad ? esc(label(fb.ply, fb.bad.san)) + ' is a ' + RATING[fb.bad.rating].toLowerCase() : fb.sf ? esc(sfTitle(label(fb.ply, fb.san), fb.sf)) : 'Not your repertoire move') + '</span>' +
          (fb.bad ? '<p class="coach-why">' + esc(fb.bad.why || '') + '</p>' : fb.sf ? '<p class="coach-why">' + sfText(fb.san, fb.main.san, fb.sf) + '</p>' : '') +
          '<p class="coach-why">Your move here is <b>' + esc(label(fb.ply, fb.main.san)) + '</b> (green arrow): ' + esc(fb.main.why || '') + ' Play it to continue.</p></div>';
      }
      if (G.phase === 'done') {
        var last = G.nodes[G.nodes.length - 1], name = last && last.line;
        var met = Object.keys(D.lines).length;
        h += '<div class="coach is-correct"><span class="label">' + icon('check') + 'End of the line' + (name ? ': ' + esc(name) : '') + '</span><p class="coach-why">' +
          (G.misses ? 'You made ' + G.misses + (G.misses === 1 ? ' mistake' : ' mistakes') + ' in this game; this line will come back more often.' : 'No mistakes in this game.') +
          ' You have met ' + met + ' of the ' + leaves + ' lines in this repertoire.</p></div>' +
          '<div class="actionbar sticky"><a class="btn" href="#levels-' + op.id + '">All levels</a><button class="btn btn-go grow" id="again" type="button">Next game</button></div>';
      } else if (mine()) {
        if (!fb || fb.kind === 'theirs' || fb.kind === 'correct' || fb.kind === 'fixed') h += '<div class="coach coach-turn"><div class="coach-top"><span>Your move</span></div><p class="coach-why">' + (G.hint ? 'The orange square is the piece to move. Where does it go?' : 'What does your repertoire play here?') + '</p></div>';
        h += '<div class="actionbar sticky"><button class="btn" id="restart" type="button">New game</button><button class="btn btn-go grow" id="hint" type="button">Give me a hint</button></div>';
      } else {
        h += '<p class="sub">Your opponent is choosing a move…</p>';
      }
      document.getElementById('p').innerHTML = h;
      var q = function (id) { return document.getElementById(id); };
      if (q('again')) q('again').onclick = newGame;
      if (q('restart')) q('restart').onclick = newGame;
      if (q('hint')) q('hint').onclick = function () { G.hint = true; render(); };
    }
    newGame();
    return function () { alive = false; clearTimeout(timer); };
  }

  function relDay(d) {
    var days = Math.round((d - Date.now()) / L.DAY);
    return days <= 0 ? 'today' : days === 1 ? 'tomorrow' : 'in ' + days + ' days';
  }
  // Opening groups: White repertoires, and Black defences by White's first move.
  function groupOf(o) {
    if (o.userSide === 'white') return 'Openings for White';
    return 'Defences against 1. ' + o.tree[0].san;
  }
  function groups(list) {
    var out = [], idx = {};
    list.forEach(function (o) { var g = groupOf(o); if (!(g in idx)) { idx[g] = out.length; out.push({ name: g, items: [] }); } out[idx[g]].items.push(o); });
    return out;
  }
  function pickerHtml(view, opId) {
    return '<div class="picker"><label for="op-pick">Opening</label><span class="select"><select id="op-pick">' + groups(OL.OPENINGS).map(function (g) {
      return '<optgroup label="' + esc(g.name) + '">' + g.items.map(function (o) { return '<option value="' + o.id + '"' + (o.id === opId ? ' selected' : '') + '>' + esc(o.name) + '</option>'; }).join('') + '</optgroup>';
    }).join('') + '</select></span><a class="btn btn-quiet" href="#openings">See all openings</a></div>';
  }
  function bindPicker(view) {
    var s = document.getElementById('op-pick');
    s.onchange = function () { location.hash = '#' + view + '-' + s.value; };
  }

  // ---------- Opening catalogue ----------
  // the position an opening is named after (its defining moves), for the card thumbnails
  var opPosCache = {};
  function openingPos(o) {
    if (opPosCache[o.id]) return opPosCache[o.id];
    var pos = C.start();
    String(o.moves || '').split(/\s+/).map(function (t) { return t.replace(/^\d+\.+/, '').replace(/[+#!?]/g, ''); }).filter(Boolean).some(function (san) {
      var m = C.legal(pos).filter(function (x) { return C.san(pos, x).replace(/[+#]/g, '') === san; })[0];
      if (!m) return true;
      pos = C.apply(pos, m); return false;
    });
    return (opPosCache[o.id] = pos);
  }
  function catalogHtml() {
    return '<div class="cat-tools"><div class="seg" role="group" aria-label="Show openings for">' +
      ['all', 'mine', 'white', 'black'].map(function (f) { return '<button type="button" data-side="' + f + '" aria-pressed="' + (f === 'all') + '">' + { all: 'All', mine: 'My openings', white: 'I play White', black: 'I play Black' }[f] + '</button>'; }).join('') +
      '</div><label class="search"><span class="visually-hidden">Search openings</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input type="search" id="cat-q" placeholder="Search, e.g. Sicilian or d4" autocomplete="off"></label></div><div id="cat-list"></div>';
  }
  function bindCatalog() {
    var side = 'all', q = '';
    var list = document.getElementById('cat-list');
    function draw() {
      var ql = q.trim().toLowerCase();
      var shown = OL.OPENINGS.filter(function (o) {
        return (side === 'all' || (side === 'mine' ? U.isFav(o.id) : o.userSide === side)) && (!ql || (o.name + ' ' + o.moves + ' ' + o.intro + (OL.I18n.on ? ' ' + OL.I18n.t(o.name) + ' ' + OL.I18n.t(o.intro) : '')).toLowerCase().indexOf(ql) >= 0);
      });
      if (!shown.length) { list.innerHTML = side === 'mine' && !ql ? '<p class="cat-empty">No favourites yet. Tap the star next to an opening to add it to My openings.</p>' : '<p class="cat-empty">No opening matches “' + esc(q) + '”. Try a name like “Gambit” or a move like “c4”.</p>'; return; }
      list.innerHTML = groups(shown).map(function (g) {
        return '<section class="cat-group"><h3>' + esc(g.name) + ' <span class="cat-n">' + g.items.length + '</span></h3><div class="op-cards">' + g.items.map(function (o) {
          var ls = L.levels(o.id), passed = ls.filter(function (_, i) { return L.status(o.id, i).passed; }).length;
          return '<article class="op-card">' +
            '<div class="op-thumb">' + miniBoard(openingPos(o), o.userSide === 'black', o.name + ' after ' + o.moves) + '</div>' +
            '<div class="op-body"><div class="op-head"><h4 class="op-name"><a class="op-link" href="#levels-' + o.id + '">' + esc(o.name) + '</a></h4><span class="op-fav">' + starBtn(o) + '</span></div>' +
            '<div class="op-meta"><span class="side">' + SIDE_ICON(o.userSide === 'white') + sideName(o) + '</span><span class="op-moves">' + esc(o.moves) + '</span></div>' +
            '<p class="op-intro">' + esc(o.intro) + '</p>' +
            '<div class="op-foot"><span class="op-prog"><span>' + (passed ? passed + ' of ' + ls.length + ' levels' : ls.length + ' levels') + '</span><span class="meter"><span style="width:' + Math.round(100 * passed / ls.length) + '%"></span></span></span>' +
            '<span class="op-cta" aria-hidden="true">' + (passed ? 'Continue' : 'Start') + icon('next') + '</span></div></div></article>';
        }).join('') + '</div></section>';
      }).join('');
    }
    list.addEventListener('click', function (e) { if (side === 'mine' && e.target.closest('[data-fav]')) setTimeout(draw, 0); });
    document.querySelectorAll('[data-side]').forEach(function (b) {
      b.onclick = function () {
        side = b.dataset.side;
        document.querySelectorAll('[data-side]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
        draw();
      };
    });
    document.getElementById('cat-q').oninput = function (e) { q = e.target.value; draw(); };
    draw();
  }
  function openingsView() {
    mount('openings', '<div class="wrap"><div class="page-head">' + Talk.hello('Choose your opening', OL.OPENINGS.length + ' openings, for White and for Black. I teach you every line, then I quiz you.') + '</div>' + catalogHtml() + '</div>');
    bindCatalog();
  }

  // ---------- Stockfish's verdict on a move the lesson does not cover ----------
  // A repertoire teaches one good move; other moves can be just as good. Ask Stockfish instead of calling them wrong.
  var judgeEngine = null;
  function sfJudge(pos, from, to, lesson, cb) {
    if (!OL.makeEngine) return cb(null);
    if (!judgeEngine) judgeEngine = OL.makeEngine();
    react('checking');
    var cb0 = cb; cb = function (v) { react(v ? (v.verdict === 'good' ? 'also' : v.verdict) : 'mistake'); cb0(v); };
    judgeEngine.analyse(pos, 1800, function (r, done) {
      if (!done) return;
      var rows = (r && r.moves) || [], best = rows[0];
      var pick = function (f, t) { return rows.filter(function (x) { return x.from === f && x.to === t; })[0]; };
      var mine = pick(from, to), les = pick(lesson.from, lesson.to) || best;
      if (!best || !mine) return cb(null);
      var after = C.apply(pos, { from: from, to: to }), rep = null;
      if (mine.reply) { var rl = C.legal(after).filter(function (l) { return l.from === mine.reply.from && l.to === mine.reply.to; })[0]; if (rl) rep = C.san(after, rl); }
      var vsLesson = les.score - mine.score, vsBest = best.score - mine.score;
      cb({ verdict: vsLesson <= 30 || vsBest <= 35 ? 'good' : vsBest < 120 ? 'inaccurate' : 'mistake', loss: Math.max(0, vsLesson), reply: rep,
        mine: mine.score, lesson: les.score, engine: r.engine || OL.engineName || 'The engine' });
    });
  }
  function sfPawns(cp) { return Math.abs(cp) > 90000 ? (cp > 0 ? 'mate' : 'getting mated') : (cp >= 0 ? '+' : '−') + (Math.abs(cp) / 100).toFixed(1); }
  function sfTitle(san, v) { return v.verdict === 'good' ? san + ' is also a good move' : v.verdict === 'inaccurate' ? san + ' is playable, but not the best' : san + ' is a mistake'; }
  function sfText(san, lessonSan, v) {
    var name = /Stockfish/.test(v.engine) ? esc(v.engine) : 'The engine';
    if (v.verdict === 'good') return name + ' rates ' + esc(san) + ' about the same as ' + esc(lessonSan) + ' (' + sfPawns(v.mine) + ' against ' + sfPawns(v.lesson) + ' for you). It is a fine move; this lesson just teaches a different one.';
    if (v.verdict === 'inaccurate') return name + ' prefers ' + esc(lessonSan) + '. After ' + esc(san) + (v.reply ? ' and ' + esc(v.reply) : '') + ' you give away about ' + (v.loss / 100).toFixed(1) + ' of a pawn (' + sfPawns(v.mine) + ' instead of ' + sfPawns(v.lesson) + ').';
    return name + ' answers ' + esc(san) + ' with ' + (v.reply ? '<b>' + esc(v.reply) + '</b>' : 'a strong reply') + ', and you are worse off by about ' + (v.loss / 100).toFixed(1) + ' pawns (' + sfPawns(v.mine) + ' instead of ' + sfPawns(v.lesson) + ').';
  }

  // ---------- Learn (guided) ----------
  // Like a Chessable/Lichess lesson: the computer plays the opponent's moves and explains them;
  // on your turn an arrow shows the move and why, and you play it on the board.
  function learnView(opId, i) {
    var op = L.opening(opId), ls = L.levels(op.id), lvl = ls[i];
    if (!lvl) { location.hash = '#levels-' + op.id; return; }
    rememberOpening(op.id); U.visit(op.id, { view: 'learn', i: i });
    var k = 0, user = userIdx(op), timer = null, note = null, len = lvl.steps.length, doneSaid = false;
    var who = function (ply) { return ply % 2 === user ? 'You' : (ply % 2 === 0 ? 'White' : 'Black'); };
    mount('levels', '<div class="wrap play"><div class="play-board"><div class="board-frame"><div id="b"></div></div>' +
      '<div class="board-tools"><span class="kbd">Follow the arrow: drag the piece, or click it and then the square</span><button class="btn btn-quiet" id="flip" type="button">' + icon('flip') + 'Flip board</button></div></div>' +
      '<section class="panel" aria-label="Lesson"><div class="crumb"><a href="#levels-' + op.id + '">' + icon('back') + esc(op.name) + '</a><span>Level ' + (i + 1) + ' of ' + ls.length + (lvl.watch ? ', trap lesson' : ', learn') + '</span></div>' +
      '<h1>' + esc(lvl.name) + '</h1><div class="steps" id="steps"></div><div id="p" class="panel-body" aria-live="polite"></div></section></div>');
    var board = makeBoard(document.getElementById('b'), op.userSide === 'black');
    document.getElementById('flip').onclick = function () { board.flip(); };
    board.el.addEventListener('illegal', function () { shake(board.el); });
    var p = document.getElementById('p'), stepsEl = document.getElementById('steps');
    stepsEl.innerHTML = lvl.steps.map(function () { return '<span></span>'; }).join('');

    function ownDone(n) { var c = 0; for (var j = 0; j < n; j++) if (j % 2 === user) c++; return c; }
    function userTurn() { return k < len && k % 2 === user; }
    // after your move the lesson waits, so you can read why it is good; the opponent replies when you press Next
    function waiting() { return k > 0 && k < len && !userTurn() && (k - 1) % 2 === user; }
    function auto() {
      clearTimeout(timer);
      if (k < len && !userTurn() && !waiting()) timer = setTimeout(function () { k++; render(); auto(); }, spd(k === 0 ? 700 : 1100));
    }
    // reading timer: after your move the lesson goes on by itself once you had time to read why (Settings: "Next move by itself")
    var readT = null, readEnd = 0, readLeft = 0, readPaused = false;
    function readMs() {
      var st = lvl.steps[k - 1], words = st ? (st.node.why || '').split(/\s+/).length : 0;
      var f = { slow: 1.5, normal: 1, fast: 0.65 }[U.settings().speed] || 1;
      return Math.round(Math.min(16000, Math.max(3500, 1600 + words * 330)) * f);
    }
    function autoNextOn() { return U.settings().autoNext !== false; }
    function startRead(ms) {
      clearTimeout(readT); readT = null;
      var b = document.getElementById('nextmove');
      if (!waiting() || !autoNextOn() || !b) return;
      readLeft = ms; readEnd = Date.now() + ms;
      b.classList.add('is-timed'); b.style.setProperty('--read', ms + 'ms'); b.classList.toggle('is-paused', readPaused);
      if (readPaused) return;
      readT = setTimeout(function tick() {
        var a = document.activeElement;   // never jump while you type a question to the coach
        if (document.querySelector('.panel.tk-chat') || a && (a.tagName === 'TEXTAREA' || a.tagName === 'INPUT')) { readT = setTimeout(tick, 1000); return; }
        goNext();
      }, ms);
    }
    function togglePause() {
      readPaused = !readPaused;
      var b = document.getElementById('nextmove'), pb = document.getElementById('readpause');
      if (readPaused) { clearTimeout(readT); readLeft = Math.max(0, readEnd - Date.now()); }
      if (pb) { pb.innerHTML = icon(readPaused ? 'play' : 'pause') + '<span class="visually-hidden">' + (readPaused ? 'Go on by itself' : 'Pause') + '</span>'; pb.setAttribute('aria-pressed', readPaused ? 'true' : 'false'); pb.title = readPaused ? 'Go on by itself' : 'Pause, I am still reading'; }
      if (b) b.classList.toggle('is-paused', readPaused);
      if (!readPaused) { readEnd = Date.now() + readLeft; readT = setTimeout(goNext, readLeft); }
    }
    function goNext() { clearTimeout(readT); readT = null; if (!waiting()) return; k++; note = null; render(); auto(); }
    var onKey = function (e) {
      if (!waiting() || e.altKey || e.ctrlKey || e.metaKey) return;
      var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable || (t.closest && t.closest('.board')))) return;
      if (e.key === 'Enter' || e.key === 'ArrowRight' || e.key === ' ') { if (t && t.tagName === 'BUTTON' && e.key !== 'ArrowRight') return; e.preventDefault(); goNext(); }
    };
    document.addEventListener('keydown', onKey);
    board.onMove = function (from, to) {
      var st = lvl.steps[k];
      if (!userTurn()) return;
      if (from === st.from && to === st.to) { note = null; k++; react('good'); render(); auto(); return; }
      var sib = st.siblings.filter(function (n) { return C.sq(n.from) === from && C.sq(n.to) === to; })[0];
      if (sib) { note = { kind: sib.rating === 'blunder' || sib.rating === 'dubious' ? 'wrong' : 'also', sib: sib }; react(note.kind === 'also' ? 'also' : 'mistake'); shake(board.el); render(); return; }
      var san = C.san(st.before, { from: from, to: to }), atK = k;
      note = { kind: 'checking', san: san }; render();
      sfJudge(st.before, from, to, st, function (v) {
        if (k !== atK || !note || note.san !== san) return;
        note = v ? { kind: 'sf', san: san, v: v } : { kind: 'wrong' };
        if (!v || v.verdict !== 'good') shake(board.el);
        render();
      });
    };
    function moveCard(ply, extra) {
      var s = lvl.steps[ply];
      return '<div class="coach' + (extra || '') + '"><div class="coach-top"><span>' + (ply % 2 === user ? 'You played' : who(ply) + ' played') + '</span>' + chip(s.node.rating) + '</div>' +
        '<div class="coach-move coach-move-s">' + esc(label(ply, s.node.san)) + '</div><p class="coach-why">' + esc(s.node.why) + '</p></div>';
    }
    function render() {
      var st = lvl.steps[k], last = lastOf(lvl, k), yours = userTurn();
      var arrows = yours ? [{ from: st.from, to: st.to, kind: st.node.rating === 'blunder' || st.node.rating === 'dubious' ? 'bad' : 'move' }] : [];
      coachCtx({ mode: 'lesson', op: op.id, sans: lvl.steps.slice(0, k).map(function (x) { return x.node.san; }), next: st ? { san: st.node.san, why: st.node.why, mine: yours } : null, prev: k ? { san: lvl.steps[k - 1].node.san, why: lvl.steps[k - 1].node.why } : null });
      board.set(posAfter(lvl, k), { last: last, arrows: arrows, interactive: yours });
      Talk.badge(waiting() || (k >= len && k > 0 && (k - 1) % 2 === user) ? lvl.steps[k - 1].to : null, true);
      Talk.score({ num: ownDone(k) + ' of ' + ownDone(len), sub: lvl.watch ? 'moves played' : 'moves learned', next: i + 1 < ls.length ? i + 2 : null });
      [].forEach.call(stepsEl.children, function (s, j) { s.className = j < k ? 'on' : ''; });
      var h = '';
      if (k === 0 && !yours) h += '<div class="coach"><div class="coach-top">You play ' + sideName(op) + '</div><p class="coach-why">White moves first. Watch the board: the computer plays White’s moves and explains them, and tells you what to play.</p></div>';
      // what the opponent just played, with its reason and the other replies they could have chosen
      if (k > 0 && (k - 1) % 2 !== user) {
        h += moveCard(k - 1);
        var alts = otherLines(ls, lvl, i, k - 1);
        var everyLink = '#explore-' + op.id + '-m-' + lvl.steps.slice(0, k - 1).map(function (s) { return C.name(s.from) + C.name(s.to); }).join('-');
        h += '<details class="whatif"><summary><h2>If ' + who(k - 1) + ' plays something else instead</h2></summary>' + (alts.length ? '<ul>' +
          alts.map(function (a) { return '<li><b>' + esc(label(k - 1, a.san)) + '</b>: you learn the answer in Level ' + (a.i + 1) + ', ' + esc(a.name) + '</li>'; }).join('') + '</ul>' : '') +
          '<a class="btn" href="' + everyLink + '">' + icon('next') + 'See all ' + C.legal(lvl.steps[k - 1].before).length + ' possible moves and your best answer to each</a></details>';
      }
      if (yours) {
        if (note && note.kind === 'checking') {
          h += '<div class="coach"><span class="label">' + icon('info') + 'Checking ' + esc(label(k, note.san)) + ' with ' + (OL.engineName === 'built-in' ? 'the engine' : 'Stockfish') + '…</span></div>';
        } else if (note && note.kind === 'sf') {
          h += '<div class="coach ' + (note.v.verdict === 'good' ? 'is-also' : 'is-wrong') + '"><span class="label">' + icon(note.v.verdict === 'good' ? 'info' : 'x') + esc(sfTitle(label(k, note.san), note.v)) + '</span>' +
            '<p class="coach-why">' + sfText(note.san, st.node.san, note.v) + '</p><p class="coach-why">In this level, play the move shown by the arrow.</p></div>';
        } else if (note) {
          h += note.kind === 'also'
            ? '<div class="coach is-also"><span class="label">' + icon('info') + esc(label(k, note.sib.san)) + ' is also playable</span><p class="coach-why">' + esc(note.sib.why) + ' In this level, play the move shown by the arrow.</p></div>'
            : '<div class="coach is-wrong"><span class="label">' + icon('x') + (note.sib ? esc(label(k, note.sib.san)) + ' is a mistake here' : 'That is not the move') + '</span>' +
              (note.sib ? '<p class="coach-why">' + esc(note.sib.why) + '</p>' : '') + '<p class="coach-why">Play the move shown by the arrow.</p></div>';
        }
        var bad = st.node.rating === 'blunder' || st.node.rating === 'dubious';
        h += '<div class="coach coach-turn' + (bad ? ' is-wrong' : '') + '"><div class="coach-top"><span>' + (bad ? 'Play the mistake to see the trap' : 'Your move') + '</span>' + chip(st.node.rating) + '</div>' +
          '<div class="coach-move">' + esc(label(k, st.node.san)) + '</div><p class="coach-why">' + esc(st.node.why) + '</p>' +
          '<p class="coach-hint">' + icon('next') + 'Play it on the board, following the ' + (bad ? 'red' : 'blue') + ' arrow.</p></div>';
      } else if (waiting()) {
        h += moveCard(k - 1, ' is-correct');
        if (false) h += '<p class="next-hint">' + (autoNextOn() ? who(k) + ' replies when you have had time to read. Press <b>Next</b> (or Enter) to go now, or pause.' : 'Read why, then press <b>Next</b> (or Enter) to see ' + who(k) + '’s reply.') + '</p>';
      } else if (k < len && k > 0) {
        h += '<p class="thinking"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>' + who(k) + ' is replying…</p>';
      } else if (k >= len) {
        if (!doneSaid) { doneSaid = true; react('done'); }
        if ((k - 1) % 2 === user) h += moveCard(k - 1);
        h += '<div class="coach is-done"><span class="label">' + icon('check') + 'You have seen the whole line</span><p class="coach-why">' +
          (lvl.watch ? 'Now you know the trap. Never play that mistake in your games.' : 'Next, play it from memory. The computer will play the other side, and no arrows will help you.') + '</p></div>';
      }
      h += sheetHtml(lvl.steps.slice(0, k).map(function (s) { return s.node.san; }), k - 1, false);
      h += '<div class="actionbar sticky">';
      if (k >= len) {
        h += '<button class="btn" type="button" id="again">' + icon('restart') + 'Watch again</button>' +
          (lvl.watch ? '' : '<a class="btn" href="#play-' + op.id + '-' + i + '">' + icon('cpu') + 'Play it out</a>') +
          '<button class="btn btn-go grow" type="button" id="done">' + (lvl.watch ? 'Got it, mark as seen' : 'Start the quiz') + icon('next') + '</button>';
      } else {
        h += '<button class="btn" type="button" id="takeback"' + (k > (user ? 1 : 0) ? '' : ' disabled') + '>' + icon('back') + 'Take back</button>';
        if (yours) h += '<button class="btn btn-go grow" type="button" id="forme">Play it for me</button>';
        if (waiting()) h += '<button class="btn btn-go grow" type="button" id="nextmove"><span class="read-fill" aria-hidden="true"></span><span class="read-t">Next: ' + who(k) + '’s move' + icon('next') + '</span></button>' +
          (autoNextOn() ? '<button class="btn read-pause" type="button" id="readpause" aria-pressed="' + readPaused + '" title="' + (readPaused ? 'Go on by itself' : 'Pause, I am still reading') + '">' + icon(readPaused ? 'play' : 'pause') + '<span class="visually-hidden">' + (readPaused ? 'Go on by itself' : 'Pause') + '</span></button>' : '');
      }
      h += '</div>';
      p.innerHTML = h;
      var q = function (id) { return document.getElementById(id); };
      speakFirst(p);
      if (q('done')) q('done').onclick = function () { L.markLearned(op.id, lvl); U.practised(); location.hash = lvl.watch ? '#levels-' + op.id : '#quiz-' + op.id + '-' + i; };
      if (q('again')) q('again').onclick = function () { k = 0; note = null; doneSaid = false; render(); auto(); };
      if (q('forme')) q('forme').onclick = function () { note = null; k++; render(); auto(); };
      if (q('nextmove')) { q('nextmove').onclick = goNext; }
      if (q('readpause')) q('readpause').onclick = togglePause;
      clearTimeout(readT); readT = null; if (waiting()) startRead(readMs());
      if (q('takeback')) q('takeback').onclick = function () {
        clearTimeout(timer); clearTimeout(readT); note = null;
        k = yours ? k - 2 : k - 1;           // back to your previous turn
        if (k < user) k = user;
        if (k < 0) k = 0;
        render(); auto();
      };
    }
    render(); auto();
    return function () { clearTimeout(timer); clearTimeout(readT); document.removeEventListener('keydown', onKey); };
  }

  // Lines that leave this one at ply `ply` (one entry per different move).
  function otherLines(ls, lvl, i, ply) {
    var seen = {}, out = [];
    ls.forEach(function (o, j) {
      if (j === i || o.path.length <= ply) return;
      for (var q = 0; q < ply; q++) if (o.path[q] !== lvl.path[q]) return;
      var alt = o.path[ply];
      if (alt === lvl.path[ply] || seen[alt]) return;
      seen[alt] = 1;
      out.push({ san: o.steps[ply].node.san, i: j, name: o.name });
    });
    return out;
  }

  // ---------- Quiz ----------
  function quizView(opId, which) {
    var op = L.opening(opId), ls = L.levels(op.id), user = userIdx(op);
    rememberOpening(op.id); if (which !== 'review') U.visit(op.id, { view: 'quiz', i: +which });
    var rounds;
    if (which === 'review') {
      var pool = L.reviewPool(op.id, -1), due = pool.filter(function (x) { return x.st.due; });
      rounds = (due.length ? due.slice(0, 5) : pool.slice(0, 3)).map(function (x) { return { i: x.i, review: true }; });
      if (!rounds.length) { location.hash = '#levels-' + op.id; return; }
    } else {
      var i0 = +which;
      if (!ls[i0] || ls[i0].watch) { location.hash = '#levels-' + op.id; return; }
      rounds = [{ i: i0, review: false }];
      var extra = L.reviewPool(op.id, i0)[0];
      if (extra) rounds.push({ i: extra.i, review: true });
    }
    var S, timer = null, board;

    function startSession() {
      S = { r: 0, k: 0, mistakes: rounds.map(function () { return 0; }), marks: [], phase: 'play', fb: null, hint: false, results: [] };
      mount('levels', '<div class="wrap play"><div class="play-board"><div class="board-frame"><div id="b"></div></div>' +
        '<div class="board-tools"><span class="kbd">Drag a piece, or click it and then a square</span><button class="btn btn-quiet" id="flip" type="button">' + icon('flip') + 'Flip board</button></div></div>' +
        '<section class="panel" aria-label="Quiz"><div class="crumb"><a href="#levels-' + op.id + '">' + icon('back') + esc(op.name) + '</a><span id="qcount"></span></div>' +
        '<h1 id="qtitle"></h1><div class="steps" id="steps"></div><div id="p" class="panel-body" aria-live="polite"></div></section></div>');
      board = makeBoard(document.getElementById('b'), op.userSide === 'black');
      document.getElementById('flip').onclick = function () { board.flip(); };
      board.onMove = onMove;
      board.el.addEventListener('illegal', function () { shake(board.el); });
      beginRound();
    }
    function lvl() { return ls[rounds[S.r].i]; }
    function beginRound() {
      S.k = 0; S.phase = 'play'; S.fb = null; S.hint = false; S.marks = [];
      document.getElementById('steps').innerHTML = lvl().steps.map(function () { return '<span></span>'; }).join('');
      render(); step();
    }
    function userTurn() { return S.k < lvl().steps.length && S.k % 2 === user; }
    function step() {
      clearTimeout(timer);
      if (S.k >= lvl().steps.length) { timer = setTimeout(endRound, spd(700)); return; }
      if (!userTurn()) timer = setTimeout(function () { S.k++; S.fb = S.fb && S.fb.kind === 'correct' ? S.fb : null; render(); step(); }, spd(700));
    }
    function onMove(from, to) {
      var st = lvl().steps[S.k], posKey = lvl().steps.slice(0, S.k).map(function (x) { return x.node.san; }).join(' ');
      var info = { right: st.node.san, why: st.node.why, ply: S.k, level: rounds[S.r].i };
      if (from === st.from && to === st.to) {
        if (S.phase !== 'wrong') { S.marks[S.k] = 'ok'; U.answer(op.id, posKey, true, info); var mk = U.mistakes(op.id).filter(function (m) { return m.sans === posKey; })[0]; if (mk) U.mistakeAnswer(mk.key, true); }
        S.fb = S.phase === 'wrong' ? { kind: 'fixed', step: st } : { kind: 'correct', step: st };
        S.phase = 'play'; S.hint = false; S.k++;
        render(); step(); return;
      }
      var sib = st.siblings.filter(function (n) { return C.sq(n.from) === from && C.sq(n.to) === to; })[0];
      if (sib && sib.rating !== 'blunder' && sib.rating !== 'dubious') {
        var where = otherLines(ls, lvl(), rounds[S.r].i, S.k).filter(function (a) { return a.san === sib.san; })[0];
        S.fb = { kind: 'also', san: sib.san, where: where };
        render(); return;
      }
      if (!sib && !S.checking) {
        // not in the repertoire at all: let Stockfish decide whether it is really a mistake
        var san = C.san(st.before, { from: from, to: to }), atR = S.r, atK = S.k;
        S.checking = true; S.fb = { kind: 'checking', san: san }; render();
        sfJudge(st.before, from, to, st, function (v) {
          S.checking = false;
          if (S.r !== atR || S.k !== atK) return;
          if (v && v.verdict === 'good') { S.fb = { kind: 'also', san: san, sf: v, lesson: st.node.san }; render(); return; }
          miss(st, posKey, info, from, to, null, v);
        });
        return;
      }
      if (S.checking) return;
      miss(st, posKey, info, from, to, sib, null);
    }
    function miss(st, posKey, info, from, to, sib, sf) {
      if (S.phase !== 'wrong') {
        S.mistakes[S.r]++; S.marks[S.k] = 'miss';
        U.answer(op.id, posKey, false, info);
        U.addMistake({ op: op.id, sans: posKey, wrong: C.san(st.before, { from: from, to: to }), right: st.node.san, why: st.node.why, ply: S.k, level: rounds[S.r].i });
      }
      S.phase = 'wrong';
      S.fb = { kind: 'wrong', step: st, played: { from: from, to: to }, sib: sib, sf: sf, san: C.san(st.before, { from: from, to: to }) };
      shake(board.el);
      render();
      if (S.mistakes[S.r] >= 3 && !rounds[S.r].failedShown) { rounds[S.r].failedShown = true; }
    }
    function endRound() {
      var rd = rounds[S.r], m = S.mistakes[S.r];
      L.record(op.id, ls[rd.i], m);
      S.results.push({ i: rd.i, review: rd.review, mistakes: m, stars: L.starsFor(m) });
      if (S.r < rounds.length - 1) { S.phase = 'between'; render(); }
      else results();
    }
    function render() {
      var lv = lvl(), rd = rounds[S.r], k = S.k, st = lv.steps[k];
      var tr = Math.max(0, 3 - S.mistakes[S.r]);
      document.getElementById('qcount').innerHTML = (rounds.length > 1 ? 'Line ' + (S.r + 1) + ' of ' + rounds.length + ' ' : '') + '<span class="tk-tries" role="img" aria-label="' + tr + ' of 3 tries left">Tries ' + [0, 1, 2].map(function (j) { return '<i class="' + (j < tr ? 'on' : '') + '"></i>'; }).join('') + '</span>';
      Talk.level(rd.i + 1);
      var own = function (n) { var c = 0; for (var j = 0; j < n; j++) if (j % 2 === user) c++; return c; };
      Talk.score({ num: own(k) + ' of ' + own(lv.steps.length), sub: 'moves in the quiz', next: rd.i + 1 < ls.length ? rd.i + 2 : null });
      document.getElementById('qtitle').textContent = lv.name;
      [].forEach.call(document.getElementById('steps').children, function (s, j) { s.className = S.marks[j] || (j < k ? 'on' : ''); });
      var arrows = [], marks = {};
      if (S.phase === 'wrong' && st) { arrows.push({ from: st.from, to: st.to, kind: 'good' }); arrows.push({ from: S.fb.played.from, to: S.fb.played.to, kind: 'bad' }); }
      if (S.hint && st) marks[st.from] = 'hint';
      var interactive = S.phase !== 'between' && userTurn();
      coachCtx({ mode: 'quiz', op: op.id, sans: lv.steps.slice(0, k).map(function (x) { return x.node.san; }), next: st ? { san: st.node.san, why: st.node.why, mine: userTurn() } : null, hidden: S.phase !== 'wrong' && userTurn() });
      board.set(posAfter(lv, k), { last: lastOf(lv, k), arrows: arrows, marks: marks, interactive: interactive });
      if (S.phase === 'wrong') Talk.badge(S.fb.played.to, false); else Talk.badge(k && S.fb && S.fb.step && S.fb.kind !== 'wrong' && (k - 1) % 2 === user ? lv.steps[k - 1].to : null, true);

      var h = '';
      if (rd.review && S.phase !== 'between') h += '<p><span class="chip r-gambit">Review: do you still remember this line?</span></p>';
      if (S.phase === 'between') {
        var nx = rounds[S.r + 1];
        h += '<div class="coach is-done"><span class="label">' + icon('check') + 'Line complete, ' + S.mistakes[S.r] + (S.mistakes[S.r] === 1 ? ' mistake' : ' mistakes') + '</span>' +
          '<p class="coach-why">' + (nx.review ? 'Surprise review: Level ' + (nx.i + 1) + ', ' + esc(ls[nx.i].name) + '. You learned this one earlier. Can you still play it?' : 'Next: Level ' + (nx.i + 1) + '.') + '</p></div>' +
          '<div class="actionbar sticky"><button class="btn btn-primary grow" id="cont" type="button">Continue' + icon('next') + '</button></div>';
      } else {
        var fb = S.fb;
        if (fb && fb.kind === 'checking') {
          h += '<div class="coach"><span class="label">' + icon('info') + 'Checking ' + esc(label(k, fb.san)) + ' with ' + (OL.engineName === 'built-in' ? 'the engine' : 'Stockfish') + '…</span></div>';
        } else if (fb && fb.kind === 'wrong') {
          h += '<div class="coach is-wrong"><span class="label">' + icon('x') + (fb.sib ? 'That is ' + esc(label(k, fb.sib.san)) + ', a ' + RATING[fb.sib.rating].toLowerCase() : fb.sf ? esc(sfTitle(label(k, fb.san), fb.sf)) : 'Not the move in this line') + '</span>' +
            (fb.sib ? '<p class="coach-why">' + esc(fb.sib.why) + '</p>' : fb.sf ? '<p class="coach-why">' + sfText(fb.san, fb.step.node.san, fb.sf) + '</p>' : '') +
            '<p class="coach-why">The move is <b>' + esc(label(k, fb.step.node.san)) + '</b>. ' + esc(fb.step.node.why) + '</p><p class="coach-why">Play it to go on: follow the green arrow.</p></div>';
        } else if (fb && fb.kind === 'also') {
          h += '<div class="coach is-also"><span class="label">' + icon('info') + esc(label(k, fb.san)) + ' is also a good move</span><p class="coach-why">' +
            (fb.sf ? sfText(fb.san, fb.lesson, fb.sf) + ' ' : '') + (fb.where ? 'It is covered in Level ' + (fb.where.i + 1) + ', ' + esc(fb.where.name) + '. ' : '') + 'This level is about a different move. Try again, no mistake counted.</p></div>';
        } else if (userTurn()) {
          var prev = k > 0 ? lv.steps[k - 1] : null;
          if (fb && (fb.kind === 'correct' || fb.kind === 'fixed') && fb.step) {
            h += '<div class="coach is-correct"><span class="label">' + icon('check') + (fb.kind === 'correct' ? 'Correct, ' : 'Now you have it, ') + esc(label(lv.steps.indexOf(fb.step), fb.step.node.san)) + '</span><p class="coach-why">' + esc(fb.step.node.why) + '</p></div>';
          }
          h += '<div class="coach"><div class="coach-top"><span>' + (prev && (k - 1) % 2 !== user ? (user ? 'White' : 'Black') + ' played ' + esc(label(k - 1, prev.node.san)) : 'You start') + '</span></div>' +
            '<p class="coach-why">' + (S.hint ? 'The orange square is the piece to move. Where does it go?' : 'What do you play here?') + '</p></div>';
        } else if (k < lv.steps.length) {
          if (fb && (fb.kind === 'correct' || fb.kind === 'fixed') && fb.step) {
            h += '<div class="coach is-correct"><span class="label">' + icon('check') + (fb.kind === 'correct' ? 'Correct, ' : 'Now you have it, ') + esc(label(lv.steps.indexOf(fb.step), fb.step.node.san)) + '</span><p class="coach-why">' + esc(fb.step.node.why) + '</p></div>';
          }
          else h += '<div class="coach"><div class="coach-top">Your opponent is moving…</div></div>';
        } else {
          h += '<div class="coach is-done"><span class="label">' + icon('check') + 'End of the line</span></div>';
        }
        h += sheetHtml(lv.steps.slice(0, k).map(function (s) { return s.node.san; }), k - 1, false);
        if (userTurn() && S.phase !== 'wrong') h += '<div class="actionbar sticky"><a class="btn" href="#learn-' + op.id + '-' + rd.i + '">Learn it again</a><button class="btn btn-go grow" type="button" id="hint"' + (S.hint ? ' disabled' : '') + ' title="A hint counts as a mistake">' + icon('bulb') + 'Give me a hint</button></div>';
      }
      var p = document.getElementById('p');
      p.innerHTML = h;
      var c = document.getElementById('cont');
      if (c) { c.onclick = function () { S.r++; beginRound(); }; c.focus(); }
      var hb = document.getElementById('hint');
      if (hb) hb.onclick = function () { S.hint = true; S.mistakes[S.r]++; S.marks[S.k] = 'miss'; render(); };
    }
    function results() {
      clearTimeout(timer);
      var main = S.results[0], reviewOnly = rounds.every(function (r) { return r.review; });
      var failed = S.results.filter(function (x) { return x.stars === 0; });
      var nextI = !reviewOnly ? main.i + 1 : -1, hasNext = nextI > 0 && nextI < ls.length && !failed.length;
      var title = failed.length ? (reviewOnly || main.stars ? 'Almost. One line needs another go.' : 'Not yet. Let’s run it again.') : reviewOnly ? 'Reviews done' : 'Level ' + (main.i + 1) + ' passed';
      var bigStars = reviewOnly ? '' : stars(main.stars, 'big-stars');
      mount('levels', '<div class="wrap"><section class="result" aria-live="polite">' + bigStars + '<h1>' + esc(title) + '</h1><p class="sub">' +
        (failed.length ? 'You pass a line with two mistakes or fewer. Lines you miss come back until you know them.'
          : reviewOnly ? 'These lines will come back later, at a longer gap.' : 'This line will come back for review tomorrow, then at growing gaps.') + '</p>' +
        '<div class="result-rows">' + S.results.map(function (x) {
          return '<div class="result-row"><div><b>Level ' + (x.i + 1) + ', ' + esc(ls[x.i].name) + '</b><span>' + (x.review ? 'Review, ' : '') + x.mistakes + (x.mistakes === 1 ? ' mistake' : ' mistakes') + (x.stars ? '' : ', not passed') + '</span></div>' + stars(x.stars) + '</div>';
        }).join('') + '</div><div class="actionbar">' +
        (failed.length ? '<button class="btn btn-primary" id="again" type="button">' + icon('restart') + 'Try again</button><a class="btn" href="#learn-' + op.id + '-' + failed[0].i + '">Learn it again first</a>' : '') +
        (hasNext ? '<a class="btn btn-go" href="#learn-' + op.id + '-' + nextI + '">Next level: ' + esc(ls[nextI].name) + '</a>' : '') +
        (!failed.length && !reviewOnly ? '<a class="btn" href="#play-' + op.id + '-' + main.i + '">' + icon('cpu') + 'Play it out vs the computer</a>' : '') +
        (!failed.length ? '<button class="btn" id="retry" type="button">' + icon('restart') + (!reviewOnly && main.stars < 3 ? 'Try again for 3 stars' : 'Play it again') + '</button>' +
          (!reviewOnly ? '<a class="btn" href="#learn-' + op.id + '-' + main.i + '">Learn it again</a>' : '') : '') +
        '<a class="btn btn-quiet" href="#levels-' + op.id + '">All levels</a></div></section></div>');
      var again = document.getElementById('again');
      if (again) again.onclick = function () {
        rounds = failed.map(function (x) { return { i: x.i, review: x.review }; });
        startSession();
      };
      var retry = document.getElementById('retry');
      if (retry) retry.onclick = function () {
        rounds = S.results.map(function (x) { return { i: x.i, review: x.review }; });
        startSession();
      };
      document.getElementById('main').focus();
    }
    startSession();
    return function () { clearTimeout(timer); };
  }

  // ---------- Explore: any position, every move ----------
  // Book lines give the human explanation; outside the book (or for any other move) the engine finds
  // the best answer and OL.Explain says why. At the opponent's turn every legal move is listed with your reply.
  var cache = {};
  var keyOf = function (pos) { return pos.b.join('') + pos.turn + pos.castle + pos.ep; };
  function exploreView(opId, moveStr) {
    var op = L.opening(opId); rememberOpening(op.id);
    var user = op.userSide === 'white' ? 'w' : 'b', them = user === 'w' ? 'b' : 'w';
    var sideWord = function (c) { return c === 'w' ? 'White' : 'Black'; };
    var moves = (moveStr || '').split('-').filter(function (x) { return /^[a-h][1-8][a-h][1-8]$/.test(x); })
      .map(function (x) { return { from: C.sq(x.slice(0, 2)), to: C.sq(x.slice(2, 4)) }; });
    var timer = null, alive = true;
    mount('explore', '<div class="wrap"><div class="page-head">' + pickerHtml('explore', op.id) +
      '<p class="sub">Play any move for either side. Book moves come with a human explanation; for every other move the built-in engine finds your best answer and explains it.</p></div>' +
      '<div class="play" style="padding-top:8px"><div class="play-board"><div class="board-frame"><div id="b"></div></div>' +
      '<div class="board-tools"><span class="kbd">You can move either side’s pieces</span><button class="btn btn-quiet" id="flip" type="button">' + icon('flip') + 'Flip board</button></div></div>' +
      '<section class="panel" aria-label="Explore"><h1>' + esc(op.name) + '</h1><div id="p" class="panel-body" aria-live="polite"></div></section></div></div>');
    bindPicker('explore');
    var board = makeBoard(document.getElementById('b'), user === 'b');
    document.getElementById('flip').onclick = function () { board.flip(); };
    board.el.addEventListener('illegal', function () { shake(board.el); });

    // position, SANs and the book node for each ply (null once we leave the book)
    function walk() {
      var pos = C.start(), kids = op.tree, line = [];
      moves.forEach(function (m) {
        var san = C.san(pos, m), node = kids ? kids.filter(function (n) { return n.san === san; })[0] : null;
        line.push({ m: m, san: san, node: node || null, before: pos, kids: kids });
        pos = C.apply(pos, m);
        kids = node ? node.replies : null;
      });
      return { pos: pos, line: line, kids: kids };
    }
    var pendingKey = null;
    function analysis(pos, ms) {
      var k = keyOf(pos), c = cache[k];
      // a search for another position is being replaced: keep what it found, or forget it so it reruns later
      if (pendingKey && pendingKey !== k && cache[pendingKey] && !cache[pendingKey].done) {
        if (cache[pendingKey].rows) cache[pendingKey].done = true; else delete cache[pendingKey];
      }
      if (!c || (!c.done && pendingKey !== k)) {
        pendingKey = k;
        c = cache[k] = { rows: null, depth: 0, done: false };
        OL.Engine.analyse(pos, ms, function (res, done) {
          c.rows = res.moves; c.depth = res.depth; c.done = done;
          if (done && pendingKey === k) pendingKey = null;
          if (alive) render();
        });
      }
      return c;
    }
    function play(m) {
      moves.push(m); sync();
    }
    function sync() {
      try { history.replaceState(null, '', '#explore-' + op.id + (moves.length ? '-m-' + moves.map(function (x) { return C.name(x.from) + C.name(x.to); }).join('-') : '')); } catch (e) {}
      render();
    }
    board.onMove = function (from, to) { play({ from: from, to: to }); };

    function row(pos, x) { return { from: x.from, to: x.to }; }
    function render() {
      var w = walk(), pos = w.pos, k = w.line.length, last = k ? w.line[k - 1] : null;
      var mine = pos.turn === user, legal = C.legal(pos), over = !legal.length;
      var an = over ? null : analysis(pos, mine ? 1800 : 2600);
      var rows = an && an.rows;
      var bookBest = w.kids && w.kids.length ? w.kids[0] : null;
      var bestMove = mine ? (bookBest ? { from: C.sq(bookBest.from), to: C.sq(bookBest.to) } : rows && rows[0] ? row(pos, rows[0]) : null) : null;
      coachCtx({ mode: 'explore', op: op.id, sans: w.line.map(function (x) { return x.san; }), next: bookBest ? { san: bookBest.san, why: bookBest.why, mine: mine } : null, prev: k && w.line[k - 1].node ? { san: w.line[k - 1].san, why: w.line[k - 1].node.why } : null });
      board.set(pos, { last: last && last.m, arrows: bestMove ? [{ from: bestMove.from, to: bestMove.to }] : [], interactive: !over }); Talk.badge(null);

      var h = '';
      // 1. the move just played
      if (!k) h += '<div class="coach"><div class="coach-top">You play ' + sideWord(user) + ', ' + esc(op.moves) + '</div><p class="coach-why">' + esc(op.intro) + '</p></div>';
      else {
        var prevRows = (cache[keyOf(last.before)] || {}).rows, who = last.before.turn === user ? 'You played' : sideWord(last.before.turn) + ' played';
        var chipHtml = '', why = [];
        if (last.node) { chipHtml = chip(last.node.rating) + '<span class="chip r-good">Book</span>'; why.push(last.node.why); }
        else if (prevRows) {
          var me = prevRows.filter(function (x) { return x.from === last.m.from && x.to === last.m.to; })[0];
          if (me) { var g = OL.Explain.grade(prevRows[0].score - me.score); chipHtml = '<span class="chip r-' + g.rating + '">' + g.label + '</span>'; }
          if (last.before.turn === user) {
            why = OL.Explain.whyMove(last.before, last.m, null);
            if (me && prevRows[0] !== me && prevRows[0].score - me.score > 30) why.push('Better was ' + C.san(last.before, row(last.before, prevRows[0])) + '.');
          } else why = OL.Explain.aboutMove(last.before, last.m, prevRows);
        } else if (last.before.turn !== user) why = OL.Explain.aboutMove(last.before, last.m, null);
        if (!last.node && last.before.turn !== user && !why.length) why.push('A move outside the opening book.');
        h += '<div class="coach"><div class="coach-top"><span>' + who + '</span><span class="chips">' + chipHtml + '</span></div><div class="coach-move coach-move-s">' + esc(label(k - 1, last.san)) + '</div>' +
          why.map(function (t) { return '<p class="coach-why">' + esc(t) + '</p>'; }).join('') + '</div>';
      }
      if (over) {
        h += '<div class="coach is-done"><span class="label">' + icon('check') + (C.inCheck(pos) ? 'Checkmate' : 'Stalemate') + '</span></div>';
      } else if (mine) {
        // 2a. your best move
        h += '<div class="coach coach-turn"><div class="coach-top"><span>Your best move</span>' + (bookBest ? chip(bookBest.rating) + '<span class="chip r-good">Book</span>' : rows ? '<span class="chip r-best">Engine, depth ' + an.depth + '</span>' : '') + '</div>';
        if (!bestMove) h += '<p class="thinking"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>Thinking…</p>';
        else {
          var bsan = C.san(pos, bestMove), reasons = [];
          if (bookBest) reasons.push(bookBest.why);
          OL.Explain.whyMove(pos, bestMove, rows).forEach(function (t) { if (reasons.indexOf(t) < 0) reasons.push(t); });
          if (bookBest && rows && rows[0] && (rows[0].from !== bestMove.from || rows[0].to !== bestMove.to) && rows[0].score - (rows.filter(function (x) { return x.from === bestMove.from && x.to === bestMove.to; })[0] || rows[0]).score > 60)
            reasons.push('The engine slightly prefers ' + C.san(pos, row(pos, rows[0])) + ' here, but the book move is the proven choice.');
          h += '<div class="coach-move">' + esc(label(k, bsan)) + '</div>' + reasons.map(function (t) { return '<p class="coach-why">' + esc(t) + '</p>'; }).join('') +
            '<p class="coach-hint">' + icon('next') + 'Play it on the board, or try any other move to see how it compares.</p>';
        }
        h += '</div>';
        if (rows && rows.length > 1) {
          h += '<div class="whatif"><h2>Other moves you could play</h2><ul>' + rows.slice(0, 6).filter(function (x) { return !bestMove || x.from !== bestMove.from || x.to !== bestMove.to; }).slice(0, 4).map(function (x) {
            var g = OL.Explain.grade(rows[0].score - x.score);
            return '<li><b>' + esc(C.san(pos, row(pos, x))) + '</b> <span class="chip r-' + g.rating + '">' + g.label + '</span></li>';
          }).join('') + '</ul></div>';
        }
      } else {
        // 2b. every possible opponent move, with your best answer to each
        var list = legal.map(function (m) {
          var san = C.san(pos, m), node = w.kids ? w.kids.filter(function (n) { return n.san === san; })[0] : null;
          var er = rows ? rows.filter(function (x) { return x.from === m.from && x.to === m.to; })[0] : null;
          return { m: m, san: san, node: node, er: er };
        });
        list.sort(function (a, b) {
          if (!!a.node !== !!b.node) return a.node ? -1 : 1;
          if (a.node && b.node) return w.kids.indexOf(a.node) - w.kids.indexOf(b.node);
          return (b.er ? b.er.score : -1e9) - (a.er ? a.er.score : -1e9);
        });
        h += '<div class="every"><div class="every-head"><h2>Every possible ' + sideWord(them) + ' move (' + list.length + ')</h2>' +
          (rows ? '<span class="kbd">Engine depth ' + an.depth + (an.done ? '' : ', still thinking…') + '</span>' : '<span class="kbd"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span> Analysing…</span>') + '</div>' +
          '<p class="sub">Book moves first, then the rest from strongest to weakest. Click one to play it, or move a ' + sideWord(them).toLowerCase() + ' piece on the board.</p><div class="options">' +
          list.map(function (x, i) {
            var gradeHtml = x.node ? chip(x.node.rating) + '<span class="chip r-good">Book</span>' : x.er && rows ? (function () { var g = OL.Explain.grade(rows[0].score - x.er.score); return '<span class="chip r-' + g.rating + '">' + g.label + '</span>'; })() : '';
            var answer = '';
            if (x.node && x.node.replies && x.node.replies[0]) answer = 'Your answer: <b>' + esc(label(k + 1, x.node.replies[0].san)) + '</b>. ' + esc(x.node.replies[0].why);
            else if (x.er && x.er.reply) {
              var after = C.apply(pos, x.m), rm = x.er.reply, rs = C.san(after, rm);
              answer = 'Your answer: <b>' + esc(label(k + 1, rs)) + '</b>. ' + esc(OL.Explain.whyMove(after, rm, null)[0]);
            } else if (rows) answer = 'Ends the game or leaves no reply.';
            return '<button type="button" class="opt" data-i="' + legal.indexOf(x.m) + '"><span class="opt-move">' + esc(label(k, x.san)) + '</span><span class="opt-top">' + gradeHtml + '</span>' +
              '<span class="opt-why">' + (answer || 'Working out your best answer…') + '</span></button>';
          }).join('') + '</div></div>';
      }
      h += sheetHtml(w.line.map(function (x) { return x.san; }), k - 1, true);
      h += '<div class="actionbar sticky"><button class="btn" id="back" type="button"' + (k ? '' : ' disabled') + '>' + icon('back') + 'Take back</button>' +
        (mine && bestMove ? '<button class="btn btn-go grow" id="forme" type="button">Play the best move</button>' : '') +
        (!mine && !over ? '<button class="btn btn-go grow" id="likely" type="button">Play ' + (bookBest || (w.kids && w.kids[0]) ? 'the main line' : 'their best move') + '</button>' : '') +
        '<button class="btn" id="reset" type="button"' + (k ? '' : ' disabled') + '>Restart</button></div>';
      var p = document.getElementById('p');
      if (!p) return;
      var scroll = window.scrollY;
      p.innerHTML = h;
      window.scrollTo(0, scroll);
      p.querySelectorAll('[data-i]').forEach(function (b) { b.onclick = function () { play(legal[+b.dataset.i]); }; });
      p.querySelectorAll('[data-jump]').forEach(function (b) { b.onclick = function () { moves = moves.slice(0, +b.dataset.jump); sync(); }; });
      document.getElementById('back').onclick = function () { moves.pop(); sync(); };
      document.getElementById('reset').onclick = function () { moves = []; sync(); };
      var fm = document.getElementById('forme'); if (fm) fm.onclick = function () { play(bestMove); };
      var lk = document.getElementById('likely'); if (lk) lk.onclick = function () {
        var n = w.kids && w.kids[0];
        if (n) play({ from: C.sq(n.from), to: C.sq(n.to) }); else if (rows && rows[0]) play(row(pos, rows[0]));
      };
    }
    // Black: show White's options first; the user picks or plays one.
    render();
    return function () { alive = false; clearTimeout(timer); OL.Engine.cancel(); };
  }

  // ---------- Punish: the opponent makes a mistake, you find the move that punishes it ----------
  function punishView(opId) {
    var op = L.opening(opId); rememberOpening(op.id);
    var user = op.userSide === 'white' ? 'w' : 'b', them = user === 'w' ? 'b' : 'w';
    var sideWord = function (c) { return c === 'w' ? 'White' : 'Black'; };
    // every book position where the opponent is to move
    var pool = [], seen = {};
    L.levels(op.id).forEach(function (lvl) {
      lvl.steps.forEach(function (s, j) {
        if (s.before.turn !== them || j < 1) return;
        var key = keyOf(s.before);
        if (!seen[key]) { seen[key] = 1; pool.push({ pos: s.before, sans: lvl.steps.slice(0, j).map(function (x) { return x.node.san; }) }); }
      });
    });
    var alive = true, timer = null, S = { streak: 0, solved: 0, tried: 0 }, R = null, used = {};
    mount('punish', '<div class="wrap"><div class="page-head">' + pickerHtml('punish', op.id) +
      '<p class="sub">The computer plays a real mistake from your opening. Find the move that punishes it. You get three tries, then the answer and why it works.</p></div>' +
      '<div class="play" style="padding-top:8px"><div class="play-board"><div class="board-frame"><div id="b"></div></div>' +
      '<div class="board-tools"><span class="kbd" id="score"></span><button class="btn btn-quiet" id="flip" type="button">' + icon('flip') + 'Flip board</button></div></div>' +
      '<section class="panel" aria-label="Punish the mistake"><h1>Punish the mistake</h1><div id="p" class="panel-body" aria-live="polite"></div></section></div></div>');
    bindPicker('punish');
    var board = makeBoard(document.getElementById('b'), user === 'b');
    document.getElementById('flip').onclick = function () { board.flip(); };
    board.el.addEventListener('illegal', function () { shake(board.el); });
    var san = function (pos, m) { return C.san(pos, { from: m.from, to: m.to }); };
    var same = function (a, b) { return a.from === b.from && a.to === b.to; };

    function next() {
      if (!pool.length) { R = { state: 'empty' }; return render(); }
      var cands = pool.filter(function (x) { return !used[keyOf(x.pos)]; });
      if (!cands.length) { used = {}; cands = pool; }
      var start = cands[Math.floor(Math.random() * cands.length)];
      used[keyOf(start.pos)] = 1;
      R = { state: 'finding', start: start };
      render();
      OL.Engine.analyse(start.pos, 2200, function (res, done) {
        if (!alive || R.start !== start || !done) return;
        var rows = res.moves, best = rows[0];
        // a real mistake: loses 1.5 pawns or more and leaves you clearly better; prefer the subtler ones
        var bad = rows.filter(function (x) { var loss = best.score - x.score; return loss >= 150 && loss < 2000 && x.score <= -80 && x.reply; });
        if (!bad.length) return next();
        bad.sort(function (a, b) { return (best.score - a.score) - (best.score - b.score); });
        var pick = bad[Math.floor(Math.random() * Math.min(bad.length, 6))];
        var after = C.apply(start.pos, pick);
        R = { state: 'yourturn', start: start, mistake: pick, loss: best.score - pick.score, oppBest: best, after: after, tries: 0, wrong: [], rows: null, pending: null };
        render();
        OL.Engine.analyse(after, 2000, function (res2, done2) {
          if (!alive || R.after !== after || !done2) return;
          R.rows = res2.moves;
          if (R.pending) { var m = R.pending; R.pending = null; judge(m); } else render();
        });
      });
    }
    board.onMove = function (from, to) {
      if (!R || R.state !== 'yourturn' || R.pending) return;
      var m = { from: from, to: to };
      if (!R.rows) { R.pending = m; return render(); }
      judge(m);
    };
    function judge(m) {
      var rows = R.rows, me = rows.filter(function (x) { return same(x, m); })[0];
      if (!me) return;
      var loss = rows[0].score - me.score;
      if (loss <= 40) {
        R.state = 'solved'; R.played = m; S.solved++; S.tried++; S.streak++;
      } else {
        R.tries++; R.wrong.push({ m: m, loss: loss });
        if (R.tries >= 3) { R.state = 'shown'; S.tried++; S.streak = 0; }
      }
      render();
    }

    function render() {
      var p = document.getElementById('p'); if (!p) return;
      document.getElementById('score').textContent = S.streak > 1 ? S.streak + ' in a row' : '';
      Talk.score({ num: S.solved, sub: S.tried ? 'of ' + S.tried + ' punished' : 'punished so far', pct: S.tried ? 100 * S.solved / S.tried : 0 });
      var h = '';
      if (!R || R.state === 'empty') { p.innerHTML = '<p class="empty">This opening has no book positions to practise yet.</p>'; return; }
      var start = R.start, ply = start.sans.length;
      if (R.state === 'finding') {
        board.set(start.pos, { interactive: false });
        h += '<div class="coach"><div class="coach-top">' + sideWord(them) + ' is thinking about a mistake</div><p class="thinking"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>Picking a tempting wrong move…</p></div>';
      } else {
        var mSan = san(start.pos, R.mistake), why = OL.Explain.aboutMove(start.pos, R.mistake, null), g = OL.Explain.grade(R.loss);
        var shownPos = R.state === 'solved' ? C.apply(R.after, R.played) : R.pending ? C.apply(R.after, R.pending) : R.after;
        var arrows = R.state === 'shown' ? [{ from: R.rows[0].from, to: R.rows[0].to }] : [];
        coachCtx({ mode: 'punish', op: op.id, sans: start.sans.concat([mSan]).concat(R.state === 'solved' ? [san(R.after, R.played)] : []), note: 'The opponent just played the mistake ' + mSan + '. ' + (why || '') + (R.state === 'shown' && R.rows ? ' The best punishment is ' + san(R.after, R.rows[0]) + '.' : ' The student must find how to punish it; hint, do not tell, unless asked.') });
        board.set(shownPos, { last: R.state === 'solved' ? R.played : R.pending || R.mistake, arrows: arrows, interactive: R.state === 'yourturn' && !R.pending });
        var lw = R.wrong[R.wrong.length - 1]; Talk.badge(R.state === 'solved' ? R.played.to : R.state === 'yourturn' && lw && !R.pending ? lw.m.to : null, R.state === 'solved');
        h += '<div class="coach"><div class="coach-top"><span>' + sideWord(them) + ' played</span><span class="chips"><span class="chip r-' + g.rating + '">' + g.label + '</span></span></div>' +
          '<div class="coach-move coach-move-s">' + esc(label(ply, mSan)) + '</div>' +
          (why.length ? why : ['It looks natural, but it gives you a chance.']).map(function (t) { return '<p class="coach-why">' + esc(t) + '</p>'; }).join('') +
          '<p class="coach-why">The right move was ' + esc(label(ply, san(start.pos, R.oppBest))) + '.</p></div>';
        if (R.state === 'yourturn') {
          h += '<div class="coach coach-turn"><div class="coach-top">Your move</div><div class="coach-move coach-move-s">How do you punish it?</div>' +
            (R.wrong.length ? R.wrong.map(function (w) { return '<p class="coach-why">' + esc(san(R.after, w.m)) + ' is not it' + (w.loss > 150 ? ': it lets ' + sideWord(them) + ' off the hook.' : ': close, but there is something stronger.') + '</p>'; }).join('') : '') +
            ((R.tries === 2 || R.hint) && R.rows ? '<p class="coach-hint">' + icon('next') + 'Hint: look at your ' + NAMEOF(R.after.b[R.rows[0].from]) + '.</p>' : '') +
            (R.pending ? '<p class="thinking"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>Checking ' + esc(san(R.after, R.pending)) + '…</p>' : '<p class="coach-hint">' + (3 - R.tries) + (R.tries === 2 ? ' try' : ' tries') + ' left.</p>') + '</div>';
          h += '<div class="actionbar sticky"><button class="btn" id="pu-show" type="button"' + (R.rows ? '' : ' disabled') + '>Show the answer</button><button class="btn btn-go grow" id="pu-hint" type="button"' + (R.rows && !R.hint ? '' : ' disabled') + '>Give me a hint</button></div>';
        }
        if (R.state === 'solved' || R.state === 'shown') {
          var best = R.rows[0], bm = { from: best.from, to: best.to }, bsan = san(R.after, bm);
          var reasons = OL.Explain.whyMove(R.after, bm, R.rows);
          h += '<div class="coach ' + (R.state === 'solved' ? 'is-done' : 'coach-turn') + '"><div class="coach-top"><span>' + (R.state === 'solved' ? icon('check') + 'Punished!' : 'The punishment') + '</span></div>' +
            '<div class="coach-move">' + esc(label(ply + 1, R.state === 'solved' ? san(R.after, R.played) : bsan)) + '</div>' +
            (R.state === 'solved' && !same(R.played, bm) ? '<p class="coach-why">Also strong: ' + esc(bsan) + '.</p>' : '') +
            reasons.map(function (t) { return '<p class="coach-why">' + esc(t) + '</p>'; }).join('') +
            (best.reply ? '<p class="coach-why">If ' + sideWord(them) + ' answers ' + esc(san(C.apply(R.after, bm), best.reply)) + ', you keep the advantage.</p>' : '') + '</div>';
          h += '<div class="actionbar sticky"><a class="btn" href="#explore-' + op.id + '-m-' + movesTo(start, R.mistake) + '">Explore it</a>' +
            '<button class="btn btn-go grow" id="next" type="button">Next mistake</button></div>';
        }
      }
      h += sheetHtml(start.sans.concat(R.mistake ? [san(start.pos, R.mistake)] : []), ply, false);
      p.innerHTML = h;
      var n = document.getElementById('next'); if (n) n.onclick = next;
      var ps = document.getElementById('pu-show'); if (ps) ps.onclick = function () { R.state = 'shown'; S.tried++; S.streak = 0; render(); };
      var ph = document.getElementById('pu-hint'); if (ph) ph.onclick = function () { R.hint = true; render(); };
    }
    function movesTo(start, last) {
      // rebuild the move list from the start position for the Explore link
      var pos = C.start(), out = [];
      start.sans.forEach(function (s) { var m = C.legal(pos).filter(function (x) { return C.san(pos, x) === s; })[0]; out.push(C.name(m.from) + C.name(m.to)); pos = C.apply(pos, m); });
      out.push(C.name(last.from) + C.name(last.to));
      return out.join('-');
    }
    next();
    return function () { alive = false; clearTimeout(timer); OL.Engine.cancel(); };
  }
  var NAMEOF = function (p) { return { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }[p.toLowerCase()]; };

  // ---------- My openings: the home page once you have favourites or history ----------
  function home() {
    var favs = U.favs().filter(exists), tried = U.tried().filter(function (t) { return exists(t.id); });
    if (!favs.length && !tried.length) return welcome();
    var dueList = OL.OPENINGS.map(function (o) { return { o: o, n: L.dueCount(o.id) }; }).filter(function (x) { return x.n; }).sort(function (a, b) { return b.n - a.n; });
    var dueN = dueList.reduce(function (s, x) { return s + x.n; }, 0), streakN = U.streak();
    var last = U.lastLesson(), lastOp = last && exists(last.id) ? L.opening(last.id) : null, lastLvl = lastOp && L.levels(lastOp.id)[last.where.i];
    var bank = U.mistakes();
    var pick = favs[0] || tried[0].id;
    var cards = [];
    cards.push(dueN
      ? '<div class="today-card"><span class="tc-kind k-due">Review due</span><strong>' + dueN + (dueN === 1 ? ' line is due' : ' lines are due') + '</strong><span class="tc-text">From ' + esc(dueList.slice(0, 2).map(function (x) { return x.o.name; }).join(' and ')) + (dueList.length > 2 ? ' and more' : '') + '.</span><a class="btn btn-primary" href="#review-' + dueList[0].o.id + '">Review now</a></div>'
      : '<div class="today-card"><span class="tc-kind k-done">Reviews</span><strong>Nothing due</strong><span class="tc-text">Lines you pass come back here on the right day.</span><a class="btn" href="#levels-' + pick + '">Learn a new level</a></div>');
    cards.push(lastLvl
      ? '<div class="today-card"><span class="tc-kind k-go">Continue</span><strong>' + esc(lastOp.name) + ', level ' + (last.where.i + 1) + '</strong><span class="tc-text">' + esc(lastLvl.name) + '</span><a class="btn" href="#' + (last.where.view === 'quiz' ? 'quiz' : 'learn') + '-' + lastOp.id + '-' + last.where.i + '">Continue ' + (last.where.view === 'quiz' ? 'quiz' : 'lesson') + '</a></div>'
      : '<div class="today-card"><span class="tc-kind k-go">Start</span><strong>' + esc(L.opening(pick).name) + '</strong><span class="tc-text">Begin with level 1.</span><a class="btn" href="#learn-' + pick + '-0">Start lesson</a></div>');
    cards.push(bank.length
      ? '<div class="today-card"><span class="tc-kind k-bank">Mistake bank</span><strong>' + bank.length + (bank.length === 1 ? ' position to fix' : ' positions to fix') + '</strong><span class="tc-text">Moves you got wrong in quizzes. Get each right twice to clear it.</span><a class="btn" href="#mistakes">Drill them</a></div>'
      : '<div class="today-card"><span class="tc-kind k-pun">Punish</span><strong>Mistakes from your openings</strong><span class="tc-text">The computer blunders, you find the winning reply.</span><a class="btn" href="#punish-' + pick + '">Start</a></div>');
    var rep = OL.Analyze.latest();
    if (rep && !rep.partial && rep.mistakes.length) {
      var RS = OL.Analyze.summary(rep), pdays = planDays(rep, RS), td = planToday(rep), pdone = OL.Analyze.planState(rep).done[td + 1];
      if (U.settings().reportRemind !== false && Date.now() > rep.at + 14 * 864e5) cards.unshift('<div class="today-card"><span class="tc-kind k-due">Check again</span><strong>Two weeks since your mistake report</strong><span class="tc-text">Check your new games and see which habits are fading.</span><a class="btn btn-primary" href="#games">Check my games</a></div>');
      else if (RS.top.length) cards.unshift('<div class="today-card"><span class="tc-kind k-go">Your training plan</span><strong>Day ' + (td + 1) + ': ' + esc(pdays[td].title) + '</strong><span class="tc-text">' + (pdone ? 'Done for today. Come back tomorrow, or do it again.' : esc(pdays[td].note)) + '</span><a class="btn' + (pdone ? '' : ' btn-primary') + '" href="' + pdays[td].href + (/^#fix-/.test(pdays[td].href) ? '-d' + (td + 1) : '') + '">' + (pdone ? 'Do it again' : 'Start') + '</a></div>');
    }
    var favCards = favs.map(function (id) {
      var o = L.opening(id), n = L.levels(id).length, pass = passedOf(o), due = L.dueCount(id);
      return '<article class="fav-card"><a class="fav-board" href="#levels-' + id + '" tabindex="-1" aria-hidden="true">' + miniBoard(tabiya(o), o.userSide === 'black', '') + '</a>' +
        '<div class="fav-body"><div class="fav-top"><h3><a href="#levels-' + id + '">' + esc(o.name) + '</a></h3>' + starBtn(o).replace('data-fav=', 'data-rerender="1" data-fav=') + '</div>' +
        '<span class="fav-side">You play ' + sideName(o) + ', ' + esc(o.moves) + '</span>' +
        '<div class="fav-prog"><span class="meter"><span style="width:' + Math.round(100 * pass / n) + '%"></span></span><span>' + pass + ' of ' + n + '</span></div>' +
        '<span class="fav-due' + (due ? ' is-due' : '') + '">' + (due ? due + (due === 1 ? ' line due today' : ' lines due today') : 'Nothing due') + '</span>' +
        '<div class="fav-acts"><a class="btn btn-primary" href="#levels-' + id + '">Continue</a><a class="fav-link" href="#tree-' + id + '">Whatever they play</a></div></div></article>';
    }).join('');
    var triedRows = tried.map(function (t) {
      var o = L.opening(t.id), acc = U.accuracy(t.id);
      return '<tr><th scope="row"><a href="#levels-' + o.id + '">' + esc(o.name) + '</a></th><td>' + sideName(o) + '</td><td>' + ago(t.at) + '</td><td class="tnum">' + passedOf(o) + ' of ' + L.levels(o.id).length + '</td><td class="tnum">' + (acc === null ? '–' : acc + '%') + '</td><td class="c-star">' + starBtn(o).replace('data-fav=', 'data-rerender="1" data-fav=') + '</td></tr>';
    }).join('');
    mount('home', '<div class="wrap dash">' +
      '<section aria-label="Today"><div class="dash-hello">' + Talk.hello('Today', streakN > 1 ? streakN + ' days in a row. Keep it going with one short session.' : streakN ? 'You practised today. Come back tomorrow to start a streak.' : 'One short session a day is enough to remember your lines.') + '</div>' +
      '<div class="today-grid">' + cards.join('') + '</div></section>' +
      '<section aria-labelledby="fav-h"><div class="dash-head"><h2 id="fav-h">My openings</h2><span class="sub">Tap the star on any opening to add it here.</span></div>' +
      '<div class="fav-grid">' + favCards + '<a class="fav-add" href="#openings"><span class="fav-plus" aria-hidden="true">+</span><strong>Add an opening</strong><span>Pick from all ' + OL.OPENINGS.length + '</span></a></div></section>' +
      (tried.length ? '<section aria-labelledby="tried-h"><div class="dash-head"><h2 id="tried-h">Openings you’ve tried</h2><span class="sub">Most recent first.</span></div>' +
        '<div class="table-box"><table class="tried"><thead><tr><th scope="col">Opening</th><th scope="col">You play</th><th scope="col">Last practised</th><th scope="col">Levels passed</th><th scope="col">Quiz accuracy</th><th scope="col"><span class="visually-hidden">Favourite</span></th></tr></thead><tbody>' + triedRows + '</tbody></table></div></section>' : '') +
      installBanner() + '</div>');
    bindInstall();
  }

  // ---------- Mistake bank and drills ----------
  function mistakesView(opId) {
    var all = U.mistakes(), list = opId ? all.filter(function (m) { return m.op === opId; }) : all;
    var byOp = {}; all.forEach(function (m) { byOp[m.op] = (byOp[m.op] || 0) + 1; });
    var chips = '<div class="chips-row" role="group" aria-label="Filter by opening"><a class="pill-link" href="#mistakes"' + (!opId ? ' aria-current="true"' : '') + '>All ' + all.length + '</a>' +
      Object.keys(byOp).map(function (id) { return '<a class="pill-link" href="#mistakes-' + id + '"' + (opId === id ? ' aria-current="true"' : '') + '>' + esc(L.opening(id).name) + ' ' + byOp[id] + '</a>'; }).join('') + '</div>';
    var cards = list.map(function (m, j) {
      var o = L.opening(m.op), pos = playSans(m.sans ? m.sans.split(' ') : []);
      if (!pos) return '';
      return '<article class="mk-card">' + miniBoard(pos, o.userSide === 'black', 'Position from ' + o.name) +
        '<div class="mk-body"><span class="mk-op">' + esc(o.name) + (m.level !== undefined && L.levels(m.op)[m.level] ? ', ' + esc(L.levels(m.op)[m.level].name) : '') + '</span>' +
        '<strong>' + (m.ply ? 'After ' + esc(label(m.ply - 1, m.sans.split(' ').pop())) + ', your move' : 'Your first move') + '</strong>' +
        '<span class="mk-wrong">You played ' + esc(m.wrong) + '</span><span class="mk-meta">Missed ' + (m.times === 1 ? 'once' : m.times === 2 ? 'twice' : m.times + ' times') + '. Last time ' + ago(m.last).toLowerCase() + '.' + (m.streak ? ' Right ' + m.streak + ' of 2.' : '') + '</span>' +
        '<details class="mk-ans"><summary>Show the answer</summary><p><b>' + esc(label(m.ply || 0, m.right)) + '</b>. ' + esc(m.why || '') + '</p></details>' +
        '<a class="btn" href="#drill-' + (opId ? 'op-' + opId : 'all') + '-' + j + '">Try it</a></div></article>';
    }).join('');
    mount('home', '<div class="wrap"><div class="page-head mk-head"><div>' + Talk.hello('Mistake bank', 'Wrong moves from your quizzes land here. Play each one right twice in a row and it leaves.') + '</div>' +
      (list.length ? '<a class="btn btn-primary" href="#drill-' + (opId ? 'op-' + opId : 'all') + '-0">Drill all ' + list.length + '</a>' : '') + '</div>' +
      (all.length ? chips : '') + (list.length ? '<div class="mk-grid">' + cards + '</div>' : '<p class="cat-empty">The bank is empty. Wrong moves in quizzes are saved here so you can fix them.</p>') + '</div>');
  }

  // A drill: a list of positions, each with the move to find.
  function drillView(spec) {
    var items, back, title;
    var m = /^(all|op-(.+)|weak-(.+))-(\d+)$/.exec(spec || '') || [];
    var start = +(m[4] || 0);
    if (m[3]) {
      items = U.weakSpots(m[3], 5).map(function (w) { return { op: w.op, sans: w.sans, right: w.right, why: w.why, ply: w.ply, key: null }; });
      back = '#progress-' + m[3]; title = 'Weak spots, ' + L.opening(m[3]).name;
    } else {
      items = U.mistakes(m[2] || null).map(function (x) { return { op: x.op, sans: x.sans, right: x.right, why: x.why, ply: x.ply, key: x.key }; });
      back = '#mistakes' + (m[2] ? '-' + m[2] : ''); title = 'Mistake bank';
    }
    items = items.filter(function (x) { return x.right && playSans(x.sans ? x.sans.split(' ') : []); });
    if (!items.length) { location.hash = back; return; }
    var idx = Math.min(start, items.length - 1), state = null, score = 0, done = 0, board;
    mount('home', '<div class="wrap play"><div class="play-board"><div class="board-frame"><div id="b"></div></div>' +
      '<div class="board-tools"><span class="kbd" id="dcount"></span><button class="btn btn-quiet" id="flip" type="button">' + icon('flip') + 'Flip board</button></div></div>' +
      '<section class="panel" aria-label="Drill"><div class="crumb"><a href="' + back + '">' + icon('back') + esc(title) + '</a></div><h1 id="dtitle"></h1><div id="p" class="panel-body" aria-live="polite"></div></section></div>');
    board = makeBoard(document.getElementById('b'), false);
    document.getElementById('flip').onclick = function () { board.flip(); };
    board.el.addEventListener('illegal', function () { shake(board.el); });
    function cur() { return items[idx]; }
    function show() {
      var it = cur(), o = L.opening(it.op), pos = playSans(it.sans ? it.sans.split(' ') : []);
      var right = C.legal(pos).filter(function (x) { return C.san(pos, x) === it.right; })[0];
      board.flip(o.userSide === 'black');
      var arrows = state && state.kind !== 'ok' && right ? [{ from: right.from, to: right.to, kind: 'good' }] : [];
      coachCtx({ mode: 'drill', op: it.op, sans: (it.sans ? it.sans.split(' ') : []).concat(state && state.kind === 'ok' ? [it.right] : []), next: state && state.kind === 'ok' ? null : { san: it.right, why: it.why, mine: true }, hidden: !state });
      board.set(state && state.kind === 'ok' ? C.apply(pos, right) : pos, { arrows: arrows, interactive: !state, last: state && state.kind === 'ok' ? right : null });
      Talk.badge(state ? (state.kind === 'ok' ? right.to : state.to) : null, !!state && state.kind === 'ok');
      Talk.score({ num: score, sub: 'of ' + done + ' right', pct: 100 * (idx + (state ? 1 : 0)) / items.length });
      document.getElementById('dtitle').textContent = o.name;
      document.getElementById('dcount').textContent = 'Position ' + (idx + 1) + ' of ' + items.length;
      var h = '';
      if (!state) h += '<div class="coach coach-turn"><div class="coach-top">Your move</div><div class="coach-move coach-move-s">' + (it.ply ? 'After ' + esc(label(it.ply - 1, it.sans.split(' ').pop())) : 'Opening move') + '</div><p class="coach-why">Play the move from your lessons.</p></div>';
      else if (state.kind === 'ok') h += '<div class="coach is-correct"><span class="label">' + icon('check') + (state.cleared ? 'Right twice in a row: cleared from the bank' : 'Correct') + '</span><div class="coach-move coach-move-s">' + esc(label(it.ply || 0, it.right)) + '</div><p class="coach-why">' + esc(it.why || '') + '</p></div>';
      else h += '<div class="coach is-wrong"><span class="label">' + icon('x') + 'Not this time: you played ' + esc(state.played) + '</span><p class="coach-why">The move is <b>' + esc(label(it.ply || 0, it.right)) + '</b>. ' + esc(it.why || '') + '</p></div>';
      h += sheetHtml(it.sans ? it.sans.split(' ') : [], (it.ply || 0) - 1, false);
      if (state) h += '<div class="actionbar sticky">' + (idx < items.length - 1 ? '<button class="btn btn-go grow" id="next" type="button">Next position' + icon('next') + '</button>' : '<a class="btn btn-go grow" href="' + back + '">Finish: ' + score + ' of ' + done + ' right</a>') + '</div>';
      var p = document.getElementById('p'); p.innerHTML = h;
      var nx = document.getElementById('next'); if (nx) { nx.onclick = function () { idx++; state = null; show(); }; nx.focus(); }
      board.onMove = function (from, to) {
        if (state) return;
        var mv = { from: from, to: to }, ok = right && from === right.from && to === right.to;
        var r = it.key ? U.mistakeAnswer(it.key, ok) : null;
        U.answer(it.op, it.sans, ok, { right: it.right, why: it.why, ply: it.ply });
        done++; if (ok) score++;
        state = ok ? { kind: 'ok', cleared: r && r.cleared } : { kind: 'bad', played: C.san(pos, mv), to: to };
        if (!ok) shake(board.el);
        show();
      };
    }
    show();
  }

  // ---------- Progress ----------
  function progressView(opId) {
    var op = L.opening(opId), ls = L.levels(op.id), user = userIdx(op);
    rememberOpening(op.id);
    var sts = ls.map(function (_, i) { return L.status(op.id, i); });
    var passed = sts.filter(function (s) { return s.passed; }).length, three = sts.filter(function (s) { return s.stars === 3; }).length;
    var mine = new Set(), known = new Set();
    ls.forEach(function (lvl, i) { lvl.steps.forEach(function (s, j) { if (j % 2 === user) { mine.add(s.node); if (sts[i].passed) known.add(s.node); } }); });
    var acc30 = U.accuracy(op.id, 30), accAll = U.accuracy(op.id), due = L.dueCount(op.id);
    var weakByLevel = {}; U.weakSpots(op.id, 50).forEach(function (w) { if (w.level !== undefined) weakByLevel[w.level] = true; });
    var rows = ls.map(function (lvl, i) {
      var st = sts[i], cls = !st.learned && !st.passed ? 'none' : (st.passed && st.stars >= 2 && !st.due && !weakByLevel[i] ? 'solid' : 'shaky');
      var what = cls === 'none' ? 'Not learned' : st.passed ? st.stars + (st.stars === 1 ? ' star' : ' stars') + (st.due ? ', due' : '') + (weakByLevel[i] ? ', missed moves' : '') : 'Learned, quiz not passed';
      return '<a class="map-row m-' + cls + '" href="#' + (st.learned ? 'quiz' : 'learn') + '-' + op.id + '-' + i + '"><span class="map-dot" aria-hidden="true"></span><span class="map-main"><b>' + esc(lvl.name) + '</b><span>' +
        esc(lvl.steps.slice(0, 8).map(function (s, j) { return (j % 2 ? '' : (j / 2 + 1) + '.') + s.node.san; }).join(' ')) + (lvl.steps.length > 8 ? ' …' : '') + '</span></span><span class="map-st">' + what + '</span></a>';
    }).join('');
    var weak = U.weakSpots(op.id, 3);
    var days = U.lastDays(28), daysOn = days.filter(Boolean).length;
    mount('levels', '<div class="wrap"><div class="page-head">' + pickerHtml('progress', op.id) +
      '<div class="title-row"><h1>How well do I know it?</h1><span class="meta side">' + SIDE_ICON(op.userSide === 'white') + esc(op.name) + ', you play ' + sideName(op) + '</span></div></div>' +
      '<div class="stat-grid">' +
      '<div class="stat"><span>Levels passed</span><strong>' + passed + ' of ' + ls.length + '</strong><span>' + three + ' with three stars</span></div>' +
      '<div class="stat"><span>Moves you know</span><strong>' + known.size + ' of ' + mine.size + '</strong><span>Your moves in passed levels</span></div>' +
      '<div class="stat"><span>Quiz accuracy</span><strong>' + (acc30 === null ? '–' : acc30 + '%') + '</strong><span>' + (acc30 === null ? 'Take a quiz to see it' : 'Last 30 days' + (accAll !== null && accAll !== acc30 ? ', all time ' + accAll + '%' : '')) + '</span></div>' +
      '<div class="stat"><span>Due for review</span><strong>' + due + (due === 1 ? ' line' : ' lines') + '</strong><span>' + (due ? '<a href="#review-' + op.id + '">Review now</a>' : 'Nothing due') + '</span></div></div>' +
      '<div class="prog-cols"><section class="box map" aria-labelledby="map-h"><div class="box-head"><h2 id="map-h">Repertoire map</h2><span class="legend"><span><i class="m-solid"></i>Solid</span><span><i class="m-shaky"></i>Shaky</span><span><i class="m-none"></i>Not learned</span></span></div>' + rows + '</section>' +
      '<div class="prog-side"><section class="box" aria-labelledby="weak-h"><h2 id="weak-h">Weak spots</h2>' +
      (weak.length ? '<p class="sub">The moves you get wrong most often.</p><ol class="weak">' + weak.map(function (w) {
        return '<li><b>' + esc(label(w.ply || 0, w.right || '?')) + '</b>' + (w.ply ? ' after ' + esc(label(w.ply - 1, w.sans.split(' ').pop())) : '') + '. <span>Right ' + w.ok + ' of ' + (w.ok + w.bad) + ' times.</span></li>';
      }).join('') + '</ol><a class="btn btn-primary" href="#drill-weak-' + op.id + '-0">Practise these</a>' : '<p class="sub">No weak spots yet. Moves you miss in quizzes show up here.</p>') + '</section>' +
      '<section class="box" aria-labelledby="act-h"><h2 id="act-h">Last 4 weeks</h2><div class="days" role="img" aria-label="Practised on ' + daysOn + ' of the last 28 days">' +
      days.map(function (d) { return '<span class="' + (d ? 'on' : '') + '"></span>'; }).join('') + '</div><p class="sub">Practised on ' + daysOn + ' of 28 days' + (U.streak() ? ', ' + U.streak() + '-day streak now' : '') + '.</p></section></div></div></div>');
    bindPicker('progress');
  }

  // ---------- Play it out: keep playing a lesson's final position against the engine ----------
  function playView(opId, i) {
    var op = L.opening(opId), ls = L.levels(op.id), lvl = ls[i];
    if (!lvl) { location.hash = '#levels-' + op.id; return; }
    rememberOpening(op.id);
    var me = op.userSide === 'white' ? 'w' : 'b', bookSans = lvl.steps.map(function (s) { return s.node.san; }), bookMoves = lvl.steps.map(function (s) { return { from: s.from, to: s.to }; });
    var hist = [lvl.finalPos], moves = [], sans = [], alive = true, timer = null, thinking = false, warnRows = null, pending = null, over = null;
    var plan = (function () { for (var j = lvl.steps.length - 1; j >= 0; j--) if (j % 2 === userIdx(op)) return lvl.steps[j].node.why; return op.intro; })();
    var STR = { easy: { ms: 250, slack: 140, label: 'Easy' }, club: { ms: 900, slack: 25, label: 'Club' }, strong: { ms: 2500, slack: 0, label: 'Strong' } };
    mount('levels', '<div class="wrap play"><div class="play-board"><div class="player-row"><span>Computer, <span id="str-name"></span></span><span id="turn-note"></span></div><div class="board-frame"><div id="b"></div></div>' +
      '<div class="board-tools"><span class="kbd">You, ' + sideName(op) + '. Book ended after ' + esc(label(bookSans.length - 1, bookSans[bookSans.length - 1])) + '</span><button class="btn btn-quiet" id="flip" type="button">' + icon('flip') + 'Flip board</button></div></div>' +
      '<section class="panel" aria-label="Play it out"><div class="crumb"><a href="#levels-' + op.id + '">' + icon('back') + esc(op.name) + '</a><span>Level ' + (i + 1) + ', ' + esc(lvl.name) + '</span></div>' +
      '<h1>Play it out</h1><p class="sub">The lesson is over, the game isn’t. Keep playing against the computer and practise the plans you learned.</p>' +
      '<div class="seg" role="group" aria-label="Computer strength">' + Object.keys(STR).map(function (k) { return '<button type="button" data-str="' + k + '">' + STR[k].label + '</button>'; }).join('') + '</div>' +
      '<div class="coach plan"><div class="coach-top">Your plan in this position</div><p class="coach-why">' + esc(plan) + '</p>' +
      '<label class="check"><input type="checkbox" id="warn"' + (U.settings().warn ? ' checked' : '') + '>Warn me before I play a mistake</label></div>' +
      '<div id="p" class="panel-body" aria-live="polite"></div></section></div>');
    var board = makeBoard(document.getElementById('b'), me === 'b');
    document.getElementById('flip').onclick = function () { board.flip(); };
    board.el.addEventListener('illegal', function () { shake(board.el); });
    document.getElementById('warn').onchange = function (e) { U.setSetting('warn', e.target.checked); };
    function strength() { return STR[U.settings().strength] ? U.settings().strength : 'club'; }
    function paintSeg() {
      document.querySelectorAll('[data-str]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.str === strength()); b.onclick = function () { U.setSetting('strength', b.dataset.str); paintSeg(); }; });
      document.getElementById('str-name').textContent = STR[strength()].label.toLowerCase() + ' strength';
    }
    function pos() { return hist[hist.length - 1]; }
    function gameOver() {
      var p = pos();
      if (C.legal(p).length) return null;
      return C.inCheck(p) ? (p.turn === me ? 'Checkmate. The computer wins this one.' : 'Checkmate. You win!') : 'Stalemate: a draw.';
    }
    function push(m) { var p = pos(); sans.push(C.san(p, m)); moves.push(m); hist.push(C.apply(p, m)); }
    function engineMove() {
      thinking = true; render();
      var s = STR[strength()], p = pos();
      OL.Engine.analyse(p, s.ms, function (res, done) {
        if (!alive || !done || pos() !== p) return;
        var rows = res.moves, best = rows[0].score;
        var ok = rows.filter(function (r) { return best - r.score <= s.slack && best - r.score < 300; });
        var pick = ok[Math.floor(Math.random() * ok.length)] || rows[0];
        thinking = false; push({ from: pick.from, to: pick.to }); over = gameOver(); render(); yourTurn();
      });
    }
    function yourTurn() {
      warnRows = null;
      if (over || pos().turn !== me) return;
      var p = pos();
      OL.Engine.analyse(p, 900, function (res, done) { if (alive && done && pos() === p) warnRows = res.moves; });
    }
    board.onMove = function (from, to) {
      if (over || thinking || pending || pos().turn !== me) return;
      var m = { from: from, to: to };
      if (document.getElementById('warn').checked && warnRows) {
        var mine = warnRows.filter(function (r) { return r.from === from && r.to === to; })[0], loss = mine ? warnRows[0].score - mine.score : 0;
        if (loss >= 150) { pending = { m: m, loss: loss, better: { from: warnRows[0].from, to: warnRows[0].to } }; render(); return; }
      }
      commit(m);
    };
    function commit(m) {
      pending = null; push(m); U.practised(); over = gameOver(); render();
      if (!over) timer = setTimeout(engineMove, spd(250));
    }
    function render() {
      var p = pos(), lastM = moves.length ? moves[moves.length - 1] : bookMoves[bookMoves.length - 1];
      var arrows = pending ? [{ from: pending.m.from, to: pending.m.to, kind: 'bad' }, { from: pending.better.from, to: pending.better.to, kind: 'good' }] : [];
      coachCtx({ mode: 'play', op: op.id, sans: bookSans.concat(sans), note: 'The lesson plan for this position: ' + plan });
      board.set(p, { last: lastM, arrows: arrows, interactive: !over && !thinking && !pending && p.turn === me });
      document.getElementById('turn-note').textContent = over ? 'Game over' : (p.turn === 'w' ? 'White' : 'Black') + ' to move';
      var h = '';
      if (pending) {
        var bs = C.san(p, pending.better), ps = C.san(p, pending.m);
        h += '<div class="coach is-wrong"><span class="label">' + icon('info') + 'Careful: ' + esc(ps) + ' loses about ' + (pending.loss / 100).toFixed(1) + ' pawns</span>' +
          '<p class="coach-why">Better is <b>' + esc(bs) + '</b> (green arrow). ' + esc((OL.Explain.whyMove(p, pending.better, null)[0]) || '') + '</p></div>';
      } else if (over) {
        h += '<div class="coach is-done"><span class="label">' + icon('check') + esc(over) + '</span></div>';
      } else if (thinking) {
        h += '<p class="thinking"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>The computer is thinking…</p>';
      } else if (p.turn === me) {
        h += '<div class="coach coach-turn"><div class="coach-top">Your move</div><p class="coach-why">Make your move on the board.</p></div>';
      }
      var all = bookSans.concat(sans);
      h += sheetHtml(all, all.length - 1, false);
      var exp = '#explore-' + op.id + '-m-' + bookMoves.concat(moves).map(function (x) { return C.name(x.from) + C.name(x.to); }).join('-');
      if (pending) h += '<div class="actionbar sticky"><button class="btn" id="anyway" type="button">Play ' + esc(ps) + ' anyway</button><button class="btn btn-go grow" id="redo" type="button">Choose another move</button></div>';
      else h += '<div class="actionbar sticky"><button class="btn" id="tb" type="button"' + (moves.length && !thinking ? '' : ' disabled') + '>' + icon('back') + 'Take back</button>' +
        '<a class="btn" href="' + exp + '">Review</a><button class="btn" id="restart" type="button">Restart</button>' +
        (over ? '' : '<button class="btn btn-go grow" id="hint" type="button"' + (!thinking && p.turn === me && warnRows ? '' : ' disabled') + '>' + icon('bulb') + 'Hint</button>') + '</div>';
      var el = document.getElementById('p'); if (!el) return; el.innerHTML = h;
      var q = function (id) { return document.getElementById(id); };
      if (q('redo')) q('redo').onclick = function () { pending = null; render(); };
      if (q('anyway')) q('anyway').onclick = function () { commit(pending.m); };
      if (q('tb')) q('tb').onclick = function () {
        clearTimeout(timer); OL.Engine.cancel(); thinking = false; pending = null; over = null;
        do { hist.pop(); moves.pop(); sans.pop(); } while (moves.length && pos().turn !== me);
        render(); yourTurn();
      };
      if (q('hint')) q('hint').onclick = function () { if (warnRows) { board.set(pos(), { last: lastM, arrows: [{ from: warnRows[0].from, to: warnRows[0].to, kind: 'good' }], interactive: true }); } };
      if (q('restart')) q('restart').onclick = function () { clearTimeout(timer); OL.Engine.cancel(); hist = [lvl.finalPos]; moves = []; sans = []; thinking = false; pending = null; over = null; start(); };
    }
    function start() { over = gameOver(); render(); if (!over) { if (pos().turn === me) yourTurn(); else timer = setTimeout(engineMove, spd(600)); } }
    paintSeg(); start();
    return function () { alive = false; clearTimeout(timer); OL.Engine.cancel(); };
  }

  // ---------- My games: where real games left your lessons ----------
  // ---------- Find my mistakes: pick games, check them, report, habit pages, plan and training ----------
  var AZ = OL.Analyze;
  var SITE_NAMES = { lichess: 'Lichess', chesscom: 'Chess.com', file: 'your file' };
  var SPEED_NAMES = { bullet: 'Bullet', blitz: 'Blitz', rapid: 'Rapid', classical: 'Classical and daily', unknown: 'No time control' };
  var PIECE = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
  var NUMW = ['No', 'One', 'Two', 'Three'];
  var plural = function (n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); };
  var pctOf = function (a, b) { return b ? Math.round(a / b * 100) : 0; };
  var fmtDay = function (t) { var d = new Date(t), y = d.getFullYear() !== new Date().getFullYear(); return d.toLocaleDateString('en-GB', y ? { day: 'numeric', month: 'long', year: 'numeric' } : { day: 'numeric', month: 'long' }); };
  var opName = function (g) { return g.book ? L.opening(g.book.op).name : ((g.opening || '').split(':')[0] || 'Unknown opening'); };
  var resWord = { win: 'won', loss: 'lost', draw: 'drawn' };
  var gameLink = function (g, ply) { return g.url ? g.url + (g.site !== 'chesscom' && /lichess\.org/.test(g.url) && ply != null ? '#' + (ply + 1) : '') : ''; };
  var stripSan = function (s) { return String(s).replace(/[+#?!]/g, ''); };
  var sansOf = function (s) { return s ? s.split(' ').filter(Boolean) : []; };

  // A small board with the move played marked: red for the mistake, blue for the better move.
  function markBoard(pos, flipped, labelText, marks) {
    var h = '';
    for (var d = 0; d < 64; d++) {
      var i = flipped ? 63 - d : d, light = ((i >> 3) + (i & 7)) % 2 === 0, p = pos.b[i];
      h += '<span class="' + (light ? 'l' : 'd') + (marks && marks[i] ? ' m-' + marks[i] : '') + '">' + (p !== '.' ? OL.pieceSvg(p) : '') + '</span>';
    }
    return '<div class="mini-board" role="img" aria-label="' + esc(labelText) + '">' + h + '</div>';
  }
  // The position after the mistake, with the mistake and the better move marked.
  function mistakeBoard(it, small) {
    var m = it.m, before = playSans(sansOf(m.sans));
    if (!before) return '';
    var find = function (san) { return C.legal(before).filter(function (x) { return stripSan(C.san(before, x)) === stripSan(san); })[0]; };
    var bad = find(m.played), good = m.best && m.best !== m.played ? find(m.best) : null, marks = {};
    if (good) { marks[good.from] = 'good'; marks[good.to] = 'good'; }
    if (bad) { marks[bad.from] = 'bad'; marks[bad.to] = 'bad'; }
    var shown = bad ? C.apply(before, bad) : before;
    return markBoard(shown, it.g.color === 'black', opName(it.g) + ', move ' + m.move + '. You played ' + m.played + (m.best ? '. Better was ' + m.best : ''), marks);
  }
  function mistakeLine(m, g) {
    var mv = 'Move ' + m.move + ': ';
    var s = m.cat === 'hang' ? mv + 'your ' + PIECE[m.lost] + ' could be taken' + (m.by === 'p' ? ' by a pawn' : '')
      : m.cat === 'free' ? mv + 'you could have won material with ' + m.best
      : m.cat === 'mate' ? mv + m.played + ' allowed checkmate'
      : m.cat === 'missedmate' ? mv + 'you had checkmate with ' + m.best
      : mv + m.played + ' was a big mistake, ' + m.best + ' was better';
    return s + (m.fast && m.spent != null ? ', after ' + plural(Math.round(m.spent), 'second') + ' of thought' : '');
  }
  var gameMeta = function (g) { return opName(g) + ', ' + (SPEED_NAMES[g.speed] || g.speed).toLowerCase() + ', against ' + g.opp + (g.oppR ? ' (' + g.oppR + ')' : ''); };
  var TAG = { hang: 'Piece lost', free: 'Missed', mate: 'Mate', missedmate: 'Missed mate', other: 'Mistake', book: 'Opening', fast: 'Too fast', slip: 'Slipped', kingCentre: 'King', time: 'Clock' };
  var tag = function (k) { return '<span class="mx-tag t-' + AZ.HABITS[k].tone + '">' + TAG[k] + '</span>'; };

  function habitSentence(k, S, ex) {
    var st = S.stat[k], c = st.count, cost = st.cost.length, n = S.n, M = ex && ex.m;
    switch (k) {
      case 'hang': return plural(c, 'time') + ' in ' + plural(n, 'game') + '.' + (cost ? ' You lost ' + cost + ' of those games.' : '') + (M && M.reply ? ' Here, ' + label(M.ply, M.played) + ' lets ' + M.reply + ' take your ' + PIECE[M.lost] + '.' : '');
      case 'fast': return c + ' of your ' + S.total + ' big mistakes took under 5 seconds, with time still on your clock.' + (M ? ' ' + label(M.ply, M.played) + ' took ' + plural(Math.max(1, Math.round(M.spent)), 'second') + '.' : '');
      case 'slip': return 'In ' + plural(c, 'game') + ' you were clearly winning and did not win.' + (M ? ' Here, ' + label(M.ply, M.played) + ' let it go.' : '');
      case 'free': return plural(c, 'time') + ' your opponent left something unprotected and you did not take it.' + (M ? ' Here, ' + label(M.ply, M.best) + ' wins material.' : '');
      case 'mate': return plural(c, 'time') + ' your move allowed checkmate.' + (cost ? ' It decided ' + plural(cost, 'game') + '.' : '');
      case 'missedmate': return plural(c, 'time') + ' you had checkmate and played something else.';
      case 'book': return 'In ' + plural(c, 'game') + ' you played a different move from your lesson.' + (M ? ' Here you played ' + label(M.ply, M.played) + '. Your lesson move is ' + M.best + '.' : '');
      case 'kingCentre': return 'In ' + plural(c, 'game') + ' you had not castled by move 12.' + (cost ? ' You lost ' + cost + ' of them.' : '');
      case 'time': return 'You lost ' + plural(c, 'game') + ' on time.';
      default: return plural(c, 'big mistake') + ' that fit no other pattern.';
    }
  }
  function habitCard(k, S, rank, used) {
    var H = AZ.HABITS[k], its = S.items[k] || [], st = S.stat[k];
    var ex = its.filter(function (it) { return !used || !used[it.key]; })[0] || its[0];
    if (ex && used) used[ex.key] = true;
    var top = ['1. Costs you the most', '2. Next most costly', '3. Also costly'][rank] || '';
    var visual = ex ? '<div class="mx-card-board">' + mistakeBoard(ex) + '</div>'
      : '<div class="mx-card-num"><strong>' + st.count + '</strong><span>' + esc(H.short.toLowerCase()) + '</span></div>';
    var train = H.drill && its.length ? '<a class="mx-link" href="#fix-' + k + '-0">Train them</a>' : '';
    return '<article class="mx-card">' + visual + '<div class="mx-card-body"><span class="mx-rank c-' + H.tone + '">' + top + '</span><h3>' + esc(H.title) + '</h3>' +
      '<p>' + esc(habitSentence(k, S, ex)) + '</p><div class="mx-card-acts"><a class="btn" href="#habit-' + k + '">See all ' + Math.max(st.count, its.length) + '</a>' + train + '</div></div></article>';
  }

  function gamesView() {
    var st = U.settings(), site = st.gamesSite || 'lichess', period = st.gamesPeriod || '30', alive = true, J = AZ.job(), last = AZ.latest();
    if (OL.inClaude) site = 'file';
    var fileText = '', fileNames = [], lookT = null;
    var periods = function () { return (site === 'file' ? [['all', 'All games in the file']] : []).concat([['7', 'Last 7 days'], ['30', 'Last month'], ['90', 'Last 3 months'], ['365', 'Last year'], ['custom', 'Choose dates']]); };
    var h = '<div class="wrap mx"><div class="page-head">' + Talk.hello('My games', 'Give me your username. I check your real games, find the mistakes you make again and again, and turn them into training.') + '<p class="visually-hidden"></p></div>';
    if (J && J.state === 'running') h += '<div class="mx-banner"><div><strong>Checking ' + plural(J.total, 'game') + ' for ' + esc(J.meta.user) + '</strong><span>' + J.done + ' done so far.</span></div><a class="btn btn-primary" href="#check">See the progress</a></div>';
    else if (last) h += '<div class="mx-banner"><div><strong>Your last report: ' + esc(last.user) + ' on ' + SITE_NAMES[last.site] + '</strong><span>' + plural(last.games.length, 'game') + ', checked ' + ago(last.at).toLowerCase() + '.</span></div><a class="btn btn-primary" href="#report">Open the report</a></div>';
    h += '<div class="mx-cols"><form class="box mx-form" id="mxf" novalidate>' +
      '<fieldset><legend>Where are your games?</legend><div class="mx-sources">' +
      [['lichess', 'Lichess', 'Fetched by username'], ['chesscom', 'Chess.com', 'Fetched by username'], ['file', 'Upload a file', 'Any site, or over the board']].map(function (s) {
        return '<button type="button" class="mx-source" data-src="' + s[0] + '"><strong>' + s[1] + '</strong><span>' + s[2] + '</span></button>';
      }).join('') + '</div></fieldset>' +
      '<div id="mxu-wrap"><label class="field"><span id="mxu-label">Username</span><input id="mxu" autocomplete="username" spellcheck="false" autocapitalize="off" value="' + esc(st.gamesUser || '') + '"></label><p class="mx-found" id="mxu-found" role="status"></p></div>' +
      '<div id="mxfile" hidden><label class="mx-drop" for="mxpgn" id="mxdrop">' + icon('upload') + '<strong>Drop a .pgn file here, or choose one</strong><span id="mxfile-name">One file can hold hundreds of games.</span></label>' +
      '<input id="mxpgn" type="file" accept=".pgn,text/plain,application/x-chess-pgn" class="visually-hidden">' +
      '<details class="mx-paste"><summary>Or paste the games as text</summary><label class="visually-hidden" for="mxpaste">Games in PGN format</label><textarea id="mxpaste" rows="6" spellcheck="false" placeholder="[Event &quot;Club game&quot;]&#10;1. e4 e5 2. Nf3 ..."></textarea></details>' +
      '<label class="field" id="mxname-wrap" hidden><span>Which player are you?</span><span class="select"><select id="mxname"></select></span></label></div>' +
      '<fieldset><legend>Time period</legend><div class="mx-chips" id="mxperiods"></div>' +
      '<div class="mx-dates" id="mxdates" hidden><label class="field"><span>From</span><input type="date" id="mxfrom"></label><label class="field"><span>To</span><input type="date" id="mxto"></label></div></fieldset>' +
      '<p class="mx-err" id="mxerr" role="alert"></p>' +
      '<div class="mx-go"><button class="btn btn-go mx-big" type="submit" id="mxgo">Find my games</button><span class="mx-note">Your games are checked here, in your browser. Nothing is sent to Tempo.</span></div></form>' +
      '<aside class="mx-aside"><section class="box"><h2>Games somewhere else?</h2><p class="sub">Download them as a PGN file, then choose Upload a file.</p><dl class="mx-how">' +
      '<div><dt>Lichess</dt><dd>Your profile, then Export games.</dd></div><div><dt>Chess.com</dt><dd>Archive, pick the month, then Download.</dd></div><div><dt>Over-the-board games</dt><dd>Export them from ChessBase or your tournament app, or type the moves into a PGN file.</dd></div></dl></section>' +
      '<section class="box"><h2>What you get</h2><ul class="mx-list"><li>The habits that cost you the most games, shown in your own positions</li><li>When in the game your mistakes happen</li><li>A 7-day training plan made from your mistakes</li></ul></section></aside></div>' +
      '<div id="mx2"></div></div>';
    mount('games', h);
    var q = function (id) { return document.getElementById(id); }, err = q('mxerr');
    function paintPeriods() {
      var ps = periods(); if (!ps.some(function (p) { return p[0] === period; })) period = ps[0][0];
      q('mxperiods').innerHTML = ps.map(function (p) { return '<button type="button" class="mx-chip" data-period="' + p[0] + '" aria-pressed="' + (p[0] === period) + '">' + p[1] + '</button>'; }).join('');
      q('mxdates').hidden = period !== 'custom';
      q('mxperiods').querySelectorAll('[data-period]').forEach(function (b) { b.onclick = function () { period = b.dataset.period; paintPeriods(); }; });
    }
    function paintSource() {
      document.querySelectorAll('[data-src]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.src === site); b.onclick = function () { if (OL.inClaude && b.dataset.src !== 'file') { err.innerHTML = 'Inside Claude this page can’t reach ' + SITE_NAMES[b.dataset.src] + '. Download your games as a PGN file and upload them here, or use <a href="https://silver2er0.github.io/opening-lab/#games">the web version of Tempo</a>, which downloads them for you.'; return; } var was = site; site = b.dataset.src; if (site === 'file' && was !== 'file') period = 'all'; if (site !== 'file' && period === 'all') period = '30'; err.textContent = ''; paintSource(); lookup(); }; });
      q('mxu-wrap').hidden = site === 'file'; q('mxfile').hidden = site !== 'file';
      q('mxu-label').textContent = site === 'chesscom' ? 'Chess.com username' : 'Lichess username';
      q('mxgo').textContent = site === 'file' ? 'Read my games' : 'Find my games';
      paintPeriods();
    }
    function lookup() {
      clearTimeout(lookT); var out = q('mxu-found'), u = q('mxu').value.trim();
      out.textContent = ''; out.className = 'mx-found';
      if (site === 'file' || u.length < 2) return;
      lookT = setTimeout(function () {
        var s0 = site;
        AZ.checkUser(site, u).then(function (r) {
          if (!alive || s0 !== site || u !== q('mxu').value.trim()) return;
          out.className = 'mx-found ok'; out.innerHTML = icon('check') + 'Found ' + esc(r.name) + (r.rating ? ', rated ' + r.rating + ' in ' + (r.speed === 'daily' ? 'daily chess' : r.speed) : '');
        }).catch(function (e) { if (alive && s0 === site) { out.className = 'mx-found no'; out.textContent = e.message; } });
      }, 600);
    }
    q('mxu').oninput = lookup;
    function readText(text, name) {
      fileText = text;
      var parsed = AZ.parsePgn(text); fileNames = AZ.namesInPgn(parsed);
      q('mxfile-name').textContent = parsed.length ? (name ? name + ': ' : '') + plural(parsed.length, 'game') + ' found' : 'No games found in that text. Is it a PGN file?';
      var sel = q('mxname'), saved = (st.gamesUser || '').toLowerCase();
      sel.innerHTML = fileNames.slice(0, 40).map(function (x) { return '<option value="' + esc(x.name) + '"' + (x.name.toLowerCase() === saved ? ' selected' : '') + '>' + esc(x.name) + ' (' + plural(x.games, 'game') + ')</option>'; }).join('');
      q('mxname-wrap').hidden = !fileNames.length;
    }
    q('mxpgn').onchange = function (e) { var f = e.target.files[0]; if (f) f.text().then(function (t) { readText(t, f.name); }); };
    var drop = q('mxdrop');
    drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.classList.add('over'); });
    drop.addEventListener('dragleave', function () { drop.classList.remove('over'); });
    drop.addEventListener('drop', function (e) { e.preventDefault(); drop.classList.remove('over'); var f = e.dataTransfer.files[0]; if (f) f.text().then(function (t) { readText(t, f.name); }); });
    var pasteT = null; q('mxpaste').oninput = function (e) { clearTimeout(pasteT); var v = e.target.value; pasteT = setTimeout(function () { readText(v, ''); }, 400); };
    paintSource();
    if (st.gamesUser) lookup();
    function range() {
      if (period === 'all') return { since: 0, until: 0 };
      if (period === 'custom') {
        var a = q('mxfrom').value, b = q('mxto').value;
        if (!a) return null;
        return { since: Date.parse(a + 'T00:00:00Z'), until: b ? Date.parse(b + 'T23:59:59Z') : 0 };
      }
      return { since: Date.now() - (+period) * 864e5, until: 0 };
    }
    q('mxf').onsubmit = function (e) {
      e.preventDefault(); err.textContent = '';
      var r = range(); if (!r) { err.textContent = 'Choose the first day of the period.'; return; }
      U.setSetting('gamesSite', site); U.setSetting('gamesPeriod', period);
      var out = q('mx2');
      if (site === 'file') {
        var who = q('mxname').value;
        if (!fileText || !who) { err.textContent = 'Choose a PGN file or paste your games first.'; return; }
        U.setSetting('gamesUser', who);
        found(AZ.fromFile(fileText, who, r), { site: 'file', user: who, since: r.since, until: r.until });
        return;
      }
      var u = q('mxu').value.trim();
      if (!u) { err.textContent = 'Type your ' + SITE_NAMES[site] + ' username.'; q('mxu').focus(); return; }
      U.setSetting('gamesUser', u);
      var btn = q('mxgo'); btn.disabled = true;
      out.innerHTML = '<p class="thinking box"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><span id="mxdl">Downloading your games from ' + SITE_NAMES[site] + '…</span></p>';
      out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      var onCount = function (n) { var x = q('mxdl'); if (x) x.textContent = 'Downloading your games from ' + SITE_NAMES[site] + '… ' + plural(n, 'game') + ' so far'; };
      (site === 'lichess' ? AZ.fetchLichess(u, r, onCount) : AZ.fetchChessCom(u, r, onCount)).then(function (games) {
        if (!alive) return; btn.disabled = false;
        found(games, { site: site, user: u, since: r.since, until: r.until });
      }).catch(function (x) {
        if (!alive) return; btn.disabled = false;
        out.innerHTML = ''; err.textContent = 'Could not download the games. ' + (x && x.message ? x.message : 'Check your internet connection and try again.');
      });
    };
    function found(games, meta) {
      var out = q('mx2');
      if (!games.length) { out.innerHTML = '<div class="box"><h2>No games found</h2><p class="sub">' + esc(meta.user) + ' has no standard chess games on ' + SITE_NAMES[meta.site] + ' in this period. Try a longer period' + (meta.site === 'file' ? ', or check that you picked the right player.' : ', or check the spelling of the username.') + '</p></div>'; return; }
      var cnt = {}; games.forEach(function (g) { cnt[g.speed] = (cnt[g.speed] || 0) + 1; });
      var speeds = ['bullet', 'blitz', 'rapid', 'classical', 'unknown'].filter(function (s) { return cnt[s]; });
      var onlyBullet = speeds.length === 1 && speeds[0] === 'bullet';
      var dates = games.map(function (g) { return g.date; }).filter(Boolean), first = Math.min.apply(null, dates), lastD = Math.max.apply(null, dates);
      var color = 'both';
      out.innerHTML = '<section class="box mx-step2" aria-labelledby="mx2-h"><div class="box-head"><h2 id="mx2-h">Found ' + plural(games.length, 'game') + '</h2>' +
        (dates.length ? '<span class="sub">' + fmtDay(first) + ' to ' + fmtDay(lastD) + '</span>' : '') + '</div>' +
        (games.length >= AZ.MAX_GAMES ? '<p class="sub">That is the most checked at once, so these are your newest ' + AZ.MAX_GAMES + '.</p>' : '') +
        '<div class="mx-opts"><fieldset><legend>Game speed</legend>' + speeds.map(function (s) {
          return '<label class="check"><input type="checkbox" data-spd="' + s + '"' + (s !== 'bullet' || onlyBullet ? ' checked' : '') + '>' + SPEED_NAMES[s] + ' <span class="mx-n">' + plural(cnt[s], 'game') + '</span></label>';
        }).join('') + '</fieldset>' +
        '<fieldset><legend>Your colour</legend><div class="seg" role="group" aria-label="Your colour">' + [['both', 'Both'], ['white', 'White'], ['black', 'Black']].map(function (c) { return '<button type="button" data-col="' + c[0] + '" aria-pressed="' + (c[0] === 'both') + '">' + c[1] + '</button>'; }).join('') + '</div></fieldset>' +
        '<fieldset><legend>How deep</legend><label class="mx-depth"><input type="radio" name="mxd" value="quick" checked><span><strong>Quick check</strong><span id="mxq"></span></span></label>' +
        '<label class="mx-depth"><input type="radio" name="mxd" value="deep"><span><strong>Deep check</strong><span id="mxdp"></span></span></label></fieldset></div>' +
        '<div class="mx-go"><button class="btn btn-go mx-big" id="mxrun" type="button"></button></div></section>';
      function sel() {
        var on = [].filter.call(out.querySelectorAll('[data-spd]'), function (c) { return c.checked; }).map(function (c) { return c.dataset.spd; });
        return games.filter(function (g) { return on.indexOf(g.speed) >= 0 && (color === 'both' || g.color === color); });
      }
      function upd() {
        var s = sel(), mins = function (d) { var m = AZ.estimate(s, d); return m <= 1 ? 'About a minute' : 'About ' + m + ' minutes'; };
        q('mxq').textContent = 'Big mistakes only. ' + mins(false) + '.';
        q('mxdp').textContent = 'Smaller slips too. ' + mins(true) + '.';
        var b = q('mxrun'); b.textContent = s.length ? 'Check my ' + plural(s.length, 'game') : 'Choose at least one game speed'; b.disabled = !s.length;
      }
      out.querySelectorAll('[data-spd]').forEach(function (c) { c.onchange = upd; });
      out.querySelectorAll('[data-col]').forEach(function (b) { b.onclick = function () { color = b.dataset.col; out.querySelectorAll('[data-col]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); upd(); }; });
      upd();
      out.scrollIntoView({ behavior: 'smooth', block: 'start' });
      q('mxrun').onclick = function () {
        var s = sel(); if (!s.length) return;
        var deep = out.querySelector('input[name=mxd]:checked').value === 'deep';
        var name = meta.user;
        AZ.start({ id: Date.now().toString(36), site: meta.site, user: name, since: meta.since || first || 0, until: meta.until || 0, speeds: speeds.filter(function (x) { var c = out.querySelector('[data-spd="' + x + '"]'); return c && c.checked; }), color: color }, s, deep);
        location.hash = '#check';
      };
    }
    return function () { alive = false; clearTimeout(lookT); };
  }

  function checkView() {
    var J = AZ.job();
    if (!J) { location.hash = AZ.latest() ? '#report' : '#games'; return; }
    mount('games', '<div class="wrap mx"><section class="box mx-prog" aria-labelledby="pg-h"><div class="mx-prog-top"><div><span class="sub" id="pg-meta"></span><h1 id="pg-h" class="mx-h1"></h1></div><span class="mx-eta" id="pg-eta"></span></div>' +
      '<div class="mx-bar" role="progressbar" aria-label="Games checked" aria-valuemin="0" aria-valuemax="' + J.total + '" id="pg-bar"><span></span></div><div class="actionbar" id="pg-acts"></div></section>' +
      '<div class="mx-two"><section class="box" aria-labelledby="sf-h"><h2 id="sf-h">Patterns found so far</h2><div id="pg-tally" class="mx-bars"></div></section>' +
      '<section class="box mx-feed" aria-labelledby="fd-h"><h2 id="fd-h">Just found</h2><ol id="pg-feed"></ol></section></div></div>');
    var q = function (id) { return document.getElementById(id); }, wasDone = J.state === 'done', go = null;
    q('pg-meta').textContent = J.meta.user + ' on ' + SITE_NAMES[J.meta.site] + (J.deep ? ', deep check' : ', quick check');
    function paint() {
      var st = J.state, d = J.done, t = J.total;
      q('pg-h').textContent = st === 'done' ? 'All ' + plural(t, 'game') + ' checked' : st === 'cancelled' ? 'Check stopped after ' + plural(d, 'game') : 'Checking game ' + Math.min(d + 1, t) + ' of ' + t;
      var el = (Date.now() - J.started) / 1000, left = d ? el / d * (t - d) : null;
      q('pg-eta').textContent = st !== 'running' ? '' : left == null ? 'Starting the engine…' : left < 50 ? 'Less than a minute left' : 'About ' + plural(Math.round(left / 60) || 1, 'minute') + ' left';
      var bar = q('pg-bar'); bar.setAttribute('aria-valuenow', d); bar.firstChild.style.width = (t ? d / t * 100 : 0) + '%';
      q('pg-acts').innerHTML = st === 'running'
        ? (d ? '<button class="btn" id="pg-so" type="button">See the report so far</button>' : '') + '<button class="btn btn-quiet" id="pg-stop" type="button">Stop</button><span class="sub">The report fills in as each game finishes. You can keep training in another tab.</span>'
        : '<a class="btn btn-go" href="#report">Open my report</a>';
      if (q('pg-so')) q('pg-so').onclick = function () { AZ.save(J.report()); location.hash = '#report'; };
      if (q('pg-stop')) q('pg-stop').onclick = function () { J.cancel(); if (J.done) AZ.save(J.report()); };
      var rep = J.report(), S = AZ.summary(rep);
      var keys = ['hang', 'fast', 'free', 'slip', 'book', 'mate'].filter(function (k) { return k !== 'fast' || S.clock.any; });
      var max = Math.max.apply(null, keys.map(function (k) { return S.stat[k].count; }).concat([1]));
      q('pg-tally').innerHTML = keys.map(function (k) { var c = S.stat[k].count; return '<div class="mx-barrow"><div><span>' + esc(AZ.HABITS[k].short) + '</span><strong>' + c + '</strong></div><span class="meter"><span style="width:' + pctOf(c, max) + '%"></span></span></div>'; }).join('');
      q('pg-feed').innerHTML = J.feed.length ? J.feed.map(function (f) {
        return '<li>' + tag(f.m.cat) + '<div><strong>' + esc(mistakeLine(f.m, f.g)) + '</strong><span>' + esc(gameMeta(f.g)) + '</span></div></li>';
      }).join('') : '<li class="sub">Nothing yet. Big mistakes show up here as they are found.</li>';
      if (st === 'done' && !wasDone && !go) go = setTimeout(function () { if (location.hash === '#check') location.hash = '#report'; }, 1200);
    }
    var off = J.on(paint); paint();
    var tick = setInterval(function () { if (J.state === 'running') paint(); }, 5000);
    return function () { off(); clearInterval(tick); clearTimeout(go); };
  }

  function whenChart(S) {
    var max = Math.max.apply(null, S.hist.concat([1])), b = S.band, be = S.bookEnd;
    var bars = S.hist.map(function (n, i) { var hot = i + 1 >= b.from && i + 1 <= b.to; return '<span class="' + (hot ? 'hot' : '') + '" style="height:' + Math.max(2, Math.round(n / max * 100)) + '%"></span>'; }).join('');
    return '<div class="mx-when"><div class="mx-band" style="left:' + ((b.from - 1) * 2) + '%;width:' + ((b.to - b.from + 1) * 2) + '%"><span>Moves ' + b.from + ' to ' + b.to + ': ' + b.share + '% of your mistakes</span></div>' +
      (be ? '<div class="mx-bookend" style="left:' + (Math.min(49, be) * 2) + '%"></div>' : '') +
      '<div class="mx-hist" role="img" aria-label="Big mistakes by move number. The most come at moves ' + b.from + ' to ' + b.to + '.">' + bars + '</div>' +
      '<div class="mx-axis"><span>Move 1</span><span>10</span><span>20</span><span>30</span><span>40</span><span>50+</span></div></div>';
  }
  function trendSvg(weeks) {
    var vals = weeks.map(function (w) { return w.mistakes / w.games; }), hi = Math.max.apply(null, vals.concat([0.5])), lo = 0;
    var x = function (i) { return 10 + i * (280 / Math.max(1, vals.length - 1)); }, y = function (v) { return Math.round(105 - (v - lo) / (hi - lo || 1) * 90); };
    var pts = vals.map(function (v, i) { return x(i) + ',' + y(v); }).join(' ');
    return '<svg class="mx-trend" viewBox="0 0 300 120" role="img" aria-label="Big mistakes per game, week by week, from ' + vals[0].toFixed(1) + ' to ' + vals[vals.length - 1].toFixed(1) + '"><line x1="0" y1="110" x2="300" y2="110"></line><polyline points="' + pts + '"></polyline>' +
      vals.map(function (v, i) { return '<circle cx="' + x(i) + '" cy="' + y(v) + '" r="4"></circle>'; }).join('') + '</svg>';
  }
  function exploreLink(op, sans) {
    var pos = C.start(), path = [];
    for (var i = 0; i < sans.length; i++) {
      var m = C.legal(pos).filter(function (x) { return stripSan(C.san(pos, x)) === stripSan(sans[i]); })[0];
      if (!m) break; path.push(C.name(m.from) + C.name(m.to)); pos = C.apply(pos, m);
    }
    return '#explore-' + op + '-m-' + path.join('-');
  }
  var lineText = function (sans) { return sans.map(function (s, j) { return (j % 2 ? '' : (j / 2 + 1) + '.') + s; }).join(' '); };

  function reportView() {
    var rep = AZ.latest();
    if (!rep) { location.hash = '#games'; return; }
    var J = AZ.job(), running = J && J.state === 'running' && J.meta.id === rep.id;
    var S = AZ.summary(rep), G = rep.games, k = S.top.length, cost = S.union.length, R = S.results;
    var dates = G.map(function (g) { return g.date; }).filter(Boolean);
    var scope = rep.user + ' on ' + SITE_NAMES[rep.site] + ', ' + plural(G.length, 'game') + (dates.length ? ', ' + fmtDay(Math.min.apply(null, dates)) + ' to ' + fmtDay(Math.max.apply(null, dates)) : '');
    var h1 = !G.length ? 'No games checked yet' : k ? (cost ? NUMW[k] + (k === 1 ? ' habit cost you ' : ' habits cost you ') + plural(cost, 'game') : NUMW[k] + (k === 1 ? ' habit keeps' : ' habits keep') + ' coming back') : 'No mistake keeps coming back';
    var lede = 'You won ' + R.win + ', drew ' + R.draw + ' and lost ' + R.loss + '.' + (cost ? ' In ' + cost + ' of these games, one of the habits below decided the result. Fix them first.' : k ? ' These are the mistakes you make most often.' : ' Check more games to find patterns.');
    var h = '<div class="wrap mx">';
    if (running) h += '<div class="mx-banner"><div><strong>Still checking: ' + J.done + ' of ' + J.total + ' games done</strong><span>This report grows as the rest finish.</span></div><a class="btn" href="#check">See the progress</a></div>';
    h += '<div class="mx-head"><div><span class="sub">' + esc(scope) + '</span><h1 class="page-title">' + esc(h1) + '</h1><p class="mx-lede">' + esc(lede) + '</p></div>' +
      '<div class="actionbar">' + (k ? '<a class="btn btn-go" href="#plan">Start my training plan</a>' : '') + '<a class="btn" href="#games">Check other games</a></div></div>';
    var used = {};
    if (k) h += '<section aria-labelledby="hb-h" class="mx-sec"><h2 id="hb-h" class="mx-h2">Your habits, most costly first</h2><div class="mx-cards">' + S.top.map(function (key, i) { return habitCard(key, S, i, used); }).join('') + '</div></section>';
    if (S.total >= 5) {
      var whenText = (S.bookEnd ? 'Your lessons cover you until move ' + S.bookEnd + ' on average. ' : '') + 'Most of your big mistakes come at moves ' + S.band.from + ' to ' + S.band.to + '.' + (S.bookEnd && S.band.from > S.bookEnd ? ' That is where to study next.' : '');
      h += '<section class="box mx-sec" aria-labelledby="wh-h"><div class="box-head"><div><h2 id="wh-h">When your mistakes happen</h2><p class="sub">' + esc(whenText) + '</p></div><span class="sub">Big mistakes by move number, all ' + plural(G.length, 'game') + '</span></div>' + whenChart(S) +
        (S.bookEnd ? '<p class="mx-legend"><span class="mx-dash" aria-hidden="true"></span>Where your lessons usually end</p>' : '') + '</section>';
    }
    var ph = S.phases, maxPh = Math.max(ph.opening, ph.middlegame, ph.endgame, 1), rate = function (v) { return (v / S.n).toFixed(1); };
    var boxes = '<section class="box" aria-labelledby="ph-h"><h2 id="ph-h">Big mistakes per game, by stage</h2><div class="mx-bars">' +
      [['Opening, moves 1 to 12', ph.opening], ['Middlegame', ph.middlegame], ['Endgame', ph.endgame]].map(function (p) {
        return '<div class="mx-barrow"><div><span>' + p[0] + '</span><strong>' + rate(p[1]) + '</strong></div><span class="meter ink"><span style="width:' + pctOf(p[1], maxPh) + '%"></span></span></div>';
      }).join('') + '</div><p class="sub">' + (S.total ? 'The ' + (ph.middlegame >= ph.opening && ph.middlegame >= ph.endgame ? 'middlegame' : ph.endgame >= ph.opening ? 'endgame' : 'opening') + ' is where your games go wrong.' : 'No big mistakes found.') + '</p></section>';
    var ck = S.clock;
    if (ck.any) {
      var msg = ck.left20 != null && ck.left20 >= 40 && ck.fastShare >= 50 ? 'You are not short of time. You have time to check before moving.' : ck.lostOnTime >= 2 ? 'Time trouble costs you games. Play your opening moves faster: you know them.' : 'Use your time on the moves after your lessons end.';
      boxes += '<section class="box" aria-labelledby="ck-h"><h2 id="ck-h">You and the clock</h2><dl class="mx-dl">' +
        (ck.fastShare != null ? '<div><dt>Big mistakes made in under 5 seconds</dt><dd>' + ck.fastShare + '%</dd></div>' : '') +
        '<div><dt>Games lost on time</dt><dd>' + ck.lostOnTime + '</dd></div>' +
        (ck.left20 != null ? '<div><dt>Time left at move 20, on average</dt><dd>' + ck.left20 + '%</dd></div>' : '') + '</dl><p class="sub">' + msg + '</p></section>';
    }
    if (S.weeks.length >= 2) {
      var w0 = S.weeks[0], w1 = S.weeks[S.weeks.length - 1], a = (w0.mistakes / w0.games).toFixed(1), b = (w1.mistakes / w1.games).toFixed(1);
      boxes += '<section class="box" aria-labelledby="tr-h"><h2 id="tr-h">Week by week</h2><p>Big mistakes per game went from <strong>' + a + '</strong> to <strong>' + b + '</strong>' + (+b < +a ? '. Keep going.' : +b > +a ? '.' : '.') + '</p>' + trendSvg(S.weeks) +
        '<div class="mx-axis2"><span>Week of ' + fmtDay(w0.t) + '</span><span>Week of ' + fmtDay(w1.t) + '</span></div></section>';
    }
    h += '<div class="mx-three mx-sec">' + boxes + '</div>';
    var rows = S.openings.map(function (o) {
      var name = o.op ? L.opening(o.op).name : o.name, side = o.op ? 'As ' + sideName(L.opening(o.op)) : o.color ? 'As ' + (o.color === 'white' ? 'White' : 'Black') + ', not in your lessons' : 'Not in your lessons';
      var lefts = Object.keys(o.left).sort(function (x, y) { return o.left[y] - o.left[x]; }), where = '', cats = Object.keys(o.cats).sort(function (x, y) { return o.cats[y].n - o.cats[x].n; });
      if (lefts.length) { var p = lefts[0].split('|'); where = 'You leave the lesson at move ' + (Math.floor(+p[0] / 2) + 1) + ' with ' + p[1] + '. Your lesson move is ' + p[2] + '.'; }
      else if (cats.length) { var cm = o.cats[cats[0]].moves.slice().sort(function (x, y) { return x - y; }), med = cm[Math.floor(cm.length / 2)]; where = AZ.HABITS[cats[0]].short + ', around move ' + med; }
      else where = 'No big mistakes here';
      var act = o.op ? '<a href="' + (lefts.length ? '#fix-book-0' : '#levels-' + o.op) + '">Train it</a>' : '<a href="#openings">Find a lesson</a>';
      return '<tr><th scope="row">' + esc(name) + '<span>' + esc(side) + '</span></th><td class="tnum">' + o.games + '</td><td class="tnum"><b>' + pctOf(o.pts, o.games) + '%</b></td><td>' + esc(where) + '</td><td>' + act + '</td></tr>';
    }).join('');
    h += '<section class="box mx-sec mx-table" aria-labelledby="op-h"><h2 id="op-h">Your openings</h2><div class="mx-scroll"><table><thead><tr><th scope="col">Opening</th><th scope="col" class="tnum">Games</th><th scope="col" class="tnum">Your score</th><th scope="col">Where it goes wrong</th><th scope="col"><span class="visually-hidden">Action</span></th></tr></thead><tbody>' + rows + '</tbody></table></div></section>';
    if (S.surprises.length) h += '<section class="box mx-sec" aria-labelledby="su-h"><h2 id="su-h">Moves your opponents surprised you with</h2><p class="sub">These left your lessons. See the best answer to each.</p>' +
      S.surprises.map(function (x) { var s = sansOf(x.sans); return '<div class="opp-row"><div><b>' + esc(lineText(s)) + '</b><span>' + esc(L.opening(x.op).name) + ', ' + plural(x.n, 'game') + (x.lost ? ', lost ' + x.lost : '') + '</span></div><a class="btn" href="' + exploreLink(x.op, s) + '">See my best answer</a></div>'; }).join('') + '</section>';
    if (S.smaller.length) h += '<section class="mx-sec" aria-labelledby="sm-h"><h2 id="sm-h" class="mx-h2">Smaller patterns</h2><div class="mx-small">' + S.smaller.map(function (key) {
      return '<a class="mx-sm" href="#habit-' + key + '"><strong>' + S.stat[key].count + '</strong><span class="t">' + esc(AZ.HABITS[key].short) + '</span><span class="sub">' + esc(habitSentence(key, S, null)) + '</span></a>';
    }).join('') + '</div></section>';
    var cmp = AZ.compare(rep, AZ.previous(rep));
    if (cmp && cmp.length) h += compareBox(cmp, AZ.previous(rep));
    h += '</div>';
    mount('games', h);
    if (running) { var off = J.on(function (j) { if (j.state === 'done') { off(); route(); } }); return function () { off(); }; }
  }
  function compareBox(cmp, prev) {
    return '<section class="box mx-sec" aria-labelledby="cm-h"><div><h2 id="cm-h">Since your last check</h2><p class="sub">' + fmtDay(prev.at) + ' compared with now, per 10 games</p></div><table class="mx-cmp"><thead><tr><th scope="col">Habit</th><th scope="col" class="tnum">Before</th><th scope="col" class="tnum">Now</th></tr></thead><tbody>' +
      cmp.map(function (c) { return '<tr><th scope="row">' + esc(AZ.HABITS[c.key].short) + '</th><td class="tnum">' + c.before + '</td><td class="tnum ' + (c.now < c.before ? 'better' : c.now > c.before ? 'worse' : '') + '">' + c.now + '</td></tr>'; }).join('') +
      '</tbody></table><p class="sub">Green means fewer than before. Red means more.</p></section>';
  }

  function habitView(key) {
    var rep = AZ.latest(), H = AZ.HABITS[key];
    if (!rep || !H) { location.hash = rep ? '#report' : '#games'; return; }
    var S = AZ.summary(rep), its = S.items[key] || [], st = S.stat[key], rank = S.top.indexOf(key);
    var ops = {}; its.forEach(function (it) { var n = opName(it.g); ops[n] = (ops[n] || 0) + 1; });
    var opKeys = Object.keys(ops).sort(function (a, b) { return ops[b] - ops[a]; });
    var cards = its.map(function (it, i) {
      var m = it.m, g = it.g, link = gameLink(g, m.ply), cleared = (AZ.fixes()[it.key] || {}).cleared;
      var then = m.cat === 'hang' && m.reply ? 'Then ' + m.reply + ' takes your ' + PIECE[m.lost] + '.' : m.cat === 'mate' ? 'It allows checkmate.' : m.cat === 'book' ? '' : m.reply ? 'Your opponent answers ' + m.reply + '.' : '';
      return '<article class="mk-card mx-pos" data-op="' + esc(opName(g)) + '"' + (i >= 12 ? ' hidden' : '') + '>' + mistakeBoard(it) + '<div class="mk-body"><span class="mk-op">' + esc(opName(g)) + ', move ' + m.move + '. ' + esc((SPEED_NAMES[g.speed] || '') + ', ' + resWord[g.result] + (g.date ? ', ' + fmtDay(g.date) : '')) + '</span>' +
        '<p class="mx-p"><b class="c-red">You played ' + esc(label(m.ply, m.played)) + '.</b> ' + esc(then) + '</p>' + (m.best && m.best !== m.played ? '<p class="mx-p"><b class="c-blue">Better: ' + esc(label(m.ply, m.best)) + '.</b> ' + esc(m.why || '') + '</p>' : '') +
        (cleared ? '<span class="mx-cleared">' + icon('check') + 'Fixed: right twice in a row</span>' : '') +
        '<div class="mx-card-acts"><a class="btn" href="#fix-' + key + '-' + i + '">Try this position</a>' + (link ? '<a class="mx-link" href="' + esc(link) + '" target="_blank" rel="noopener">Open the game on ' + (g.site === 'chesscom' ? 'Chess.com' : 'Lichess') + '</a>' : '') + '</div></div></article>';
    }).join('');
    var gamesList = '';
    if (!its.length) {
      var gs = rep.games.filter(function (g) { return key === 'kingCentre' ? g.kingCentre : key === 'time' ? g.lostOnTime : key === 'slip' ? g.slipped : false; });
      gamesList = '<section class="box games-list"><h2>The games</h2>' + gs.map(function (g) {
        var link = gameLink(g, null);
        return '<div class="g-row"><span class="g-res r-' + (g.result === 'win' ? 'won' : g.result === 'loss' ? 'lost' : 'draw') + '">' + (g.result === 'win' ? 'Won' : g.result === 'loss' ? 'Lost' : 'Draw') + '</span><div class="g-main"><b>' + esc(opName(g)) + '</b><span>' + esc(gameMeta(g)) + (g.date ? ', ' + fmtDay(g.date) : '') + '</span></div>' + (link ? '<a class="btn" href="' + esc(link) + '" target="_blank" rel="noopener">Open the game</a>' : '') + '</div>';
      }).join('') + '</section>';
    }
    var side = '';
    if (key === 'hang' && its.length) {
      var lostC = {}; its.forEach(function (it) { if (it.m.lost) lostC[it.m.lost] = (lostC[it.m.lost] || 0) + 1; });
      var mx = Math.max.apply(null, Object.keys(lostC).map(function (p) { return lostC[p]; }).concat([1])), pawns = its.filter(function (it) { return it.m.by === 'p'; }).length;
      side += '<section class="box"><h2>Which pieces you lose</h2><div class="mx-bars">' + ['b', 'n', 'r', 'q'].filter(function (p) { return lostC[p]; }).map(function (p) {
        return '<div class="mx-barrow"><div><span>' + PIECE[p].charAt(0).toUpperCase() + PIECE[p].slice(1) + '</span><strong>' + lostC[p] + '</strong></div><span class="meter red"><span style="width:' + pctOf(lostC[p], mx) + '%"></span></span></div>';
      }).join('') + '</div></section>';
      if (pawns) side += '<section class="box"><h2>What takes them</h2><p><b>' + pawns + ' of ' + its.length + '</b> were taken by a pawn. Before moving a piece forward, look at the pawns in front of it.</p></section>';
    }
    if (key === 'fast' && its.length) {
      var avg = its.reduce(function (a, it) { return a + (it.m.spent || 0); }, 0) / its.length, left = its.reduce(function (a, it) { return a + (it.m.left || 0); }, 0) / its.length;
      side += '<section class="box"><h2>Your clock in these moves</h2><dl class="mx-dl"><div><dt>Time you thought</dt><dd>' + avg.toFixed(1) + ' s</dd></div><div><dt>Time you had left</dt><dd>' + Math.round(left) + ' s</dd></div></dl></section>';
    }
    if (H.drill && its.length) side += '<section class="box mx-practise"><h2>Practise all ' + its.length + '</h2><p>Each position comes back until you find a good move twice in a row.' + (H.slow ? ' The board waits 10 seconds before you can move.' : '') + '</p><a class="btn btn-go" href="#fix-' + key + '-0' + (H.slow ? '-slow' : '') + '">Start practising</a></section>';
    var chips = opKeys.length > 1 ? '<div class="chips-row" role="group" aria-label="Filter by opening"><button type="button" class="mx-chip" data-f="" aria-pressed="true">All ' + its.length + '</button>' + opKeys.map(function (n) { return '<button type="button" class="mx-chip" data-f="' + esc(n) + '" aria-pressed="false">' + esc(n) + ' ' + ops[n] + '</button>'; }).join('') + '</div>' : '';
    mount('games', '<div class="wrap mx"><div class="crumb"><a href="#report">' + icon('back') + 'Back to the report</a></div>' +
      '<div class="mx-hab-head"><div><span class="mx-rank c-' + H.tone + '">' + (rank >= 0 ? 'Habit ' + (rank + 1) + ' of ' + S.top.length : 'Smaller pattern') + '</span><h1 class="page-title">' + esc(H.title) + '</h1><p class="mx-lede">' + esc(habitSentence(key, S, null)) + '</p></div>' +
      (H.fix ? '<section class="mx-fix" aria-labelledby="fx-h"><h2 id="fx-h">' + (key === 'hang' ? 'The fix: a 3-second check' : 'The fix') + '</h2>' + (key === 'hang' ? '<p>Before you let go of the piece, ask:</p>' : '') + '<ol>' + H.fix.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ol></section>' : '') + '</div>' +
      '<div class="prog-cols"><section aria-labelledby="ps-h" class="mx-poswrap"><div class="box-head"><h2 id="ps-h" class="mx-h2">' + (its.length ? 'From your games' : 'Your games') + '</h2>' + chips + '</div>' +
      (its.length ? '<div class="mk-grid mx-grid">' + cards + '</div>' + (its.length > 12 ? '<button class="btn" type="button" id="more">Show ' + (its.length - 12) + ' more</button>' : '') : gamesList) + '</section>' +
      (side ? '<aside class="mx-side">' + side + '</aside>' : '') + '</div></div>');
    var more = document.getElementById('more'); if (more) more.onclick = function () { document.querySelectorAll('.mx-pos[hidden]').forEach(function (c) { c.hidden = false; }); more.remove(); };
    document.querySelectorAll('[data-f]').forEach(function (b) {
      b.onclick = function () {
        document.querySelectorAll('[data-f]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
        document.querySelectorAll('.mx-pos').forEach(function (c) { c.hidden = !!b.dataset.f && c.dataset.op !== b.dataset.f; });
        if (more) more.remove();
      };
    });
  }

  // The training plan: seven days built from the report, worst habit first.
  function planDays(rep, S) {
    var it = S.items, days = [], used = {};
    var can = function (k) { return AZ.HABITS[k] && AZ.HABITS[k].drill && it[k] && it[k].length; };
    var drill = function (k, slow) {
      var n = Math.min(10, it[k].length), H = AZ.HABITS[k];
      used[k] = true;
      return { tag: k, title: slow ? 'Slow down: ' + plural(n, 'position') + (k === 'fast' ? ' where you moved too fast' : ' from your games') : H.short + ', ' + plural(n, 'position'), note: slow ? 'The board waits 10 seconds before you can move. Use the time for the check.' : 'Each one is a moment from your own games.', href: '#fix-' + k + '-0' + (slow ? '-slow' : ''), mins: Math.max(5, Math.round(n * 1.3)) };
    };
    var next = function () { var k = S.top.concat(['hang', 'free', 'mate', 'missedmate', 'slip', 'book', 'other']).filter(function (x) { return can(x) && !used[x]; })[0]; return k ? drill(k) : null; };
    var opWorst = S.openings.filter(function (o) { return o.op; }).sort(function (a, b) { return (a.pts / a.games) - (b.pts / b.games); });
    days.push(can(S.top[0]) ? drill(S.top[0], S.top[0] === 'fast') : next());
    days.push(S.stat.fast.count >= 2 && !used.fast && can('fast') ? drill('fast', true) : next());
    days.push(can('book') && !used.book ? drill('book') : opWorst[0] ? { tag: 'book', title: L.opening(opWorst[0].op).name + ': play the line again', note: 'Your lowest score of your lesson openings. Replay the lessons and take the quiz.', href: '#levels-' + opWorst[0].op, mins: 15 } : next());
    days.push(next());
    days.push({ tag: 'review', title: 'Everything you have not fixed yet', note: 'The positions you got wrong this week come back.', href: '#fix-all-0', mins: 10 });
    days.push(opWorst[1] ? { tag: 'book', title: L.opening(opWorst[1].op).name + ': take the quiz', note: 'Your second-weakest opening from your lessons.', href: '#levels-' + opWorst[1].op, mins: 12 } : next());
    days.push({ tag: 'check', title: 'Check the games you played this week', note: 'See which habits are fading.', href: '#games', mins: 5 });
    return days.map(function (d, i) { return d || { tag: 'review', title: 'Everything you have not fixed yet', note: 'Positions from your games come back until you get them right twice.', href: '#fix-all-0', mins: 10 }; });
  }
  var startOfDay = function (t) { var d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  function planToday(rep) { return Math.max(0, Math.min(6, Math.round((startOfDay(Date.now()) - startOfDay(rep.at)) / 864e5))); }
  function planTag(k) {
    var t = k === 'review' ? ['Review', 'teal'] : k === 'check' ? ['Check again', 'grey'] : k === 'book' ? ['Opening', 'blue'] : [TAG[k] || 'Practice', (AZ.HABITS[k] || AZ.HABITS.other).tone];
    return '<span class="mx-tag t-' + t[1] + '">' + t[0] + '</span>';
  }

  function planView() {
    var rep = AZ.latest();
    if (!rep) { location.hash = '#games'; return; }
    var S = AZ.summary(rep), days = planDays(rep, S), today = planToday(rep), ps = AZ.planState(rep), st = U.settings();
    var names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    var rows = days.map(function (d, i) {
      var t = startOfDay(rep.at) + i * 864e5, dn = i === today ? 'Today' : names[(new Date(t).getDay() + 6) % 7], done = ps.done[i + 1];
      var href = d.href + (/^#fix-/.test(d.href) ? '-d' + (i + 1) : '');
      return '<li class="' + (i === today ? 'today' : '') + (done ? ' done' : '') + '"><div class="mx-day"><strong>Day ' + (i + 1) + '</strong><span>' + dn + '</span></div>' +
        '<div class="mx-dbody">' + planTag(d.tag) + '<strong>' + esc(d.title) + '</strong><span>' + esc(d.note) + '</span></div>' +
        '<div class="mx-dact"><span>' + (done ? icon('check') + 'Done' : 'About ' + d.mins + ' min') + '</span><a class="btn' + (i === today && !done ? ' btn-go' : '') + '" href="' + href + '">' + (done ? 'Again' : 'Start') + '</a></div></li>';
    }).join('');
    var prev = AZ.previous(rep), cmp = AZ.compare(rep, prev), recheck = rep.at + 14 * 864e5;
    var aside = (days.some(function (d) { return /-slow$/.test(d.href); }) ? '<section class="mx-slow"><h2>New drill: slow down</h2><p>In positions from your games, the board makes you wait 10 seconds before you can move. Use the time to check what can be taken and what your opponent threatens.</p></section>' : '') +
      (cmp && cmp.length ? compareBox(cmp, prev) : '') +
      '<section class="box"><h2>Check again on ' + fmtDay(recheck) + '</h2><p class="sub">Your new games are compared with this report, so you can see which habits are fading.</p><label class="check"><input type="checkbox" id="rmd"' + (st.reportRemind !== false ? ' checked' : '') + '>Remind me on the home page</label></section>';
    mount('games', '<div class="wrap mx"><div class="crumb"><a href="#report">' + icon('back') + 'Back to the report</a></div><div class="mx-head"><div><h1 class="page-title">Your plan for the next 7 days</h1><p class="mx-lede">About 15 minutes a day. Every position comes from your own games, worst habit first.</p></div></div>' +
      '<div class="prog-cols"><section class="box mx-plan" aria-label="Day by day"><ol>' + rows + '</ol></section><aside class="mx-side">' + aside + '</aside></div></div>');
    document.getElementById('rmd').onchange = function (e) { U.setSetting('reportRemind', e.target.checked); };
  }

  // Training on positions from the report. spec: <habit>-<start>[-slow][-d<day>]
  function fixView(spec) {
    var rep = AZ.latest(), m = /^([a-zA-Z]+)-(\d+)(-slow)?(?:-d(\d))?$/.exec(spec || '');
    if (!rep || !m) { location.hash = rep ? '#report' : '#games'; return; }
    var S = AZ.summary(rep), key = m[1], slow = !!m[3], day = m[4] ? +m[4] : null, done = AZ.fixes(), list;
    if (key === 'all') {
      var seen = {}; list = [];
      S.top.concat(Object.keys(AZ.HABITS)).forEach(function (k) { (S.items[k] || []).forEach(function (it) { if (!seen[it.key] && !(done[it.key] || {}).cleared) { seen[it.key] = 1; list.push(it); } }); });
    } else {
      list = (S.items[key] || []).slice();
      var start = +m[2];
      if (start > 0) list = list.slice(start).concat(list.slice(0, start));
      else { var open = list.filter(function (it) { return !(done[it.key] || {}).cleared; }); if (open.length) list = open; }
    }
    var back = day ? '#plan' : key === 'all' ? '#plan' : '#habit-' + key;
    list = list.filter(function (it) { return playSans(sansOf(it.m.sans)); }).slice(0, 10);
    if (!list.length) {
      mount('games', '<div class="wrap mx"><div class="crumb"><a href="' + back + '">' + icon('back') + 'Back</a></div><div class="box mx-sec"><h1 class="mx-h1">Nothing left to fix here</h1><p class="sub">You found a good move twice in a row in every position. Check new games to find the next habit.</p><a class="btn btn-go" href="#games">Check new games</a></div></div>');
      if (day) AZ.planDone(rep, day);
      return;
    }
    var idx = 0, state = null, score = 0, answered = 0, board, timer = null, left = 0;
    var title = key === 'all' ? 'Positions to fix' : AZ.HABITS[key].short;
    mount('games', '<div class="wrap play"><div class="play-board"><div class="board-frame"><div id="b"></div><div class="mx-wait" id="wait" hidden><span id="wait-n">10</span><small>Look first</small></div></div>' +
      '<div class="board-tools"><span class="kbd" id="dcount"></span><button class="btn btn-quiet" id="flip" type="button">' + icon('flip') + 'Flip board</button></div></div>' +
      '<section class="panel" aria-label="Training"><div class="crumb"><a href="' + back + '">' + icon('back') + esc(title) + '</a></div><h1 id="dtitle"></h1><div id="p" class="panel-body" aria-live="polite"></div></section></div>');
    board = makeBoard(document.getElementById('b'), false);
    document.getElementById('flip').onclick = function () { board.flip(); };
    board.el.addEventListener('illegal', function () { shake(board.el); });
    function show() {
      clearInterval(timer);
      var it = list[idx], mm = it.m, g = it.g, sans = sansOf(mm.sans), pos = playSans(sans), prev = sans.length ? playSans(sans.slice(0, -1)) : null;
      var lastMv = prev ? C.legal(prev).filter(function (x) { return stripSan(C.san(prev, x)) === stripSan(sans[sans.length - 1]); })[0] : null;
      var legal = C.legal(pos), bySan = function (s) { return legal.filter(function (x) { return stripSan(C.san(pos, x)) === stripSan(s); })[0]; };
      var best = mm.best && bySan(mm.best), played = bySan(mm.played), H = AZ.HABITS[mm.cat] || AZ.HABITS.other;
      var prompt = key !== 'all' && AZ.HABITS[key].prompt ? AZ.HABITS[key].prompt : H.prompt;
      board.flip(g.color === 'black');
      var arrows = state && !state.ok && best ? [{ from: best.from, to: best.to, kind: 'good' }] : [];
      if (state && !state.ok && state.mv && !(best && state.mv.from === best.from && state.mv.to === best.to)) arrows.push({ from: state.mv.from, to: state.mv.to, kind: 'bad' });
      var waiting = slow && !state && left > 0;
      coachCtx({ mode: 'fix', op: g.book ? g.book.op : null, openingName: opName(g), userColor: g.color, sans: sans.concat(state && state.ok ? [state.san] : []), next: state && state.ok ? null : { san: mm.best, why: (mm.why || '') + (mm.goods && mm.goods.length > 1 ? ' Other good moves: ' + mm.goods.join(', ') + '.' : ''), mine: true }, hidden: !state, played: mm.played });
      board.set(state && state.ok ? C.apply(pos, state.mv) : pos, { arrows: arrows, interactive: !state && !waiting, last: state && state.ok ? state.mv : lastMv });
      Talk.badge(state && state.mv ? state.mv.to : null, !!state && state.ok);
      Talk.score({ num: score, sub: 'of ' + answered + ' right', pct: 100 * (idx + (state ? 1 : 0)) / list.length });
      document.getElementById('dtitle').textContent = opName(g) + ', move ' + mm.move;
      document.getElementById('dcount').textContent = 'Position ' + (idx + 1) + ' of ' + list.length;
      var w = document.getElementById('wait'); w.hidden = !waiting; if (waiting) document.getElementById('wait-n').textContent = left;
      var h = '', gameLine = 'In the game you played ' + label(mm.ply, mm.played) + (mm.cat === 'hang' && mm.reply ? ', and ' + mm.reply + ' took your ' + PIECE[mm.lost] + '.' : mm.cat === 'mate' ? ', which allowed checkmate.' : mm.reply ? ', and your opponent answered ' + mm.reply + '.' : '.');
      if (!state) h += '<div class="coach coach-turn"><div class="coach-top">' + (g.color === 'white' ? 'White' : 'Black') + ' to move, as in your game against ' + esc(g.opp) + '</div><div class="coach-move coach-move-s">' + esc(prompt) + '</div>' +
        (waiting ? '<p class="coach-why">Look first. What can be taken? What does your opponent threaten? You can move in ' + plural(left, 'second') + '.</p>' : '<p class="coach-why">' + (mm.cat === 'book' ? 'This is the position where you left your lesson.' : 'This is the position where you went wrong.') + '</p>') + '</div>';
      else if (state.ok) h += '<div class="coach is-correct"><span class="label">' + icon('check') + (state.cleared ? 'Right twice in a row: fixed' : 'Good move') + '</span><div class="coach-move coach-move-s">' + esc(label(mm.ply, state.san)) + '</div><p class="coach-why">' +
        esc((mm.best && stripSan(state.san) !== stripSan(mm.best) ? mm.best + ' is the top move, and yours works too. ' : '') + (mm.cat === 'book' ? (mm.why || 'That is your lesson move.') : gameLine)) + '</p></div>';
      else h += '<div class="coach is-wrong"><span class="label">' + icon('x') + (state.mv && played && state.mv.from === played.from && state.mv.to === played.to ? 'That is the move from your game' : 'Not this one: ' + esc(state.san)) + '</span><p class="coach-why">The move here is <b>' + esc(label(mm.ply, mm.best || '')) + '</b>. ' +
        esc(mm.cat === 'book' ? (mm.why || 'It is the move from your lesson.') : gameLine) + '</p><p class="coach-hint">' + icon('next') + 'It comes back until you get it right twice in a row.</p></div>';
      h += sheetHtml(sans, sans.length - 1, false);
      var link = gameLink(g, mm.ply);
      if (state) h += '<div class="actionbar sticky">' + (idx < list.length - 1 ? '<button class="btn btn-go grow" id="next" type="button">Next position' + icon('next') + '</button>' : '<a class="btn btn-go grow" id="fin" href="' + back + '">Finish: ' + score + ' of ' + answered + ' right</a>') +
        (link ? '<a class="btn" href="' + esc(link) + '" target="_blank" rel="noopener">Open the game</a>' : '') + '</div>';
      document.getElementById('p').innerHTML = h;
      var nx = document.getElementById('next'); if (nx) { nx.onclick = function () { idx++; state = null; left = slow ? 10 : 0; show(); }; nx.focus(); }
      var fin = document.getElementById('fin'); if (fin && day) fin.addEventListener('click', function () { AZ.planDone(rep, day); });
      if (waiting) timer = setInterval(function () { left--; if (left <= 0) { clearInterval(timer); show(); } else { document.getElementById('wait-n').textContent = left; var cw = document.querySelector('.coach-why'); if (cw) cw.textContent = 'Look first. What can be taken? What does your opponent threaten? You can move in ' + plural(left, 'second') + '.'; } }, 1000);
      board.onMove = function (from, to) {
        if (state || waiting) return;
        var mv = legal.filter(function (x) { return x.from === from && x.to === to; })[0];
        if (!mv) return;
        var san = C.san(pos, mv), ok = (mm.goods || []).some(function (gs) { return stripSan(gs) === stripSan(san); });
        var r = AZ.fixAnswer(it.key, ok);
        answered++; if (ok) score++;
        if (answered === list.length && day) AZ.planDone(rep, day);
        state = { ok: ok, mv: mv, san: san, cleared: r.cleared && ok && r.streak === 2 };
        show();
      };
    }
    left = slow ? 10 : 0;
    show();
    return function () { clearInterval(timer); };
  }

  // ---------- Settings ----------
  var PIECE_SETS = [['maestro', 'Maestro'], ['cardinal', 'Cardinal'], ['staunty', 'Staunty'], ['classic', 'Classic']];
  var THEMES = { ice: ['Ice', '#E2EBF1', '#8FADC4', '#4F6B85'], walnut: ['Walnut', '#E6CFA4', '#A9764B', '#5B3B22'], green: ['Green', '#EEEED2', '#769656', '#3F5230'], blue: ['Blue', '#DEE3E6', '#8CA2AD', '#46596A'], slate: ['Slate', '#D9DDE3', '#7A8597', '#383F4D'] };
  function applySettings() {
    var s = U.settings(), t = THEMES[s.theme] || THEMES.walnut, r = document.documentElement;
    r.style.setProperty('--maple', t[1]); r.style.setProperty('--walnut', t[2]); r.style.setProperty('--frame', t[3]);
    r.classList.toggle('board-ice', (s.theme || 'ice') === 'ice');
    r.classList.toggle('no-coords', !s.coords); r.classList.toggle('no-last', !s.lastMove);
    var dark = isDark();
    if (r.dataset.theme && r.dataset.theme !== (dark ? 'dark' : 'light')) { r.classList.add('theme-fade'); setTimeout(function () { r.classList.remove('theme-fade'); }, 400); }
    r.dataset.theme = dark ? 'dark' : 'light';
    var meta = document.querySelector('meta[name=theme-color]'); if (meta) meta.content = dark ? '#12161F' : '#EEF0EC';
    document.querySelectorAll('.mode-btn:not(.lang-btn)').forEach(function (mb) { mb.innerHTML = icon(dark ? 'sun' : 'moon'); mb.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode'); mb.title = dark ? 'Light mode' : 'Dark mode'; });
  }
  // Appearance: 'auto' follows the computer's light or dark setting; the moon/sun button picks one
  var darkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function themeMode() { var s = U.settings(); return s.mode || (s.dark ? 'dark' : 'auto'); }
  function isDark() { var m = themeMode(); return m === 'dark' || (m === 'auto' && !!(darkQuery && darkQuery.matches)); }
  if (darkQuery) { var onScheme = function () { if (themeMode() === 'auto') applySettings(); }; if (darkQuery.addEventListener) darkQuery.addEventListener('change', onScheme); else if (darkQuery.addListener) darkQuery.addListener(onScheme); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.mode-btn:not(.lang-btn)'); if (!b) return;
    U.setSetting('mode', isDark() ? 'light' : 'dark'); applySettings();
    document.querySelectorAll('[data-mode]').forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.mode === themeMode()); });
  });
  function speakFirst(panel) {
    if (!U.settings().speak || !window.speechSynthesis) return;
    OL.I18n.en(panel);
    var t = [].map.call(panel.querySelectorAll('.coach-turn .coach-why, .coach:not(.coach-turn) .coach-why'), function (e) { return e.textContent; }).slice(0, 2).join(' ');
    if (!t || t === speakFirst.last) return;
    speakFirst.last = t;
    var u = new SpeechSynthesisUtterance(OL.I18n.t(t)); u.lang = OL.I18n.on ? 'ar' : 'en-US';
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  }
  document.addEventListener('coachchange', function () { if (/^#(options|settings)$/.test(location.hash)) settingsView(); });
  // The coach's AI: download it once, or remove it
  function paintAi() {
    var box = document.getElementById('ai-box'), B = OL.Brain; if (!box || !B) return;
    var s = B.state, run = s.state === 'loading' || s.state === 'waking', h = '<h2 id="ai-h">The coach’s AI</h2>';
    if (s.state === 'unsupported') h += '<p class="sub">The AI needs a computer with 8 GB of memory or more, and the newest Chrome, Edge or Safari. On this device your coach still answers questions about moves, plans and threats, with the lessons and Stockfish.</p>';
    else if (s.state !== 'checking') h += '<p class="sub">With it your coach understands your own words, explains things more simply, and speaks Arabic and other languages. It is free, it runs on this computer, and nothing you write leaves it.</p>' +
        '<p class="sub">Model: ' + esc(B.model.by + ' ' + B.model.name) + '. One download of ' + B.size + ', for a computer with 8 GB of memory or more.</p>' +
        (run ? '<div class="cc-load"><i style="width:' + (s.pct * 100).toFixed(1) + '%"></i></div>' : '') +
        '<div class="actionbar">' + (run ? '<button class="btn" type="button" data-ai="stop">Stop</button><span class="sub">' + (s.state === 'waking' ? 'Starting… ' : 'Downloading… ') + Math.round(s.pct * 100) + '%</span>'
          : s.have ? '<span class="sub"><b>Ready on this computer.</b></span><button class="btn btn-quiet" type="button" data-ai="remove">Remove it</button>'
          : '<button class="btn btn-go" type="button" data-ai="start">Download ' + B.size + '</button>') + '</div>' + (s.error ? '<p class="sub" role="status">' + esc(s.error) + '</p>' : '');
    if (box._h === h) return;
    box._h = h; box.innerHTML = h;
    box.querySelectorAll('[data-ai]').forEach(function (b) { b.onclick = function () { B[b.dataset.ai](); }; });
  }
  if (OL.Brain) OL.Brain.on(paintAi);
  function settingsView() {
    var s = U.settings();
    var tog = function (k, text) { return '<label class="check"><input type="checkbox" data-set="' + k + '"' + (s[k] ? ' checked' : '') + '>' + text + '</label>'; };
    var cc = OL.Buddy ? OL.Buddy.coach() : null;
    mount('settings', '<div class="wrap"><div class="page-head"><h1 class="page-title">Settings</h1></div><div class="set-grid">' +
      (cc ? '<section class="box" aria-labelledby="sc-h"><h2 id="sc-h">Your coach</h2><div class="set-coach" data-tint="' + cc.tint + '"><img alt="" width="72" height="72" src="' + OL.Buddy.img(cc.id, 'happy') + '"><div><strong>' + esc(cc.name) + '</strong><span class="sub">' + esc(cc.role) + '</span></div></div>' +
        '<button class="btn" type="button" id="pickcoach">Change coach</button></section>' : '') +
      '<section class="box" aria-labelledby="sb-h"><h2 id="sb-h">Board</h2><fieldset class="themes"><legend>Colours</legend>' +
      Object.keys(THEMES).map(function (k) { var t = THEMES[k]; return '<label class="theme"><input type="radio" name="theme" value="' + k + '"' + (s.theme === k ? ' checked' : '') + '><span class="sw" style="--a:' + t[1] + ';--b:' + t[2] + '"><i></i><i></i><i></i><i></i></span>' + t[0] + '</label>'; }).join('') +
      '</fieldset><fieldset class="themes pieces"><legend>Pieces</legend>' +
      PIECE_SETS.map(function (x) { var cur = (s.pieces || 'maestro') === x[0], pv = OL.pieceSvg('N', x[0]) + OL.pieceSvg('n', x[0]);
        return '<label class="theme piece-opt"><input type="radio" name="pieces" value="' + x[0] + '"' + (cur ? ' checked' : '') + '><span class="pv">' + pv + '</span>' + x[1] + '</label>'; }).join('') +
      '</fieldset>' + tog('coords', 'Show coordinates on the board') + tog('lastMove', 'Highlight the last move') + '</section>' +
      '<section class="box" aria-labelledby="sl-h"><h2 id="sl-h">Lessons and sound</h2><fieldset class="speed"><legend>How fast the opponent moves</legend><div class="seg">' +
      ['slow', 'normal', 'fast'].map(function (k) { return '<button type="button" data-speed="' + k + '" aria-pressed="' + (s.speed === k) + '">' + k.charAt(0).toUpperCase() + k.slice(1) + '</button>'; }).join('') + '</div></fieldset>' +
      tog('autoNext', 'In lessons, go to the next move by itself after time to read') + tog('sound', 'Move and capture sounds') + tog('speak', 'Read the explanations aloud') + '</section>' +
      (OL.Brain && !OL.inClaude ? '<section class="box" aria-labelledby="ai-h" id="ai-box"></section>' : '') +
      '<section class="box" aria-labelledby="sg-h"><h2 id="sg-h">Language</h2><fieldset class="speed"><legend>Language of the site</legend><div class="seg" data-notr>' +
      [['en', 'English'], ['ar', 'العربية']].map(function (l) { return '<button type="button" data-lang="' + l[0] + '" lang="' + l[0] + '" aria-pressed="' + (OL.I18n.lang === l[0]) + '">' + l[1] + '</button>'; }).join('') + '</div></fieldset><p class="sub set-note">Buttons, lessons and the coach all change. The moves stay in normal chess notation.</p></section>' +
      '<section class="box" aria-labelledby="sa-h"><h2 id="sa-h">Appearance</h2><fieldset class="speed"><legend>Light or dark</legend><div class="seg">' +
      [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']].map(function (m) { return '<button type="button" data-mode="' + m[0] + '" aria-pressed="' + (themeMode() === m[0]) + '">' + m[1] + '</button>'; }).join('') + '</div></fieldset><p class="sub set-note">Auto follows your computer or phone: light by day, dark if your system is set to dark. The moon and sun button at the top switches straight away.</p></section>' +
      '<section class="box wide" aria-labelledby="sd-h"><div><h2 id="sd-h">Your progress</h2><p class="sub">Progress is saved in this browser. Save a backup file to move it to your phone or another computer.</p></div>' +
      '<div class="actionbar"><button class="btn btn-primary" id="bk" type="button">Save a backup</button><label class="btn" for="rs">Load a backup</label><input type="file" id="rs" accept="application/json,.json" class="visually-hidden">' +
      '<button class="btn btn-quiet" id="wipe" type="button">Reset all progress</button></div><p class="sub" id="sd-msg" role="status"></p></section></div></div>');
    document.querySelectorAll('[data-set]').forEach(function (c) { c.onchange = function () { U.setSetting(c.dataset.set, c.checked); applySettings(); if (c.dataset.set === 'sound' && c.checked && OL.Sound) OL.Sound('move'); }; });
    document.querySelectorAll('input[name=theme]').forEach(function (r) { r.onchange = function () { U.setSetting('theme', r.value); applySettings(); }; });
    document.querySelectorAll('input[name=pieces]').forEach(function (r) { r.onchange = function () { U.setSetting('pieces', r.value); applySettings(); }; });
    document.querySelectorAll('[data-mode]').forEach(function (b) { b.onclick = function () { U.setSetting('mode', b.dataset.mode); applySettings(); document.querySelectorAll('[data-mode]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); }; });
    document.querySelectorAll('[data-speed]').forEach(function (b) { b.onclick = function () { U.setSetting('speed', b.dataset.speed); document.querySelectorAll('[data-speed]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); }; });
    paintAi();
    if (document.getElementById('pickcoach')) document.getElementById('pickcoach').onclick = function () { OL.Buddy.picker(); };
    var msg = document.getElementById('sd-msg');
    document.getElementById('bk').onclick = function () {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([U.backup()], { type: 'application/json' }));
      a.download = 'tempo-backup-' + U.dayOf() + '.json'; document.body.appendChild(a); a.click(); a.remove();
      msg.textContent = 'Backup saved to your downloads.';
    };
    document.getElementById('rs').onchange = function (e) {
      var f = e.target.files[0]; if (!f) return;
      f.text().then(function (t) { U.restore(t); location.reload(); }).catch(function (err) { msg.textContent = err.message || 'That file could not be read.'; });
    };
    var armed = false;
    document.getElementById('wipe').onclick = function (e) {
      if (!armed) { armed = true; e.target.textContent = 'Click again to erase everything'; msg.textContent = 'This deletes all levels, stars, favourites and the mistake bank in this browser.'; return; }
      L.reset(); U._reset(); location.hash = '#home'; location.reload();
    };
  }

  // ---------- Install as an app ----------
  var installEvt = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); installEvt = e; var b = document.getElementById('install'); if (b) b.hidden = false; });
  function installBanner() {
    if (window.matchMedia && matchMedia('(display-mode: standalone)').matches) return '';
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    return '<aside class="install" id="install"' + (installEvt || ios ? '' : ' hidden') + '><span><b>Add Tempo to your home screen.</b> It opens like an app and works without internet.' +
      (ios ? ' In Safari, tap Share, then “Add to Home Screen”.' : '') + '</span>' + (ios ? '' : '<button class="btn btn-go" type="button" id="install-btn">Install</button>') + '</aside>';
  }
  function bindInstall() {
    var b = document.getElementById('install-btn');
    if (b) b.onclick = function () { if (!installEvt) return; installEvt.prompt(); installEvt.userChoice.then(function () { installEvt = null; var x = document.getElementById('install'); if (x) x.hidden = true; }); };
  }
  try { if (!OL.inClaude && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () {}); } catch (e) {}

  // ---------- Puzzles: real positions from Lichess games (CC0), in three types and ten levels each ----------
  var PZ_TYPES = {
    tactics: { name: 'Tactics', tint: 'teal', task: 'Find the best move.', blurb: 'Win material or give mate. Find the move that hits hardest.', ideas: 'forks, pins, skewers, mates, discovered attacks' },
    defend: { name: 'Defend', tint: 'blue', task: 'Find the move that saves you.', blurb: 'Your opponent threatens something. Spot the danger and find the only good move.', ideas: 'stopping mate, saving a piece, escaping a fork' },
    endgame: { name: 'Endgame', tint: 'ochre', task: 'Find the winning move.', blurb: 'Few pieces left, every move counts. Learn the endings that win games.', ideas: 'king and pawn, rook endings, promotion races' }
  };
  var PZ_LOOK = { tactics: 'Look for checks and captures first. Then look for one move that attacks two things.', defend: 'Ask first: what does my opponent want to do? Then find the move that stops it.', endgame: 'Look at your king and your passed pawns. A pawn that becomes a queen usually wins.' };
  var PZ_LEVELS = ['Beginner', 'Beginner', 'Easy', 'Easy', 'Medium', 'Medium', 'Hard', 'Hard', 'Expert', 'Expert'];
  var PZ_IDEAS = { mateIn1: 'One move and it is checkmate.', mateIn2: 'Two moves and it is checkmate.', mateIn3: 'A forced mate: each move leaves only one reply.', mateIn4: 'A long forced mate. Checks first, then the king runs out of squares.', mateIn5: 'A long forced mate. Checks first, then the king runs out of squares.',
    backRankMate: 'The king is stuck behind its own pawns, so a check on the back rank is mate.', smotheredMate: 'The king is boxed in by its own pieces, so a knight check is mate.', fork: 'One piece attacks two things at once, and only one can be saved.', pin: 'The pinned piece can’t move without losing something bigger behind it.', skewer: 'Attack the big piece first. When it moves, you take the one behind it.', discoveredAttack: 'Move one piece out of the way and the piece behind it attacks.', doubleCheck: 'Two checks at once: the king has to move.', sacrifice: 'Give material to open the king or win back more.', hangingPiece: 'A piece was left without a defender. Take it.', trappedPiece: 'The piece has no safe square left.', promotion: 'Push the pawn all the way and make a new queen.', advancedPawn: 'The far-advanced pawn decides the game.', deflection: 'Pull a defender away from the square it guards.', attraction: 'Lure the king or a piece onto a bad square.', clearance: 'Clear a square or a line for your other piece.', interference: 'Put a piece between the enemy piece and what it defends.', defensiveMove: 'Stop the threat first. The calm move saves the game.', equality: 'Find the move that holds the balance.', zugzwang: 'Any move your opponent makes now makes things worse.', quietMove: 'A quiet move with a big threat behind it.', intermezzo: 'Put in a stronger move first, before the obvious one.', xRayAttack: 'Your piece works through another piece on the same line.' };
  function PZ_IDEA(k) { return PZ_IDEAS[k] || (PZ_THEME[k] ? 'The idea: ' + PZ_THEME[k].toLowerCase() + '.' : ''); }
  var PZ_THEME = { mateIn1: 'Mate in 1', mateIn2: 'Mate in 2', mateIn3: 'Mate in 3', mateIn4: 'Mate in 4', mateIn5: 'Long mate', backRankMate: 'Back-rank mate', smotheredMate: 'Smothered mate', fork: 'Fork', pin: 'Pin', skewer: 'Skewer', discoveredAttack: 'Discovered attack', doubleCheck: 'Double check', hangingPiece: 'Hanging piece', trappedPiece: 'Trapped piece', deflection: 'Deflection', attraction: 'Attraction', capturingDefender: 'Remove the defender', clearance: 'Clearance', interference: 'Interference', intermezzo: 'In-between move', xRayAttack: 'X-ray attack', sacrifice: 'Sacrifice', promotion: 'Promotion', advancedPawn: 'Advanced pawn', zugzwang: 'Zugzwang', quietMove: 'Quiet move', exposedKing: 'Exposed king', kingsideAttack: 'Kingside attack', queensideAttack: 'Queenside attack', rookEndgame: 'Rook ending', pawnEndgame: 'Pawn ending', queenEndgame: 'Queen ending', knightEndgame: 'Knight ending', bishopEndgame: 'Bishop ending', queenRookEndgame: 'Queen and rook ending', crushing: 'Winning blow', advantage: 'Gain the edge', equality: 'Hold the balance' };
  var PZ_KEY = 'openingLab.puzzles.v1', PASS = 0.7;
  var PZ = {
    load: function () { try { return Object.assign({ rating: 1000, n: 0, res: {}, miss: [], days: [] }, JSON.parse(localStorage.getItem(PZ_KEY) || '{}')); } catch (e) { return { rating: 1000, n: 0, res: {}, miss: [], days: [] }; } },
    save: function (s) { try { localStorage.setItem(PZ_KEY, JSON.stringify(s)); } catch (e) {} },
    list: function (type, lv) { return (OL.PUZZLES && OL.PUZZLES[type] && OL.PUZZLES[type][lv]) || []; },
    solvedIn: function (s, type, lv) { return PZ.list(type, lv).filter(function (p) { var r = s.res[p[0]]; return r === 'c' || r === 's'; }).length; },
    passed: function (s, type, lv) { var n = PZ.list(type, lv).length; return n > 0 && PZ.solvedIn(s, type, lv) >= Math.ceil(n * PASS); },
    current: function (s, type) { for (var k = 0; k < 10; k++) if (!PZ.passed(s, type, k)) return k; return 9; },
    avg: function (type, lv) { var l = PZ.list(type, lv); return l.length ? Math.round(l.reduce(function (a, p) { return a + p[4]; }, 0) / l.length / 10) * 10 : 0; },
    streak: function (s) { var d = new Date(), n = 0; for (;;) { var k = d.toISOString().slice(0, 10); if (s.days.indexOf(k) < 0) { if (n === 0 && d.toDateString() === new Date().toDateString()) { d.setDate(d.getDate() - 1); continue; } break; } n++; d.setDate(d.getDate() - 1); } return n; }
  };
  function pzPos(fen) {
    var parts = fen.split(' '), b = [];
    parts[0].split('/').forEach(function (row) { for (var i = 0; i < row.length; i++) { var ch = row[i]; if (/\d/.test(ch)) for (var k = 0; k < +ch; k++) b.push('.'); else b.push(ch); } });
    return { b: b, turn: parts[1], castle: parts[2] === '-' ? '' : parts[2], ep: parts[3] && parts[3] !== '-' ? C.sq(parts[3]) : -1 };
  }
  var pzMove = function (u) { return { from: C.sq(u.slice(0, 2)), to: C.sq(u.slice(2, 4)) }; };
  function pzTabs(active) {
    return '<div class="seg pz-tabs" role="tablist" aria-label="Puzzle type">' + Object.keys(PZ_TYPES).map(function (t) {
      return '<a role="tab" href="#puzzles-' + t + '" aria-selected="' + (t === active) + '" data-tint="' + PZ_TYPES[t].tint + '">' + PZ_TYPES[t].name + '</a>'; }).join('') + '</div>';
  }
  function puzzlesHome() {
    var s = PZ.load(), streak = PZ.streak(s), misses = s.miss.length;
    var cards = Object.keys(PZ_TYPES).map(function (t) {
      var T = PZ_TYPES[t], lv = PZ.current(s, t), list = PZ.list(t, lv), done = 0, total = 0;
      for (var k = 0; k < 10; k++) { done += PZ.solvedIn(s, t, k); total += PZ.list(t, k).length; }
      var first = list.filter(function (p) { var r = s.res[p[0]]; return r !== 'c' && r !== 's'; })[0] || list[0];
      var pos = first ? pzPos(first[1]) : C.start();
      return '<article class="pz-card" data-tint="' + T.tint + '"><div class="pz-mini">' + miniBoard(pos, pos.turn === 'b', T.name + ' puzzle') + '</div>' +
        '<div class="pz-card-head"><h2>' + T.name + '</h2><span class="pz-lv">Level ' + (lv + 1) + ' of 10</span></div>' +
        '<p class="sub">' + T.blurb + '</p><p class="pz-ideas"><strong>Inside:</strong> ' + T.ideas + '</p>' +
        '<div class="pz-bar"><span style="width:' + (total ? Math.round(done / total * 100) : 0) + '%"></span></div><p class="pz-count">' + done + ' of ' + total + ' puzzles solved</p>' +
        '<div class="pz-actions"><a class="btn btn-primary" href="#puzzle-' + t + '-' + (lv + 1) + '">' + (done ? 'Continue level ' + (lv + 1) : 'Start level 1') + '</a><a class="btn" href="#puzzles-' + t + '">All 10 levels</a></div></article>';
    }).join('');
    mount('puzzles', '<div class="wrap"><div class="page-head">' + Talk.hello('Puzzles', 'Real positions from real games. Your rating is <b>' + s.rating + '</b>' + (s.n ? ' after ' + s.n + ' puzzles' : '') + (streak > 1 ? '. You solved puzzles ' + streak + ' days in a row' : '') + '.') + '</div>' +
      '<div class="pz-grid">' + cards + '</div>' +
      (misses ? '<p class="pz-more"><a class="btn" href="#puzzle-misses-1">' + icon('back') + 'Review my misses (' + misses + ')</a></p>' : '') +
      '<p class="sub pz-credit">Puzzles from the Lichess puzzle database (free to use, CC0).</p></div>');
  }
  function puzzleLevels(type) {
    if (!PZ_TYPES[type]) type = 'tactics';
    var s = PZ.load(), T = PZ_TYPES[type], cur = PZ.current(s, type);
    var rows = PZ_LEVELS.map(function (nm, k) {
      var v = PZ.solvedIn(s, type, k), ok = PZ.passed(s, type, k);
      return '<li><button type="button" class="lv-row" data-lv="' + k + '" aria-pressed="' + (k === cur) + '"><span class="lv-n">' + (k + 1) + '</span><span class="lv-name">' + nm + '</span>' + (ok ? '<span class="lv-tag go">Passed</span>' : v ? '<span class="lv-tag">' + v + ' solved</span>' : '') +
        '<span class="lv-rate">about ' + PZ.avg(type, k) + '</span></button></li>';
    }).join('');
    var preview = function (k) {
      var list = PZ.list(type, k), n = list.length, v = PZ.solvedIn(s, type, k), nx = list.filter(function (p) { var r = s.res[p[0]]; return r !== 'c' && r !== 's'; })[0] || list[0], pos = nx ? pzPos(nx[1]) : C.start();
      return miniBoard(pos, pos.turn === 'b', 'The next puzzle in this level') + '<div class="lv-info"><h2>Level ' + (k + 1) + ', ' + PZ_LEVELS[k].toLowerCase() + '</h2><p class="sub">' + v + ' of ' + n + ' solved. Solve ' + Math.ceil(n * PASS) + ' to pass.</p>' +
        '<span class="pz-bar"><span style="width:' + (n ? Math.round(v / n * 100) : 0) + '%"></span></span><p class="lv-line">' + (pos.turn === 'w' ? 'White' : 'Black') + ' to move in the next puzzle. ' + T.blurb + '</p>' +
        '<div class="lv-acts"><a class="btn btn-go" href="#puzzle-' + type + '-' + (k + 1) + '">' + (v ? 'Continue level ' : 'Start level ') + (k + 1) + '</a></div></div>';
    };
    mount('puzzles', '<div class="wrap lv"><div class="lv-grid"><section class="lv-left" aria-label="Levels">' + Talk.hello(T.name, 'Your rating is <b>' + s.rating + '</b>. Pick a type and a level.') +
      '<div class="lv-tools">' + pzTabs(type) + '</div><ol class="lv-list" aria-label="Levels">' + rows + '</ol></section><aside class="lv-prev" id="lv-prev" aria-live="polite">' + preview(cur) + '</aside></div></div>');
    listPick(cur, preview);
  }
  function puzzleView(type, lvNo) {
    var misses = type === 'misses', s0 = PZ.load();
    if (!misses && !PZ_TYPES[type]) { location.hash = '#puzzles'; return; }
    var lv = Math.max(0, Math.min(9, (+lvNo || 1) - 1));
    var list = misses ? s0.miss.map(function (ref) { var r = ref.split(':'); return { t: r[0], p: PZ.list(r[0], +r[1]).filter(function (x) { return x[0] === r[2]; })[0] }; }).filter(function (x) { return x.p; })
      : PZ.list(type, lv).map(function (p) { return { t: type, p: p }; });
    var title = misses ? 'My missed puzzles' : PZ_TYPES[type].name + ', level ' + (lv + 1);
    if (!list.length) { mount('puzzles', '<div class="wrap"><div class="page-head"><nav class="crumb"><a href="#puzzles">' + icon('back') + 'Puzzles</a></nav><h1 class="page-title">' + esc(title) + '</h1><p class="sub">' + (misses ? 'No missed puzzles. Nice work!' : 'No puzzles here yet.') + '</p></div></div>'); return; }
    var i = misses ? 0 : Math.max(0, list.findIndex(function (x) { var r = s0.res[x.p[0]]; return r !== 'c' && r !== 's'; }));
    var alive = true, timer = null, P = null;
    mount('puzzles', '<div class="wrap"><div class="play" style="padding-top:8px"><div class="play-board"><div class="board-frame"><div id="b"></div></div>' +
      '<div class="board-tools"><span class="kbd" id="pz-who"></span><button class="btn btn-quiet" id="flip" type="button">' + icon('flip') + 'Flip board</button></div></div>' +
      '<section class="panel" aria-label="Puzzle"><nav class="crumb" aria-label="Breadcrumb"><a href="' + (misses ? '#puzzles' : '#puzzles-' + type) + '">' + icon('back') + (misses ? 'Puzzles' : PZ_TYPES[type].name + ' levels') + '</a></nav>' +
      '<h1>' + esc(misses ? title : PZ_TYPES[type].name) + '</h1><div id="p" class="panel-body" aria-live="polite"></div></section></div></div>');
    var board = makeBoard(document.getElementById('b'), false);
    react('puzzle');
    document.getElementById('flip').onclick = function () { board.flip(); };
    board.el.addEventListener('illegal', function () { shake(board.el); });
    function load(k) {
      i = k; var it = list[i], p = it.p, pos = pzPos(p[1]);
      P = { it: it, rec: p, pos: pos, start: pos, sol: p[3].split(' '), step: 0, wrong: 0, hint: 0, phase: 'play', played: [], me: pos.turn, last: pzMove(p[2]) };
      board.flip(pos.turn === 'b');
      document.getElementById('pz-who').textContent = (pos.turn === 'w' ? 'White' : 'Black') + ' to move';
      render();
    }
    function finish(kind) {
      var s = PZ.load(), id = P.rec[0], ref = P.it.t + ':' + (misses ? PZ_LEVEL_OF(P.it) : lv) + ':' + id, before = s.res[id];
      var res = kind === 'shown' ? 'x' : P.wrong || P.hint ? 's' : 'c';
      if (!before) {
        var exp = 1 / (1 + Math.pow(10, (P.rec[4] - s.rating) / 400)), score = res === 'c' ? 1 : res === 's' ? 0.5 : 0;
        var d = 24 * (score - exp); if (res === 's') d = Math.max(0, d);   // a solve after a hint never costs rating
        s.rating = Math.max(100, Math.round(s.rating + d)); s.n++;
        P.ratingBefore = PZ.load().rating; P.delta = s.rating - P.ratingBefore;
      }
      if (before !== 'c') s.res[id] = res === 'x' && before === 's' ? 's' : res;
      var at = s.miss.indexOf(ref);
      if (res === 'c' && at >= 0) s.miss.splice(at, 1); else if (res !== 'c' && at < 0) s.miss.push(ref);
      var today = new Date().toISOString().slice(0, 10); if (s.days.indexOf(today) < 0) s.days.push(today);
      PZ.save(s);
      P.phase = kind; P.res = res;
      react(kind === 'shown' ? 'mistake' : res === 'c' ? 'done' : 'good');
      render();
    }
    function PZ_LEVEL_OF(it) { var arr = OL.PUZZLES[it.t]; for (var k = 0; k < arr.length; k++) if (arr[k].indexOf(it.p) >= 0) return k; return 0; }
    board.onMove = function (from, to) {
      if (!P || P.phase !== 'play') return;
      var want = pzMove(P.sol[P.step]), m = { from: from, to: to }, after = C.apply(P.pos, m);
      var mates = C.inCheck(after) && !C.legal(after).length;
      if ((from === want.from && to === want.to) || mates) {
        P.played.push(C.san(P.pos, m)); P.pos = after; P.step++; P.lastMove = m;
        if (P.step >= P.sol.length || mates) return finish('solved');
        P.triedTo = null; react('good'); render();
        var reply = pzMove(P.sol[P.step]);
        timer = setTimeout(function () {
          if (!alive) return;
          P.played.push(C.san(P.pos, reply)); P.pos = C.apply(P.pos, reply); P.step++; P.lastMove = reply; render();
        }, 450);
        return;
      }
      P.wrong++; P.tried = C.san(P.pos, m); P.triedTo = to; shake(board.el); react('mistake'); render();
    };
    function render() {
      var p = document.getElementById('p'); if (!p || !P) return;
      var rec = P.rec, T = PZ_TYPES[P.it.t], mine = P.pos.turn === P.me, want = P.step < P.sol.length ? pzMove(P.sol[P.step]) : null;
      var marks = {}, arrows = [];
      if (P.phase === 'play' && mine && want) { if (P.hint >= 1) marks[want.from] = 'hint'; if (P.hint >= 2) arrows.push({ from: want.from, to: want.to }); }
      if (P.phase === 'shown') { var q = P.pos, k; for (k = P.step; k < P.sol.length; k++) { var mm = pzMove(P.sol[k]); if (k === P.step) arrows.push(mm); } }
      board.set(P.pos, { last: P.lastMove || P.last, interactive: P.phase === 'play' && mine, arrows: arrows, marks: marks });
      if (P.phase === 'solved') Talk.badge(P.lastMove.to, true); else if (P.phase === 'play' && P.triedTo != null) Talk.badge(P.triedTo, false); else Talk.badge(P.phase === 'play' && !mine && P.lastMove ? P.lastMove.to : null, true);
      coachCtx({ mode: 'puzzle', startPos: P.start, sans: P.played.slice(), userColor: P.me === 'w' ? 'white' : 'black', openingName: T.name + ' puzzle', hidden: P.phase === 'play', look: PZ_LOOK[P.it.t], idea: rec[5] ? PZ_IDEA(rec[5]) : '',
        next: P.phase === 'play' && mine && want ? { san: C.san(P.pos, want), why: rec[5] ? PZ_IDEA(rec[5]) : '', mine: true } : null,
        note: 'Puzzle type: ' + T.name + ', rated ' + rec[4] + '. ' + (P.phase === 'play' ? 'The student is solving it. Give hints about the idea, not the move, unless they ask for the answer straight out.' : 'Solution: ' + solutionSans() + '.') });
      var who = P.me === 'w' ? 'White' : 'Black', h = '';
      var pzs = PZ.load(), v = misses ? 0 : PZ.solvedIn(pzs, type, lv), need = Math.ceil(list.length * PASS), done = P.phase !== 'play';
      Talk.score({ num: pzs.rating.toLocaleString('en-US'), add: P.phase !== 'play' ? P.delta : 0, sub: 'your rating', pct: misses ? 100 * i / list.length : 100 * Math.min(1, v / need), next: !misses && lv < 9 ? lv + 2 : null });
      if (!done) {
        h += '<div class="coach coach-turn' + (P.wrong && P.triedTo != null ? ' pz-miss' : '') + '"><div class="coach-top">' + (P.wrong && P.triedTo != null ? esc(P.tried) + ' is not it' : P.step ? 'Good, keep going!' : who + ' to move') + '</div>' +
          '<p class="coach-why">' + (P.wrong && P.triedTo != null ? 'There is a stronger move. Try again.' : P.step ? esc(P.played.join(' ')) + '. Now find the next move.' : T.task) + '</p>' +
          (P.hint === 1 ? '<p class="coach-hint">Hint: move the piece on the yellow square.</p>' : P.hint >= 2 ? '<p class="coach-hint">The arrow shows the move.</p>' : '') + '</div>' +
          '<div class="actionbar sticky"><button class="btn" id="pz-show" type="button">Show the answer</button><a class="btn" href="' + (misses ? '#puzzles' : '#puzzles-' + type) + '">' + (misses ? 'Stop' : 'All levels') + '</a>' +
          '<button class="btn btn-go grow" id="pz-hint" type="button"' + (!mine || P.hint >= 2 ? ' disabled' : '') + '>' + (P.hint ? 'Show the move' : 'Give me a hint') + '</button></div>';
      } else {
        var ok = P.phase === 'solved', th = rec[5];
        h += '<div class="coach ' + (ok ? 'is-done' : 'is-tip') + '" data-tag="' + (ok ? (P.res === 'c' ? 'on the first try' : 'after a retry') : 'learn it for next time') + '"><span class="label">' + icon(ok ? 'check' : 'bulb') + (ok ? 'Solved!' : 'The answer') + '</span>' +
          '<p class="coach-why"><b>' + esc(solutionChips().join(' ')) + '</b></p>' + (th && PZ_IDEA(th) ? '<p class="coach-why">' + esc(PZ_IDEA(th)) + '</p>' : '') + '</div>' +
          '<div class="actionbar sticky"><button class="btn" id="pz-again" type="button">Try it again</button><a class="btn" href="' + (misses ? '#puzzles' : '#puzzles-' + type) + '">' + (misses ? 'Stop' : 'All levels') + '</a>' +
          '<button class="btn btn-go grow" id="pz-next" type="button">' + (i + 1 < list.length ? 'Next puzzle' : 'Back to levels') + '</button></div>';
      }
      h += '<div class="pz-meta"><span class="chip">' + (misses ? T.name : 'Puzzle ' + (i + 1) + ' of ' + list.length) + '</span><span class="chip">Rated ' + rec[4] + '</span>' + (done && rec[5] ? '<span class="chip pz-theme">' + esc(PZ_THEME[rec[5]] || rec[5]) + '</span>' : '') +
        (misses ? '' : '<span class="chip">' + (v >= need ? 'Level passed' : v + ' solved, ' + need + ' to pass') + '</span>') + '</div>';
      p.innerHTML = h;
      var q1 = document.getElementById('pz-hint'); if (q1) q1.onclick = function () { P.hint++; render(); };
      var q2 = document.getElementById('pz-show'); if (q2) q2.onclick = function () { finish('shown'); };
      var q3 = document.getElementById('pz-next'); if (q3) q3.onclick = goNext;
      var q4 = document.getElementById('pz-again'); if (q4) q4.onclick = function () { load(i); };
    }
    function solutionChips() {   // '1. Qf8+', 'Rxf8', '2. Rxf8#'
      var pos = P.start, out = [];
      P.sol.forEach(function (u, k) { var m = pzMove(u); out.push((pos.turn === 'w' ? Math.ceil((k + 1) / 2) + '. ' : (k === 0 ? '1… ' : '')) + C.san(pos, m)); pos = C.apply(pos, m); });
      return out;
    }
    function solutionSans() {
      var pos = P.start, out = [];
      P.sol.forEach(function (u, k) { var m = pzMove(u); var n = (pos.turn === 'w' ? Math.ceil((k + 1) / 2) + '. ' : (k === 0 ? '1... ' : '')) + C.san(pos, m); out.push(n); pos = C.apply(pos, m); });
      return out.join(' ');
    }
    function goNext() {
      if (misses) { var s = PZ.load(); list = list.filter(function (x) { return s.miss.indexOf(x.t + ':' + PZ_LEVEL_OF(x) + ':' + x.p[0]) >= 0; }); if (!list.length) { location.hash = '#puzzles'; return; } return load(0); }
      if (i + 1 < list.length) load(i + 1); else location.hash = '#puzzles-' + type;
    }
    var onKey = function (e) { if (e.key === 'Enter' && P && P.phase !== 'play' && !/input|textarea/i.test(e.target.tagName)) { e.preventDefault(); goNext(); } };
    document.addEventListener('keydown', onKey);
    load(i);
    return function () { alive = false; clearTimeout(timer); document.removeEventListener('keydown', onKey); };
  }

  // ---------- Router ----------
  function route() {
    if (cleanup) { cleanup(); cleanup = null; }
    var h = location.hash.slice(1), view = h.split('-')[0], rest = h.slice(view.length + 1), a = rest, b = '';
    if (view === 'learn' || view === 'quiz' || view === 'play' || view === 'puzzle') { var cut = rest.lastIndexOf('-'); a = rest.slice(0, cut); b = rest.slice(cut + 1); }
    var titles = { home: 'My openings', openings: 'All openings', levels: 'Levels', tree: 'Whatever they play', learn: 'Learn', quiz: 'Quiz', review: 'Review', explore: 'Explore', punish: 'Punish', mix: 'Random full lines', positions: 'Random positions', mistakes: 'Mistake bank', drill: 'Drill', progress: 'Progress', play: 'Play it out', games: 'My games', check: 'Checking your games', report: 'Your mistake report', habit: 'Your habit', plan: 'Training plan', fix: 'Fix your mistakes', settings: 'Settings', options: 'Settings', puzzles: 'Puzzles', puzzle: 'Puzzle' };
    document.title = (titles[view] ? titles[view] + ' · ' : '') + 'Tempo';
    if (view === 'levels') cleanup = levelsView(a);
    else if (view === 'learn') cleanup = learnView(a, +b);
    else if (view === 'quiz') cleanup = quizView(a, b);
    else if (view === 'review') cleanup = quizView(a, 'review');
    else if (view === 'explore') { var mm = rest.split('-m-'); cleanup = exploreView(mm[0], mm[1]); }
    else if (view === 'punish') cleanup = punishView(a);
    else if (view === 'mix') cleanup = mixView(a);
    else if (view === 'positions') cleanup = positionsView(a);
    else if (view === 'tree') cleanup = levelsView(a, true);
    else if (view === 'mistakes') cleanup = mistakesView(a && exists(a) ? a : null);
    else if (view === 'drill') cleanup = drillView(rest);
    else if (view === 'progress') cleanup = progressView(a);
    else if (view === 'play') cleanup = playView(a, +b);
    else if (view === 'games') cleanup = gamesView();
    else if (view === 'check') cleanup = checkView();
    else if (view === 'report') cleanup = reportView();
    else if (view === 'habit') cleanup = habitView(rest);
    else if (view === 'plan') cleanup = planView();
    else if (view === 'fix') cleanup = fixView(rest);
    else if (view === 'settings' || view === 'options') cleanup = settingsView();
    else if (view === 'openings') cleanup = openingsView();
    else if (view === 'puzzles') cleanup = rest ? puzzleLevels(rest) : puzzlesHome();
    else if (view === 'puzzle') cleanup = puzzleView(a, b);
    else cleanup = home();
    window.scrollTo(0, 0);
    fitPlay(); setTimeout(fitPlay, 400);
  }
  // design C on desktop: the board gets all the height under whatever sits above it on this page
  function fitPlay() {
    var pl = document.querySelector('.play');
    if (!pl) return;
    document.documentElement.style.setProperty('--play-top', Math.round(pl.getBoundingClientRect().top + window.scrollY) + 'px');
  }
  window.addEventListener('resize', fitPlay);
  window.addEventListener('hashchange', route);
  applySettings();
  route();
})(window.OL);
