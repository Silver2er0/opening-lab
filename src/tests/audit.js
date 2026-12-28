// node tests/audit.js <opening-id>... — engine audit: flags your book moves that lose material versus the engine's choice.
const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = { localStorage: { getItem() { return null; }, setItem() {} }, Date, Int8Array, Math };
ctx.window = ctx; vm.createContext(ctx);
['chess.js', 'openings.js', 'lines.js', 'mainlines.js', 'why.js', 'levels.js', 'engine.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(__dirname, '../js', f), 'utf8'), ctx));
const { Chess: C, OPENINGS } = ctx.OL, E = ctx.OL.engineMain();
const ms = +(process.env.MS || 300), limit = +(process.env.LIMIT || 120);
for (const id of process.argv.slice(2)) {
  const op = OPENINGS.find(o => o.id === id), me = op.userSide === 'white' ? 'w' : 'b', seen = new Set();
  let bad = 0, n = 0;
  (function walk(kids, pos, sans) {
    for (const k of kids) {
      const m = { from: C.sq(k.from), to: C.sq(k.to) }, key = sans.concat(k.san).join(' ');
      if (pos.turn === me && !seen.has(key) && k.rating !== 'blunder') {
        seen.add(key); n++;
        const r = E.analyse(pos, ms), mine = r.moves.find(x => x.from === m.from && x.to === m.to), best = r.moves[0];
        const loss = best.score - mine.score;
        if (loss > limit) { bad++; console.log(`  ${id}: ${sans.join(' ')} → ${k.san} loses ${loss}cp; engine: ${C.san(pos, best)} (${k.line || ''})`); }
      }
      walk(k.replies, C.apply(pos, m), sans.concat(k.san));
    }
  })(op.tree, C.start(), []);
  console.log(`${op.name}: ${n} of your moves checked, ${bad} flagged`);
}
