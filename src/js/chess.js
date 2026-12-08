/* Minimal chess rules: legal moves, SAN, check/mate. Board index 0 = a8, 63 = h1.
   ponytail: promotions always become a queen — enough for opening lines; add a picker if lines ever promote. */
window.OL = window.OL || {};
(function (OL) {
  var FILES = 'abcdefgh';
  var sq = function (n) { return (8 - +n[1]) * 8 + FILES.indexOf(n[0]); };
  var name = function (i) { return FILES[i & 7] + (8 - (i >> 3)); };
  var colorOf = function (p) { return p === '.' ? null : (p === p.toUpperCase() ? 'w' : 'b'); };
  var KN = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  var DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  var ORTH = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  var ALL = DIAG.concat(ORTH);

  function start() {
    return { b: ('rnbqkbnrpppppppp' + '.'.repeat(32) + 'PPPPPPPPRNBQKBNR').split(''), turn: 'w', castle: 'KQkq', ep: -1 };
  }

  function attacked(pos, i, by) {
    var b = pos.b, r = i >> 3, c = i & 7, k, rr, cc, p;
    var at = function (rr, cc) { return rr >= 0 && rr < 8 && cc >= 0 && cc < 8 ? b[rr * 8 + cc] : null; };
    var up = by === 'w' ? 'PNBRQK' : 'pnbrqk';
    var pr = by === 'w' ? r + 1 : r - 1; // attacking pawn sits one row "behind" the square
    if (at(pr, c - 1) === up[0] || at(pr, c + 1) === up[0]) return true;
    for (k = 0; k < 8; k++) if (at(r + KN[k][0], c + KN[k][1]) === up[1]) return true;
    for (k = 0; k < 8; k++) if (at(r + ALL[k][0], c + ALL[k][1]) === up[5]) return true;
    for (k = 0; k < 8; k++) {
      var d = ALL[k], diag = k < 4;
      rr = r + d[0]; cc = c + d[1];
      while ((p = at(rr, cc)) !== null) {
        if (p !== '.') { if (p === up[4] || p === (diag ? up[2] : up[3])) return true; break; }
        rr += d[0]; cc += d[1];
      }
    }
    return false;
  }

  function kingSq(pos, color) { return pos.b.indexOf(color === 'w' ? 'K' : 'k'); }
  function inCheck(pos) { return attacked(pos, kingSq(pos, pos.turn), pos.turn === 'w' ? 'b' : 'w'); }

  function pseudo(pos) {
    var out = [], b = pos.b, me = pos.turn, them = me === 'w' ? 'b' : 'w';
    var add = function (f, t) { out.push({ from: f, to: t }); };
    for (var i = 0; i < 64; i++) {
      var p = b[i];
      if (colorOf(p) !== me) continue;
      var r = i >> 3, c = i & 7, t = p.toLowerCase(), k;
      if (t === 'p') {
        var dir = me === 'w' ? -1 : 1, r1 = r + dir;
        if (r1 >= 0 && r1 < 8 && b[r1 * 8 + c] === '.') {
          add(i, r1 * 8 + c);
          var home = me === 'w' ? 6 : 1;
          if (r === home && b[(r + 2 * dir) * 8 + c] === '.') add(i, (r + 2 * dir) * 8 + c);
        }
        [-1, 1].forEach(function (dc) {
          var cc = c + dc, to = r1 * 8 + cc;
          if (cc < 0 || cc > 7 || r1 < 0 || r1 > 7) return;
          if (colorOf(b[to]) === them || to === pos.ep) add(i, to);
        });
        continue;
      }
      var steps = t === 'n' ? KN : t === 'k' ? ALL : null;
      if (steps) {
        for (k = 0; k < 8; k++) {
          var rr = r + steps[k][0], cc = c + steps[k][1];
          if (rr < 0 || rr > 7 || cc < 0 || cc > 7) continue;
          if (colorOf(b[rr * 8 + cc]) !== me) add(i, rr * 8 + cc);
        }
      } else {
        var dirs = t === 'b' ? DIAG : t === 'r' ? ORTH : ALL;
        dirs.forEach(function (d) {
          var rr = r + d[0], cc = c + d[1];
          while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) {
            var q = b[rr * 8 + cc];
            if (colorOf(q) === me) break;
            add(i, rr * 8 + cc);
            if (q !== '.') break;
            rr += d[0]; cc += d[1];
          }
        });
      }
      if (t === 'k') {
        var e = me === 'w' ? 60 : 4, K = me === 'w' ? 'K' : 'k', Q = me === 'w' ? 'Q' : 'q';
        if (i === e && !attacked(pos, e, them)) {
          if (pos.castle.indexOf(K) >= 0 && b[e + 1] === '.' && b[e + 2] === '.' && !attacked(pos, e + 1, them) && !attacked(pos, e + 2, them)) add(e, e + 2);
          if (pos.castle.indexOf(Q) >= 0 && b[e - 1] === '.' && b[e - 2] === '.' && b[e - 3] === '.' && !attacked(pos, e - 1, them) && !attacked(pos, e - 2, them)) add(e, e - 2);
        }
      }
    }
    return out;
  }

  function apply(pos, m) {
    var b = pos.b.slice(), p = b[m.from], t = p.toLowerCase(), me = pos.turn;
    var captured = b[m.to];
    if (t === 'p' && m.to === pos.ep) { var cap = m.to + (me === 'w' ? 8 : -8); captured = b[cap]; b[cap] = '.'; }
    b[m.to] = p; b[m.from] = '.';
    if (t === 'p' && (m.to < 8 || m.to > 55)) b[m.to] = me === 'w' ? 'Q' : 'q';
    if (t === 'k' && Math.abs(m.to - m.from) === 2) {
      var rf = m.to > m.from ? m.from + 3 : m.from - 4, rt = m.to > m.from ? m.from + 1 : m.from - 1;
      b[rt] = b[rf]; b[rf] = '.';
    }
    var castle = pos.castle;
    var strip = function (chars) { chars.split('').forEach(function (ch) { castle = castle.replace(ch, ''); }); };
    if (p === 'K') strip('KQ'); if (p === 'k') strip('kq');
    [[63, 'K'], [56, 'Q'], [7, 'k'], [0, 'q']].forEach(function (x) { if (m.from === x[0] || m.to === x[0]) strip(x[1]); });
    var ep = t === 'p' && Math.abs(m.to - m.from) === 16 ? (m.from + m.to) / 2 : -1;
    return { b: b, turn: me === 'w' ? 'b' : 'w', castle: castle, ep: ep, captured: captured !== '.' ? captured : null };
  }

  function legal(pos) {
    return pseudo(pos).filter(function (m) {
      var n = apply(pos, m);
      return !attacked(n, kingSq(n, pos.turn), n.turn);
    });
  }

  function san(pos, m) {
    var p = pos.b[m.from], t = p.toLowerCase(), s;
    var capture = pos.b[m.to] !== '.' || (t === 'p' && m.to === pos.ep);
    if (t === 'k' && Math.abs(m.to - m.from) === 2) s = m.to > m.from ? 'O-O' : 'O-O-O';
    else if (t === 'p') s = (capture ? FILES[m.from & 7] + 'x' : '') + name(m.to) + (m.to < 8 || m.to > 55 ? '=Q' : '');
    else {
      var rivals = legal(pos).filter(function (o) { return o.to === m.to && o.from !== m.from && pos.b[o.from] === p; });
      var dis = '';
      if (rivals.length) {
        var sameFile = rivals.some(function (o) { return (o.from & 7) === (m.from & 7); });
        var sameRank = rivals.some(function (o) { return (o.from >> 3) === (m.from >> 3); });
        dis = !sameFile ? FILES[m.from & 7] : !sameRank ? name(m.from)[1] : name(m.from);
      }
      s = t.toUpperCase() + dis + (capture ? 'x' : '') + name(m.to);
    }
    var n = apply(pos, m);
    if (inCheck(n)) s += legal(n).length ? '+' : '#';
    return s;
  }

  function perft(pos, d) {
    if (!d) return 1;
    return legal(pos).reduce(function (sum, m) { return sum + perft(apply(pos, m), d - 1); }, 0);
  }

  OL.Chess = { attacked: attacked, start: start, sq: sq, name: name, colorOf: colorOf, legal: legal, apply: apply, san: san, inCheck: inCheck, kingSq: kingSq, perft: perft };
})(window.OL);
