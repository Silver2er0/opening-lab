const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
const ctx = { localStorage: { getItem() { return null; }, setItem() {} }, Date, Int8Array, Int32Array, Math };
ctx.window = ctx; vm.createContext(ctx);
['chess.js', 'openings.js', 'lines.js', 'mainlines.js', 'why.js', 'levels.js', 'engine.js', 'explain.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(__dirname, '../js', f), 'utf8'), ctx));
const { Chess: C, Explain: X } = ctx.OL, E = ctx.OL.engineMain();
const play = (s) => s.split(' ').reduce((p, x) => C.apply(p, C.legal(p).find(m => C.san(p, m) === x)), C.start());
function show(label, moves) {
  const pos = play(moves), r = E.analyse(pos, 1200), b = r.moves[0], m = { from: b.from, to: b.to };
  const why = X.whyMove(pos, m, r.moves);
  console.log('\n' + label + ' → best ' + C.san(pos, m) + '\n  ' + why.join('\n  '));
  return { san: C.san(pos, m), why };
}
let o = show('White leaves the queen en prise', 'd4 e5 dxe5 Qg5'); assert.ok(o.why.join(' ').includes('for free'));
show('Scholar threat', 'e4 e5 Qh5 Nc6 Bc4 Nf6');
show('Black to answer 4.Ng5 in Two Knights', 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5');
show('Black after 1.e4 (Pirc player)', 'e4');
show('White plays a random 3.h4 in the Pirc', 'e4 d6 d4 Nf6 h4');
const pos = play('e4 e5 Nf3 Nc6 Bc4 Nf6'); const m = C.legal(pos).find(x => C.san(pos, x) === 'Ng5');
console.log('\nabout White 4.Ng5:', X.aboutMove(pos, m).join(' '));
console.log('ok — explain checks');
