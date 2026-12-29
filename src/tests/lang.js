// node tests/lang.js (after build_lang.js): every lesson text has Arabic, and the Arabic names the same chess moves.
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), OL = {};
global.window = { OL }; global.OL = OL; global.localStorage = { getItem: () => null, setItem() {} };
Object.defineProperty(global, 'navigator', { value: { language: 'en' }, configurable: true });
['i18n', 'chess', 'openings', 'lines', 'mainlines', 'why', 'levels'].forEach((f) => { const p = path.join(root, 'js/' + f + '.js'); (0, eval)(fs.readFileSync(p, 'utf8')); });
(0, eval)(fs.readFileSync(path.join(root, 'dist/lang/ar.js'), 'utf8')); OL.I18n._data(OL.AR);
const MV = /O-O-O|O-O|[KQRBN][a-h]?[1-8]?x?[a-h][1-8]|[a-h]x?[a-h]?[1-8](?![0-9])/g, key = (s) => (s.match(MV) || []).sort().join(' ');
const texts = new Set(); let bad = 0;
OL.OPENINGS.forEach((o) => { texts.add(o.name); texts.add(o.intro); OL.Levels.levels(o.id).forEach((l) => { texts.add(l.name); l.steps.forEach((s) => s.node.why && texts.add(s.node.why)); }); });
texts.forEach((t) => {
  if (!/[A-Za-z]{2}/.test(t.replace(MV, ''))) return;
  const a = OL.I18n.t(t);
  if (!/[\u0600-\u06FF]/.test(a)) { bad++; console.log('no Arabic:', t.slice(0, 120)); }
  else if (key(t) !== key(a)) { bad++; console.log('moves differ:', t.slice(0, 90), '|', key(t), '|', key(a)); }
});
console.log((bad ? bad + ' problems in ' : 'ok: ') + texts.size + ' lesson texts in Arabic');
process.exit(bad ? 1 : 0);
