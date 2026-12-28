// node tests/analyze-check.js — parsers, lesson matching and mistake finding on real game data.
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
const store = {};
const ctx = { localStorage: { getItem(k) { return k in store ? store[k] : null; }, setItem(k, v) { store[k] = String(v); } }, Date, Int8Array, Math, JSON, Promise, setTimeout };
ctx.window = ctx; vm.createContext(ctx);
['chess.js', 'openings.js', 'lines.js', 'mainlines.js', 'why.js', 'levels.js', 'user.js', 'engine.js', 'analyze.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(__dirname, '../js', f), 'utf8'), ctx));
const A = ctx.OL.Analyze, fx = n => fs.readFileSync(path.join(__dirname, 'fixtures', n), 'utf8');

// Lichess
const li = fx('lichess.ndjson').trim().split('\n').map(l => A.fromLichess(JSON.parse(l), 'drnykterstein'));
assert.strictEqual(li[0].color, 'white'); assert.strictEqual(li[0].result, 'win'); assert.strictEqual(li[0].sans.length, 31);
assert.strictEqual(li[1].color, 'black'); assert.strictEqual(li[1].opp, 'very_waffles'); assert.ok(li[1].evals && li[1].evals.length === 48);
assert.strictEqual(li[1].clocks[0], 180.03); assert.strictEqual(li[1].speed, 'blitz');
assert.strictEqual(A.replay(li[0].sans).plies.length, 31, 'Lichess game replays fully');

// PGN with clocks, a variation and two games
const parsed = A.parsePgn(fx('chesscom.pgn'));
assert.strictEqual(parsed.length, 2);
assert.strictEqual(parsed[0].sans.length, 68); assert.strictEqual(parsed[0].clocks[1], 180); assert.strictEqual(parsed[0].clocks[67], 79);
assert.strictEqual(parsed[1].sans.join(' '), 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 d6 c3 O-O h3 Bd7 Nd4 exd4 cxd4 Nxe4', 'variation skipped');
assert.strictEqual(A.namesInPgn(parsed).length, 4);
const hk = A.fromPgn(parsed[0], 'hikaru', 'chesscom');
assert.strictEqual(hk.color, 'black'); assert.strictEqual(hk.result, 'win'); assert.strictEqual(hk.initial, 180); assert.strictEqual(hk.speed, 'blitz');
assert.ok(/Modern Defense/.test(hk.opening), hk.opening);
assert.strictEqual(A.replay(hk.sans).plies.length, 68);
const cc = A.fromChessCom({ rules: 'chess', pgn: fx('chesscom.pgn').split('\n\n[Event "Club')[0], url: 'u', end_time: 1795908962, time_class: 'blitz', white: { username: 'GMAkobianSTL', rating: 3115, result: 'resigned' }, black: { username: 'Hikaru', rating: 3468, result: 'win' } }, 'Hikaru');
assert.strictEqual(cc.result, 'win'); assert.strictEqual(cc.myR, 3468);
const club = A.fromPgn(parsed[1], 'Me');
assert.strictEqual(club.color, 'white'); assert.strictEqual(club.result, 'loss');

// Lessons: the club game leaves the Ruy Lopez lesson with 9.Nd4 (lesson: 9.d4)
const bm = A.bookMatch('white', club.sans);
assert.strictEqual(bm.op, 'ruy-lopez'); assert.ok(bm.left); assert.strictEqual(bm.right, 'd4'); assert.strictEqual(bm.played, 'Nd4');

// Engine check of the club game finds the lost knight
const E = ctx.OL.engineMain(), eng = A.syncEngine(E);
(async () => {
  const r = await A.checkGame(club, eng, false);
  const nd4 = r.mistakes.find(m => m.played === 'Nd4');
  assert.ok(nd4, 'Nd4 found: ' + JSON.stringify(r.mistakes.map(m => m.played)));
  assert.strictEqual(nd4.cat, 'hang'); assert.strictEqual(nd4.lost, 'n'); assert.strictEqual(nd4.by, 'p');
  assert.ok(nd4.goods.includes('d4'), nd4.goods);
  assert.strictEqual(r.book.left, true);
  // A Lichess game with evaluations: only the bad moves are searched
  const w = await A.checkGame(li[1], eng, false);
  assert.ok(w.checked <= 4, 'only candidate positions searched: ' + w.checked);
  // Whole job and report
  const J = A.start({ id: 't1', site: 'file', user: 'Me', since: 0 }, [club, li[1], hk], false, eng);
  await new Promise(res => { const off = J.on(j => { if (j.state === 'done') { off(); res(); } }); });
  const rep = A.latest(); assert.strictEqual(rep.games.length, 3); assert.ok(!rep.partial);
  const s = A.summary(rep);
  assert.ok(s.stat.hang.count >= 1); assert.ok(s.items.book.length === 1); assert.ok(s.items.hang.length >= 1);
  assert.strictEqual(s.results.win + s.results.loss + s.results.draw, 3);
  const ans = A.fixAnswer('k', true); assert.strictEqual(ans.streak, 1); assert.ok(A.fixAnswer('k', true).cleared);
  console.log('club mistakes:', r.mistakes.map(m => m.move + '.' + m.played + ' ' + m.cat + ' best ' + m.best + ' drop ' + m.drop).join('; '));
  console.log('top habits:', s.top.join(', '), '| band', JSON.stringify(s.band));
  console.log('ok — analyze checks');
})().catch(e => { console.error(e); process.exit(1); });
