/* Plain-language reasons for a move, read off the position: captures, threats, loose pieces, checks,
   development, castling, the centre, and how the engine's scores compare. */
window.OL = window.OL || {};
(function (OL) {
  var C = OL.Chess;
  var NAME = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
  var VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
  var col = function (p) { return C.colorOf(p); };
  var low = function (p) { return p.toLowerCase(); };
  var other = function (c) { return c === 'w' ? 'b' : 'w'; };
  var at = function (pos, sq) { return NAME[low(pos.b[sq])] + ' on ' + C.name(sq); };

  // Pieces of colour `c` that the enemy can win: undefended, attacked by something cheaper,
  // or attacked more times than defended.
  function loose(pos, c) {
    var out = [];
    for (var i = 0; i < 64; i++) {
      var p = pos.b[i];
      if (col(p) !== c || low(p) === 'k') continue;
      if (isLoose(pos, i)) out.push(i);
    }
    return out;
  }
  function attackersOf(pos, sq, by) {
    var out = [];
    for (var i = 0; i < 64; i++) if (col(pos.b[i]) === by && attacksFrom(pos, i, sq)) out.push(low(pos.b[i]));
    return out;
  }
  function isLoose(pos, sq) {
    var c = col(pos.b[sq]), atk = attackersOf(pos, sq, other(c));
    if (!atk.length) return false;
    var def = attackersOf(pos, sq, c), cheapest = Math.min.apply(null, atk.map(function (t) { return VAL[t]; }));
    return !def.length || cheapest < VAL[low(pos.b[sq])] || atk.length > def.length;
  }
  function attacksFrom(pos, from, to) {
    var p = low(pos.b[from]), fr = from >> 3, fc = from & 7, tr = to >> 3, tc = to & 7, dr = tr - fr, dc = tc - fc;
    if (p === 'p') return Math.abs(dc) === 1 && dr === (col(pos.b[from]) === 'w' ? -1 : 1);
    if (p === 'n') return (Math.abs(dr) === 1 && Math.abs(dc) === 2) || (Math.abs(dr) === 2 && Math.abs(dc) === 1);
    if (p === 'k') return Math.max(Math.abs(dr), Math.abs(dc)) === 1;
    var straight = dr === 0 || dc === 0, diag = Math.abs(dr) === Math.abs(dc);
    if ((p === 'r' && !straight) || (p === 'b' && !diag) || (p === 'q' && !straight && !diag) || (!dr && !dc)) return false;
    var sr = Math.sign(dr), sc = Math.sign(dc), r = fr + sr, c = fc + sc;
    while (r !== tr || c !== tc) { if (pos.b[r * 8 + c] !== '.') return false; r += sr; c += sc; }
    return true;
  }
  // Enemy pieces that the piece on `sq` attacks and that are now in danger.
  function threats(pos, sq) {
    var me = col(pos.b[sq]), out = [];
    for (var i = 0; i < 64; i++) {
      var p = pos.b[i];
      if (col(p) !== other(me) || low(p) === 'k' || !attacksFrom(pos, sq, i)) continue;
      if (isLoose(pos, i)) out.push(i);
    }
    return out;
  }

  function pawns(cp) { return (cp / 100).toFixed(1).replace('-0.0', '0.0'); }
  function evalWords(score) {
    if (score > 90000) return 'This leads to a forced checkmate for you.';
    if (score < -90000) return 'Careful: the engine sees a forced mate against you.';
    var s = score / 100;
    if (s > 2.5) return 'You end up clearly winning (about +' + pawns(score) + ').';
    if (s > 0.9) return 'You end up better (about +' + pawns(score) + ').';
    if (s > -0.4) return 'The position stays about equal (' + (s >= 0 ? '+' : '') + pawns(score) + ').';
    if (s > -1.2) return 'You are slightly worse here, but this is the best try (' + pawns(score) + ').';
    return 'The position is difficult; this move limits the damage (' + pawns(score) + ').';
  }

  // Why is `m` a good move for the side to move in `pos`? `rows` = engine scores for pos (best first), optional.
  function whyMove(pos, m, rows) {
    var me = pos.turn, piece = pos.b[m.from], t = low(piece), san = C.san(pos, m), after = C.apply(pos, m), r = [];
    var captured = pos.b[m.to] !== '.' ? pos.b[m.to] : (t === 'p' && m.to === pos.ep ? (me === 'w' ? 'p' : 'P') : null);
    var wasCheck = C.inCheck(pos);
    if (/#$/.test(san)) return ['It is checkmate.'];
    if (wasCheck) r.push(t === 'k' ? 'It gets your king out of check.' : captured ? 'It captures the checking piece.' : 'It blocks the check.');
    if (captured) {
      var defended = C.attacked(pos, m.to, other(me));
      if (!defended) r.push('It wins the ' + NAME[low(captured)] + ' on ' + C.name(m.to) + ' for free: nothing defends it.');
      else if (VAL[low(captured)] > VAL[t]) r.push('It wins material: your ' + NAME[t] + ' takes a more valuable ' + NAME[low(captured)] + '.');
      else if (VAL[low(captured)] === VAL[t]) r.push('It trades your ' + NAME[t] + ' for the ' + NAME[low(captured)] + ' on ' + C.name(m.to) + '.');
      else r.push('It recaptures on ' + C.name(m.to) + ' to keep the material level.');
    }
    // pieces that were in danger before and are safe after
    var before = loose(pos, me), afterLoose = loose(after, me);
    var saved = before.filter(function (s) { return s !== m.from && afterLoose.indexOf(s) < 0 && after.b[s] === pos.b[s]; });
    if (before.indexOf(m.from) >= 0 && afterLoose.indexOf(m.to) < 0 && !captured) r.push('It moves your ' + NAME[t] + ' out of danger.');
    if (saved.length) r.push(attackersOf(after, saved[0], other(me)).length
      ? 'It protects your ' + at(pos, saved[0]) + ', which was under attack.'
      : 'It removes the threat to your ' + at(pos, saved[0]) + '.');
    if (/\+$/.test(san) && !wasCheck) r.push('It gives check, so your opponent must respond to it.');
    var th = threats(after, m.to);
    if (th.length >= 2) r.push('It attacks two pieces at once: the ' + at(after, th[0]) + ' and the ' + at(after, th[1]) + '.');
    else if (th.length === 1) r.push('It attacks the ' + at(after, th[0]) + '.');
    if (t === 'k' && Math.abs(m.to - m.from) === 2) r.push('It castles: your king is safe and your rook joins the game.');
    var backRank = me === 'w' ? 7 : 0;
    if ((t === 'n' || t === 'b') && (m.from >> 3) === backRank) r.push('It develops a piece toward the centre.');
    var file = m.to & 7, rank = 8 - (m.to >> 3);
    if (t === 'p' && (file === 3 || file === 4) && rank >= 3 && rank <= 6 && !captured) r.push('It claims space in the centre.');
    if (t === 'p' && file === 2 && !captured && (rank === 4 || rank === 5)) r.push('It fights for the centre from the side.');
    var hanging = afterLoose.filter(function (s) { return s === m.to; });
    if (hanging.length && !captured && !/\+/.test(san)) r.push('Note: the piece can be challenged on ' + C.name(m.to) + ', so keep an eye on it.');
    if (rows && rows.length > 1) {
      var best = rows[0], second = rows[1], mine = rows.filter(function (x) { return x.from === m.from && x.to === m.to; })[0];
      if (mine && mine === best) {
        var gap = best.score - second.score;
        if (gap > 150) r.push('It is the only good move here: the next best is about ' + pawns(gap) + ' pawns worse.');
        else if (gap < 25) r.push('A few moves are about equally good; this is the engine’s top choice.');
      }
      if (mine) r.push(evalWords(mine.score));
    }
    if (!r.length) r.push('A useful improving move that keeps your position solid.');
    return r;
  }

  // What does the opponent's move do (threats), and how good was it compared with their best?
  function aboutMove(pos, m, rows) {
    var after = C.apply(pos, m), r = [], me = pos.turn;
    var san = C.san(pos, m);
    if (/\+$/.test(san)) r.push('It gives check.');
    var th = threats(after, m.to);
    if (th.length) r.push('It threatens your ' + at(after, th[0]) + (th.length > 1 ? ' and your ' + at(after, th[1]) : '') + '.');
    var leftLoose = loose(after, me).filter(function (s) { return loose(pos, me).indexOf(s) < 0; });
    if (leftLoose.length) r.push('It leaves the ' + at(after, leftLoose[0]) + ' unprotected.');
    return r;
  }

  // Quality of a move relative to the best one, in pawns lost (cp).
  function grade(loss) {
    if (loss <= 30) return { rating: 'best', label: 'Best' };
    if (loss <= 80) return { rating: 'good', label: 'Good' };
    if (loss <= 180) return { rating: 'dubious', label: 'Inaccuracy' };
    return { rating: 'blunder', label: loss > 400 ? 'Blunder' : 'Mistake' };
  }

  OL.Explain = { whyMove: whyMove, aboutMove: aboutMove, grade: grade, evalWords: evalWords };
})(window.OL);
