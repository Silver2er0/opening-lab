/* Languages. The site is written in English; with Arabic chosen this layer translates what is on the page.
   The Arabic texts live in lang/ar.js (built from src/lang) and load only when they are needed.
   Lesson texts are found by a short hash of the English sentence, the rest by exact text or by pattern. */
window.OL = window.OL || {};
OL.I18n = (function () {
  var KEY = 'tempo.lang', lang = 'en', D = null, X = {}, W = {}, PATS = [], memo = new Map(), miss = new Set(), loading = null;
  try { lang = localStorage.getItem(KEY) || (/^ar\b/i.test(navigator.language || '') ? 'ar' : 'en'); } catch (e) {}
  if (lang !== 'ar') lang = 'en';
  var LRI = '\u2066', PDI = '\u2069';
  var MV = '(?:O-O-O|O-O|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?)[+#]?[!?]*';
  var NM = '(?:\\d{1,3}\\s?(?:…|\\.{1,3})\\s?)?…?' + MV;                    // a move with its number: 9…Bf5, 10.exf5
  var RUN = new RegExp('(^|[^A-Za-z0-9\\u2066.…])((?:' + NM + ')(?:(?:\\s+|[–-])(?:' + NM + '))*|[+−-]\\d+(?:[.,]\\d+)?)(?![A-Za-z0-9])', 'g');
  var PIECE = { king: 'الملك', queen: 'الوزير', rook: 'القلعة', bishop: 'الفيل', knight: 'الحصان', pawn: 'البيدق' };
  var PIECE1 = { king: 'ملك', queen: 'وزير', rook: 'قلعة', bishop: 'فيل', knight: 'حصان', pawn: 'بيدق' };
  var MONTH = { January: 'يناير', February: 'فبراير', March: 'مارس', April: 'أبريل', May: 'مايو', June: 'يونيو', July: 'يوليو', August: 'أغسطس', September: 'سبتمبر', October: 'أكتوبر', November: 'نوفمبر', December: 'ديسمبر' };
  // moves keep their own direction inside an Arabic sentence
  function iso(s) { return s.replace(/[\u2066\u2069]/g, '').replace(RUN, function (_, a, b) { return a + LRI + b + PDI; }); }
  function hash(s) { var h = 2166136261, i; for (i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
  function norm(s) { return s.replace(/[\u2066\u2069]/g, '').replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim(); }
  var KIND = {
    m: ['(\\*{0,2}(?:' + NM + ')(?:\\s+(?:' + NM + '))*\\*{0,2})', function (x) { return x; }], n: ['([+−-]?[\\d.,]+%?)', function (x) { return x; }], q: ['([a-h][1-8])', function (x) { return x; }],
    c: ['(White|Black)', function (x) { return x === 'White' ? 'الأبيض' : 'الأسود'; }], p: ['(king|queen|rook|bishop|knight|pawn)', function (x) { return PIECE[x]; }], i: ['(king|queen|rook|bishop|knight|pawn)', function (x) { return PIECE1[x]; }],
    y: ['your (king|queen|rook|bishop|knight|pawn)', function (x) { return { king: 'ملكك', queen: 'وزيرك', rook: 'قلعتك', bishop: 'فيلك', knight: 'حصانك', pawn: 'بيدقك' }[x]; }], z: ['their (king|queen|rook|bishop|knight|pawn)', function (x) { return { king: 'ملكه', queen: 'وزيره', rook: 'قلعته', bishop: 'فيله', knight: 'حصانه', pawn: 'بيدقه' }[x]; }],
    d: ['(\\d{1,2} (?:January|February|March|April|May|June|July|August|September|October|November|December)(?: \\d{4})?)', function (x) { return x.replace(/[A-Z][a-z]+/, function (m) { return MONTH[m]; }); }],
    r: ['(.+?)', function (x) { return x; }], s: ['(.+?)', function (x) { var t = find(x); return t == null ? undefined : t; }]
  };
  // Arabic counts: one line, two lines, 3 to 10 lines, 11 or more. "خط واحد~خطان~خطوط~خطا"; 100, 200 … take the plain word
  function count(v, f) {
    var n = parseInt(String(v).replace(/,/g, ''), 10), m = n % 100;
    if (n === 1) return f[0]; if (n === 2) return f[1];
    return v + ' ' + (m >= 3 && m <= 10 ? f[2] : m >= 11 || n === 0 ? f[3] : f[0].split(' ')[0]);
  }
  function use(data) {
    D = data; memo.clear();
    data.x.split('\n').forEach(function (l) { var i = l.indexOf('|'); if (i > 0) X[norm(l.slice(0, i))] = l.slice(i + 1); });
    W = data.w;
    PATS = data.p.split('\n').filter(Boolean).map(function (l) {
      var i = l.indexOf('|'), kinds = [], src = norm(l.slice(0, i)).replace(/[.*+?^$()[\]\\]/g, '\\$&').replace(/\{(\w)\}/g, function (_, k) { kinds.push(k); return KIND[k][0]; });
      return { re: new RegExp('^' + src + '$'), kinds: kinds, to: l.slice(i + 1), head: norm(l.slice(0, i)).split('{')[0] };
    });
  }
  function one(s) {   // the whole text, as one entry
    if (X[s] != null) return X[s];
    var w = W[hash(s)]; if (w) return w;
    if (/^[a-z]/.test(s)) { var up = s.charAt(0).toUpperCase() + s.slice(1); w = X[up] || W[hash(up)]; if (w) return w; }
    for (var i = 0; i < PATS.length; i++) {
      var p = PATS[i]; if (p.head && s.lastIndexOf(p.head, 0) !== 0) continue;
      var m = p.re.exec(s); if (!m) continue;
      var ok = true, vals = p.kinds.map(function (k, j) { var v = KIND[k][1](m[j + 1]); if (v === undefined) ok = false; return v; });
      if (ok) return p.to.replace(/\{#(\d) ([^}]*)\}/g, function (_, n, f) { return count(vals[n - 1], f.split('~')); }).replace(/(ل)?\{(\d)\}/g, function (_, l, n) { var v = vals[n - 1]; return l && /^ال/.test(v) ? 'لل' + v.slice(2) : (l || '') + v; });
    }
    return null;
  }
  var NOTE = new RegExp('(?:' + NM + '|\\bpgn\\b|\\bPGN\\b)', 'g');
  function bare(s) { return !/[A-Za-z]{2,}/.test(s.replace(NOTE, ' ')); }   // only moves, numbers and signs
  function find(s) {
    if (memo.has(s)) return memo.get(s);
    memo.set(s, null);
    var t = bare(s) ? s : one(s);
    if (t == null) {   // several sentences: the longest beginning we know, then the rest
      var cuts = [], re = /[.!?…:](?:["”')*]*)\s+/g, m;
      while ((m = re.exec(s))) cuts.push(m.index + m[0].length);
      for (var i = cuts.length - 1; i >= 0 && t == null; i--) {
        var a = one(s.slice(0, cuts[i]).trim()); if (a == null) continue;
        var b = find(s.slice(cuts[i]).trim()); if (b != null) t = a + ' ' + b;
      }
    }
    memo.set(s, t); return t;
  }
  // English in, Arabic out. What is not known stays English and is remembered in OL.I18n.miss.
  function t(s) {
    if (!D || s == null) return s;
    var raw = String(s), n = norm(raw); if (!n || /[\u0600-\u06FF]/.test(n)) return raw;
    var r = find(n);
    if (r == null) { miss.add(n); return raw; }
    return raw.match(/^\s*/)[0] + iso(r) + raw.match(/\s*$/)[0];
  }

  // ---------- the page ----------
  var SKIP = 'svg,script,style,textarea,.board,[data-notr],.cc-msg.me', ATTR = ['aria-label', 'title', 'placeholder', 'alt'];
  function node(x) {
    if (x._ar != null && x._ar === x.data) return;
    if (!/[A-Za-z0-9]/.test(x.data) || !x.parentElement || x.parentElement.closest(SKIP)) return;
    var a = t(x.data);
    if (a !== x.data) { x._en = x.data; x._ar = a; x.data = a; } else x._ar = null;
  }
  function attrs(el) {
    if (el.closest('[data-notr]')) return;
    ATTR.forEach(function (k) { var v = el.getAttribute(k), st = el._tr || (el._tr = {}); if (!v || st[k] === v || !/[A-Za-z]/.test(v)) return; var a = t(v); if (a !== v) { st[k] = a; el.setAttribute(k, a); } });
  }
  function page(root) {
    if (root.nodeType === 3) return node(root);
    if (root.nodeType !== 1) return;
    var w = document.createTreeWalker(root, 4), x; while ((x = w.nextNode())) node(x);
    if (root.matches('[aria-label],[title],[placeholder],[alt]')) attrs(root);
    root.querySelectorAll('[aria-label],[title],[placeholder],[alt]').forEach(attrs);
  }
  // the English again, for code that reads its own texts back from the page
  function en(root) { if (lang === 'en' || !root) return; var w = document.createTreeWalker(root, 4), x; while ((x = w.nextNode())) if (x._en != null && x.data === x._ar) x.data = x._en; }
  function watch() {
    var mo = new MutationObserver(function (list) {
      list.forEach(function (r) { if (r.type === 'childList') [].forEach.call(r.addedNodes, function (n) { if (n.isConnected) page(n); }); else if (r.type === 'characterData') node(r.target); else attrs(r.target); });
      mo.takeRecords();
    });
    mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
    page(document.documentElement);
  }
  function load() {   // the Arabic texts, once
    if (D) return Promise.resolve(true);
    return loading || (loading = new Promise(function (ok) { var s = document.createElement('script'); s.src = 'lang/ar.js'; s.onload = function () { if (OL.AR) use(OL.AR); ok(!!OL.AR); }; s.onerror = function () { loading = null; ok(false); }; document.head.appendChild(s); }));
  }
  function set(l) { try { localStorage.setItem(KEY, l); } catch (e) {} location.reload(); }
  if (typeof document !== 'undefined' && lang === 'ar') {
    document.documentElement.lang = 'ar'; document.documentElement.dir = 'rtl';
    document.write('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cairo:wght@400..900&amp;display=swap"><script src="lang/ar.js"><\/script><script>if(window.OL&&OL.AR)OL.I18n._use(OL.AR);else{document.documentElement.lang="en";document.documentElement.dir="ltr"}<\/script>');
  }
  return { lang: lang, on: lang === 'ar', t: t, en: en, load: load, set: set, miss: miss, hash: hash, norm: norm, iso: iso, _use: function (d) { use(d); if (d.css && typeof document !== 'undefined') { var st = document.createElement('style'), old = document.querySelector('head style, link[href="css/styles.css"]'); st.textContent = d.css; document.head.appendChild(st); if (old) old.remove(); } if (typeof document !== 'undefined') watch(); }, _data: use, ready: function () { return !!D; } };
})();
