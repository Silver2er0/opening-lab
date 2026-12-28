// Self-check: node tests/run.js
// 1) move generator matches known perft counts, 2) every move in the opening data is legal and its SAN is right,
// 3) levels and spaced-repetition rules behave.
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
const ctx = { localStorage: { _d: {}, getItem(k) { return this._d[k] || null; }, setItem(k, v) { this._d[k] = v; } } };
ctx.window = ctx;
vm.createContext(ctx);
['chess.js', 'openings.js', 'lines.js', 'mainlines.js', 'why.js', 'levels.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(__dirname, '../js', f), 'utf8'), ctx));
const { Chess: C, Levels: L, OPENINGS } = ctx.OL;

// perft from the start position (known values)
assert.strictEqual(C.perft(C.start(), 1), 20);
assert.strictEqual(C.perft(C.start(), 2), 400);
assert.strictEqual(C.perft(C.start(), 3), 8902);
// "Kiwipete" exercises castling, en passant and pins: depth 2 = 2039
const kiwi = (() => {
  const rows = 'r...k..r/p.ppqpb./bn..pnp./...PN.../.p..P.../..N..Q.p/PPPBBPPP/R...K..R'.split('/');
  return { b: rows.join('').split(''), turn: 'w', castle: 'KQkq', ep: -1 };
})();
assert.strictEqual(C.perft(kiwi, 1), 48);
assert.strictEqual(C.perft(kiwi, 2), 2039);

let moves = 0;
OPENINGS.forEach(op => {
  (function walk(kids, pos, line) {
    kids.forEach(n => {
      const from = C.sq(n.from), to = C.sq(n.to);
      const m = C.legal(pos).find(x => x.from === from && x.to === to);
      const where = op.name + ': ' + line.concat(n.san).join(' ');
      assert.ok(m, 'illegal move in ' + where);
      assert.strictEqual(C.san(pos, m), n.san, 'SAN mismatch in ' + where);
      moves++;
      if (n.replies) walk(n.replies, C.apply(pos, m), line.concat(n.san));
    });
  })(op.tree, C.start(), []);
});

const it = L.levels('italian');
assert.ok(it.length >= 10, 'italian has levels');
assert.ok(it.some(l => l.watch), 'trap lines are watch-only');
assert.ok(!it[0].watch && it[0].name === 'Giuoco Piano: main line', 'main line comes first');

// spaced repetition
const t0 = Date.UTC(2026, 0, 1);
L._setStore({});
assert.strictEqual(L.status('italian', 5, t0).locked, false, 'every level is open from the start');
let p = L.record('italian', it[0], 0, t0);
assert.deepStrictEqual([p.passed, p.stars, p.box, p.due], [true, 3, 0, t0 + L.DAY]);
p = L.record('italian', it[0], 1, t0 + L.DAY);
assert.deepStrictEqual([p.stars, p.box, p.due], [3, 1, t0 + L.DAY + 3 * L.DAY], 'best stars kept, gap grows');
p = L.record('italian', it[0], 3, t0 + 5 * L.DAY);
assert.deepStrictEqual([p.passed, p.box], [true, 0], 'a failed review drops back to the first gap');
assert.strictEqual(L.dueCount('italian', t0 + 5 * L.DAY), 1);

console.log('ok — perft, ' + moves + ' opening moves verified, ' + OPENINGS.map(o => o.name + ' ' + L.levels(o.id).length + ' levels').join(', '));
