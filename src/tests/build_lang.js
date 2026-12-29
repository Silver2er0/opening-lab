// node tests/build_lang.js: makes dist/lang/ar.js from src/lang/*.txt and checks it.
// lessons.txt: English|Arabic for every move explanation, line name and opening plan. ui.txt: whole texts. patterns.txt: texts with moves, numbers or names in them.
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), OL = {};
global.window = { OL }; global.navigator = { language: 'en' }; global.localStorage = { getItem: () => null }; global.OL = OL;
require(path.join(root, 'js/i18n.js'));
const I = window.OL.I18n, read = (f) => fs.readFileSync(path.join(root, 'lang', f), 'utf8').split('\n').filter((l) => l.trim() && !l.startsWith('//'));
const w = {}, src = {}; let bad = 0;
read('lessons.txt').forEach((l) => { const i = l.indexOf('|'), e = I.norm(l.slice(0, i)), h = I.hash(e); if (src[h] && src[h] !== e) { console.log('HASH CLASH', e, src[h]); bad++; } src[h] = e; w[h] = l.slice(i + 1); });
const seen = {}; ['ui.txt'].forEach((f) => read(f).forEach((l) => { const k = I.norm(l.slice(0, l.indexOf('|'))); if (l.indexOf('|') < 1) { console.log('NO TRANSLATION', l); bad++; } if (seen[k]) console.log('twice:', k); seen[k] = 1; }));
// The styles, mirrored for right-to-left (npm i rtlcss postcss). The board, the moves and the board's own marks keep their direction.
const postcss = require('postcss'), rtlcss = require('rtlcss');
const css = fs.readFileSync(path.join(root, 'css/styles.css'), 'utf8'), orig = postcss.parse(css), flip = postcss.parse(rtlcss.process(css));
const KEEP = /\.board(?![-\w])|\.board-frame|\.tk-mark|\.cc-eval|\.sqs?\b|\.pcs?\b|\.pc-wrap|\.c[fr]\b|\.ann-|\.arrows|\.cc-demo-line|\.tk-line|\.mini-board/, rules = []; let kept = 0;
orig.walkRules((r) => rules.push(r)); let k = 0;
flip.walkRules((r) => { const o = rules[k++]; if (r.selectors.every((x) => KEEP.test(x))) { if (r.toString() !== o.toString()) kept++; r.replaceWith(o.clone()); } });
flip.walkComments((c) => c.remove());
const mirrored = (flip.toString() + '\n' + fs.readFileSync(path.join(root, 'lang/ar.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')).split('\n').map((l) => l.trim()).filter(Boolean).join('\n');
console.log('styles', mirrored.length, 'rules kept as they are', kept);
const data = { css: mirrored, x: read('ui.txt').join('\n'), p: read('patterns.txt').join('\n'), w };
fs.mkdirSync(path.join(root, 'dist/lang'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/lang/ar.js'), '/* Tempo in Arabic. Built by src/tests/build_lang.js */\nwindow.OL=window.OL||{};OL.AR=' + JSON.stringify(data) + ';\n');
console.log('lang/ar.js', Object.keys(w).length, 'lesson texts,', Object.keys(seen).length, 'ui texts,', data.p.split('\n').length, 'patterns', fs.statSync(path.join(root, 'dist/lang/ar.js')).size, 'bytes, problems', bad);
process.exit(bad ? 1 : 0);
