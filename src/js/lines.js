/* More lines for the deep repertoires (Modern, King's Indian, Ruy Lopez). Same format as openings.js;
   each list is appended to the opening with that id. Run `node tests/run.js` after editing. */
window.OL = window.OL || {};
(function (OL) {
  var MORE = {
    petrov: [
      // ---------- Main line, White's 8th-move choices ----------
      { name: "Main line: 8.Re1", after: "e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5 Bd3 Nc6 O-O Be7", moves: [
        ["Re1", "good", "White puts a rook on the e-file to put pressure on your e4 knight."],
        ["Bg4", "best", "Pin the f3 knight. It no longer guards d4, and your e4 knight stays strong."],
        ["c3", "best", "White props up d4 so the pin does not cost a pawn."],
        ["f5", "best", "Back up the e4 knight with a pawn. It is now a rock in the centre that White can hardly move."],
        ["Nbd2", "best", "White challenges the e4 knight."],
        ["O-O", "best", "Castle first. Your king is safe and the f-rook stands behind the f5 pawn."],
        ["Qb3", "best", "White attacks b7 and pins your d5 pawn against the king on g8."],
        ["Kh8", "best", "Step off the a2-g8 diagonal. Now d5 is no longer pinned and b7 is not a real threat, because Qxb7 lets your rook or knight trap the queen."]
      ] },
      { name: "Main line: 9.cxd5", after: "e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5 Bd3 Nc6 O-O Be7 c4 Nb4", moves: [
        ["cxd5", "good", "White takes on d5 instead of moving the bishop."],
        ["Nxd3", "best", "Take the bishop pair: White's light-squared bishop is gone."],
        ["Qxd3", "best", "White recaptures."],
        ["Qxd5", "best", "Win the pawn back. Your queen is safe in the centre because the e4 knight shields it."],
        ["Re1", "best", "White pins your e4 knight against the e7 bishop and the king behind it."],
        ["Bf5", "best", "Defend the knight with the bishop. Next you castle and the position is fully equal."]
      ] },
      { name: "Main line: 8.Nc3", after: "e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5 Bd3 Nc6 O-O Be7", moves: [
        ["Nc3", "good", "White challenges your e4 knight at once."],
        ["Nxc3", "best", "Trade. White's pawns get doubled after bxc3."],
        ["bxc3", "best", "White recaptures towards the centre."],
        ["Bg4", "best", "Pin the f3 knight and develop with pressure on d4."],
        ["Rb1", "best", "White's rook attacks b7 on the open b-file."],
        ["Rb8", "best", "Guard b7 calmly. Next you castle with a solid position; Stockfish gives White only a small edge, as usual in the Petrov."],
        ["Re1", "best", "White puts the other rook on the e-file."],
        ["O-O", "best", "Castle. Your king is safe and your pieces are well placed."]
      ] },
      // ---------- 5th-move alternatives after 3.Nxe5 d6 4.Nf3 Nxe4 ----------
      { name: "5.Nc3: the modern main line", after: "e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4", moves: [
        ["Nc3", "good", "White offers a trade of knights to double your pawns or gain time."],
        ["Nxc3", "best", "Take. Your knight was attacked, and trading is the simplest answer."],
        ["dxc3", "best", "White recaptures away from the centre to free the c1 bishop and castle queenside quickly."],
        ["Be7", "best", "Develop and prepare to castle. The bishop also covers g5 against Bg5."],
        ["Be3", "best", "White develops and plans Qd2 and O-O-O."],
        ["Nc6", "best", "Develop the knight. It can jump to e5 to trade off White's f3 knight."],
        ["Qd2", "best", "White connects for queenside castling."],
        ["Be6", "best", "Develop the last minor piece. You are ready to castle on either side."],
        ["O-O-O", "best", "White castles queenside, planning a kingside pawn storm."],
        ["Qd7", "best", "Connect your rooks and keep the option of castling queenside too, so White's attack has no target."]
      ] },
      { name: "5.c4", after: "e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4", moves: [
        ["c4", "good", "White grabs space and stops …d5."],
        ["Nc6", "best", "Develop. If White plays d4, your knight presses it at once."],
        ["Nc3", "best", "White challenges your knight."],
        ["Nxc3", "best", "Trade the knights."],
        ["dxc3", "best", "White recaptures to open lines for the bishop."],
        ["Be7", "best", "Develop and prepare to castle."],
        ["Be3", "best", "White develops."],
        ["O-O", "best", "Castle. Your king is safe before White can attack."],
        ["Qd2", "best", "White prepares to castle queenside."],
        ["Be6", "best", "Develop and hit the c4 pawn. Your position is solid and equal."]
      ] },
      { name: "5.Qe2: the queen trade", after: "e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4", moves: [
        ["Qe2", "good", "White pins your knight to the e-file and hopes for a quick draw."],
        ["Qe7", "best", "Block the pin with your own queen. Do not move the knight away, or Qe2 wins material."],
        ["d3", "best", "White attacks the knight."],
        ["Nf6", "best", "Retreat to f6, where the knight is safe and guards your king."],
        ["Bg5", "best", "White pins the knight and puts pressure on your queen."],
        ["Qxe2+", "best", "Trade queens. In the endgame the pin no longer matters."],
        ["Bxe2", "best", "White recaptures."],
        ["Be7", "best", "Develop and break the pin. The endgame is completely equal."],
        ["Nc3", "best", "White develops."],
        ["c6", "best", "Take away b5 and d5 from White's knight."],
        ["O-O-O", "best", "White castles to bring the rook to the centre."],
        ["Na6", "best", "The knight heads for c7, where it guards d5 and e6. Your structure is rock-solid."]
      ] },
      { name: "5.d3", after: "e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4", moves: [
        ["d3", "good", "White kicks the knight at once."],
        ["Nf6", "best", "Retreat to the safe f6 square."],
        ["d4", "best", "White takes the centre after all."],
        ["d5", "best", "Take your share of the centre too. The position is symmetrical and equal."],
        ["Bd3", "best", "White develops."],
        ["Be7", "best", "Develop and get ready to castle."],
        ["O-O", "best", "White castles."],
        ["O-O", "best", "Castle. Next …Bg4 or …c5 gives you active play."]
      ] },
      { name: "5.Bd3", after: "e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4", moves: [
        ["Bd3", "good", "White develops with an attack on your knight."],
        ["d5", "best", "Support the knight with a pawn, just like in the main line."],
        ["O-O", "best", "White castles."],
        ["Bd6", "best", "Develop actively. The bishop eyes h2 and White's kingside."],
        ["c4", "best", "White strikes at d5."],
        ["O-O", "best", "Castle first. Stockfish rates the position close to equal. Avoid 7…c6 8.Nc3 Nxc3? because 9.dxc3! frees White's c1 bishop and opens the d-file against d5, and Stockfish then gives White a clear edge."]
      ] },
      // ---------- 4th-move alternatives after 3.Nxe5 d6 ----------
      { name: "Cochrane Gambit: 4.Nxf7", after: "e4 e5 Nf3 Nf6 Nxe5 d6", moves: [
        ["Nxf7", "gambit", "White gives up the knight to expose your king."],
        ["Kxf7", "best", "Take the knight. You are a piece up; now just keep your king safe."],
        ["d4", "best", "White grabs the centre to open lines against your king."],
        ["c5", "best", "Hit d4 at once. Opening the position helps the side with more pieces: you."],
        ["dxc5", "best", "White opens the d-file."],
        ["d5", "best", "Grab the centre and open lines for your pieces. Stockfish's choice: about +1.9 for you, much more than 6…Nc6."],
        ["e5", "best", "White kicks your f6 knight."],
        ["Ne4", "best", "Jump to the strong e4 square instead of retreating."],
        ["Nd2", "best", "White challenges the knight."],
        ["Nxd2", "best", "Trade it off. Fewer White attackers means a safer king for you."],
        ["Bxd2", "best", "White recaptures."],
        ["Bxc5", "best", "Win the pawn back and develop. You are a piece up for a pawn with an easy game: Stockfish about +1.7. Next …Nc6 and …Kg8 or …Rf8."]
      ] },
      { name: "Cochrane Gambit: 5.Nc3", after: "e4 e5 Nf3 Nf6 Nxe5 d6 Nxf7 Kxf7", moves: [
        ["Nc3", "good", "White develops quickly and plans Bc4+ and d4."],
        ["c5", "best", "Stop d4 and keep the centre closed while you sort out your king."],
        ["Bc4+", "best", "White checks."],
        ["Be6", "best", "Block and develop."],
        ["Bxe6+", "best", "White trades."],
        ["Kxe6", "best", "Recapture."],
        ["d4", "best", "White strikes the centre."],
        ["Kf7", "best", "Bring the king back to safety. You are a piece up for two pawns and should win with careful play."]
      ] },
      { name: "4.Nc4", after: "e4 e5 Nf3 Nf6 Nxe5 d6", moves: [
        ["Nc4", "good", "An unusual retreat."],
        ["Nxe4", "best", "Take the pawn back. Material is level."],
        ["Nc3", "best", "White challenges your knight."],
        ["Nxc3", "best", "Trade the knights."],
        ["dxc3", "best", "White recaptures."],
        ["Be7", "best", "Develop and prepare to castle. Your position is easy to play."]
      ] },
      { name: "4.Nc4: 5.Qe2", after: "e4 e5 Nf3 Nf6 Nxe5 d6 Nc4 Nxe4", moves: [
        ["Qe2", "good", "White pins your knight on the e-file."],
        ["Qe7", "best", "Block the pin with your queen, as always in the Petrov."],
        ["Ne3", "best", "White stops …d5 and blocks the e-file."],
        ["Nf6", "best", "Retreat to safety. You have an easy, equal game."]
      ] },
      { name: "4.Nd3", after: "e4 e5 Nf3 Nf6 Nxe5 d6", moves: [
        ["Nd3", "good", "The knight retreats to d3, blocking White's own d-pawn."],
        ["Nxe4", "best", "Take the pawn back."],
        ["Qe2", "best", "White pins your knight."],
        ["Qe7", "best", "Unpin with your queen. The knight cannot be won."],
        ["Nf4", "best", "White's knight finds a better square."],
        ["Nf6", "best", "Retreat. You have the easier game because White's pieces are clumsy."]
      ] },
      // ---------- 3.d4 ----------
      { name: "3.d4: 4.Bd3", after: "e4 e5 Nf3 Nf6", moves: [
        ["d4", "good", "The Steinitz Attack: White opens the centre at once."],
        ["Nxe4", "best", "Take e4. Your e5 pawn is attacked, but you hit back with …d5."],
        ["Bd3", "best", "White attacks your knight."],
        ["d5", "best", "Support the knight with a pawn."],
        ["Nxe5", "best", "White takes on e5."],
        ["Nd7", "best", "Challenge White's strong e5 knight."],
        ["Nxd7", "best", "White trades."],
        ["Bxd7", "best", "Recapture and develop the bishop."],
        ["O-O", "best", "White castles."],
        ["Bd6", "best", "Develop actively, aiming at White's kingside."],
        ["c4", "best", "White strikes at d5."],
        ["c6", "best", "Hold d5 with a pawn."],
        ["Nc3", "best", "White challenges your knight."],
        ["Nxc3", "best", "Trade."],
        ["bxc3", "best", "White recaptures."],
        ["dxc4", "best", "Take on c4 to give your pieces more room."],
        ["Bxc4", "best", "White recaptures."],
        ["O-O", "best", "Castle. The position is equal, and you have no weaknesses."]
      ] },
      { name: "3.d4: 4.dxe5", after: "e4 e5 Nf3 Nf6 d4 Nxe4", moves: [
        ["dxe5", "good", "White takes the e5 pawn."],
        ["d5", "best", "Support the e4 knight. Your knight is strong and White's e5 pawn may become a target."],
        ["Nbd2", "best", "White challenges your knight."],
        ["Nxd2", "best", "Trade the knights."],
        ["Bxd2", "best", "White recaptures."],
        ["Be7", "best", "Develop and prepare to castle."],
        ["Bd3", "best", "White develops."],
        ["Nc6", "best", "Develop and attack the e5 pawn."],
        ["O-O", "best", "White castles."],
        ["Bg4", "best", "Pin the knight that defends e5. White must be careful with that pawn."]
      ] },
      { name: "3.d4: 4.Nxe5", after: "e4 e5 Nf3 Nf6 d4 Nxe4", moves: [
        ["Nxe5", "good", "White takes on e5 with the knight."],
        ["d5", "best", "Support your e4 knight. Your position mirrors White's."],
        ["Bd3", "best", "White attacks the knight."],
        ["Nd7", "best", "Challenge the e5 knight."],
        ["Nxd7", "best", "White trades."],
        ["Bxd7", "best", "Recapture and develop."],
        ["O-O", "best", "White castles."],
        ["Bd6", "best", "Develop actively."],
        ["c4", "best", "White hits d5."],
        ["c6", "best", "Hold d5. The position is equal and solid."]
      ] },
      // ---------- 3.Nc3: Four Knights ----------
      { name: "3.Nc3: Four Knights, 4.d4", after: "e4 e5 Nf3 Nf6", moves: [
        ["Nc3", "good", "White develops and defends e4. The game becomes a Four Knights."],
        ["Nc6", "best", "Develop and defend e5."],
        ["d4", "best", "The Scotch Four Knights: White opens the centre."],
        ["exd4", "best", "Take the pawn."],
        ["Nxd4", "best", "White recaptures."],
        ["Bb4", "best", "Pin the c3 knight. Now e4 is attacked twice."],
        ["Nxc6", "best", "White trades on c6."],
        ["bxc6", "best", "Take towards the centre. The b-file opens for your rook."],
        ["Bd3", "best", "White defends e4."],
        ["d5", "best", "Hit the centre. Your pawns on c6 and d5 are strong."],
        ["exd5", "best", "White takes."],
        ["cxd5", "best", "Recapture with a fine pawn centre."],
        ["O-O", "best", "White castles."],
        ["O-O", "best", "Castle."],
        ["Bg5", "best", "White pins your f6 knight."],
        ["c6", "best", "Solidify d5. Your centre is strong and the position is equal."]
      ] },
      { name: "Four Knights: 4.Bb5", after: "e4 e5 Nf3 Nf6 Nc3 Nc6", moves: [
        ["Bb5", "good", "The Spanish Four Knights: the bishop pins your c6 knight."],
        ["Bb4", "best", "Copy the idea: pin White's c3 knight."],
        ["O-O", "best", "White castles."],
        ["O-O", "best", "Castle too."],
        ["d3", "best", "White supports e4."],
        ["d6", "best", "Support e5."],
        ["Bg5", "best", "White pins your f6 knight."],
        ["Bxc3", "best", "Take the knight first, so White's pawns are doubled."],
        ["bxc3", "best", "White recaptures."],
        ["Qe7", "best", "Unpin, and prepare …Nd8-e6 to kick the g5 bishop."],
        ["Re1", "best", "White prepares d4."],
        ["Nd8", "best", "The famous Metger manoeuvre: the knight heads for e6."],
        ["d4", "best", "White opens the centre."],
        ["Ne6", "best", "Kick the bishop and fight for d4 and f4. The position is balanced."]
      ] },
      { name: "Four Knights: 4.Bc4", after: "e4 e5 Nf3 Nf6 Nc3 Nc6", moves: [
        ["Bc4", "good", "The bishop aims at f7."],
        ["Nxe4", "best", "The fork trick: take e4, because …d5 wins the piece back with a fork."],
        ["Nxe4", "best", "White takes the knight."],
        ["d5", "best", "The fork: the pawn hits the bishop on c4 and the knight on e4."],
        ["Bd3", "best", "White saves the bishop."],
        ["dxe4", "best", "Win the piece back. Material is level."],
        ["Bxe4", "best", "White recaptures."],
        ["Bd6", "best", "Develop and defend e5. You have a good centre and an easy game."],
        ["O-O", "best", "White castles."],
        ["O-O", "best", "Castle. Equal, with free and easy piece play."]
      ] },
      { name: "Four Knights: 4.g3", after: "e4 e5 Nf3 Nf6 Nc3 Nc6", moves: [
        ["g3", "good", "White plans to put the bishop on g2."],
        ["d5", "best", "Hit the centre before White finishes developing."],
        ["exd5", "best", "White takes."],
        ["Nxd5", "best", "Recapture with a central knight."],
        ["Bg2", "best", "White develops."],
        ["Nxc3", "best", "Trade so the g2 bishop has less to bite on."],
        ["bxc3", "best", "White recaptures."],
        ["Bd6", "best", "Develop and protect e5."],
        ["O-O", "best", "White castles."],
        ["O-O", "best", "Castle. You have a nice centre and an equal game."]
      ] },
      { name: "Four Knights: 4.a3", after: "e4 e5 Nf3 Nf6 Nc3 Nc6", moves: [
        ["a3", "good", "White stops …Bb4 before doing anything else."],
        ["d5", "best", "Use the time to strike the centre."],
        ["exd5", "best", "White takes."],
        ["Nxd5", "best", "Recapture with the knight."],
        ["Bb5", "best", "White pins your c6 knight and attacks e5."],
        ["Nxc3", "best", "Trade the knights first."],
        ["bxc3", "best", "White recaptures."],
        ["Bd6", "best", "Defend e5. Next you castle with an easy game."]
      ] },
      { name: "Halloween Gambit: 4.Nxe5", after: "e4 e5 Nf3 Nf6 Nc3 Nc6", moves: [
        ["Nxe5", "gambit", "The Halloween Gambit: White gives a knight for two central pawns and quick space."],
        ["Nxe5", "best", "Take the knight. You are a piece up; now stay calm against the pawn storm."],
        ["d4", "best", "White kicks your knight and builds a big centre."],
        ["Ng6", "best", "Retreat to g6, where the knight guards e7 and e5 and can't be chased far."],
        ["e5", "best", "White kicks your other knight."],
        ["Ng8", "best", "Go back home. It looks passive, but you are a whole piece up and White's pawns will become targets."],
        ["Bc4", "best", "White develops and eyes f7."],
        ["d5", "best", "Give a pawn back to open lines: your pieces come out fast and the extra piece starts to count. Stockfish: about +1.9 for you, clearly better than 7…d6."],
        ["Bxd5", "best", "White takes the pawn."],
        ["N8e7", "best", "Develop with tempo: the knight hits the d5 bishop."],
        ["Bg5", "best", "White pins the knight."],
        ["c6", "best", "Kick the bishop away. You are a piece for two pawns up and will finish developing with …Qb6 or …h6. Stockfish: about +2."]
      ] },
      // ---------- 3.Bc4 ----------
      { name: "3.Bc4: 4.Nc3", after: "e4 e5 Nf3 Nf6", moves: [
        ["Bc4", "good", "White ignores e4 and develops towards f7."],
        ["Nxe4", "best", "Take the free pawn. White's tricks do not work."],
        ["Nc3", "best", "White challenges your knight."],
        ["Nxc3", "best", "Trade."],
        ["dxc3", "best", "White recaptures to open lines."],
        ["f6", "best", "Protect e5 with a pawn. White's knight cannot use g5, and you stay a pawn up."],
        ["O-O", "best", "White castles."],
        ["Qe7", "best", "Block the e-file and prepare …d6. You keep the extra pawn with a solid position."]
      ] },
      { name: "3.Bc4: 4.d3", after: "e4 e5 Nf3 Nf6 Bc4 Nxe4", moves: [
        ["d3", "good", "White kicks the knight."],
        ["Nf6", "best", "Retreat to f6. You are still a pawn up for now."],
        ["Nxe5", "best", "White wins the pawn back."],
        ["d5", "best", "Hit the bishop and grab the centre."],
        ["Bb3", "best", "The bishop retreats."],
        ["Bd6", "best", "Develop and challenge the e5 knight."],
        ["d4", "best", "White supports the knight."],
        ["O-O", "best", "Castle."],
        ["O-O", "best", "White castles."],
        ["c5", "best", "Strike at d4. Your pieces are more active."]
      ] },
      { name: "Punish 4.Bxf7+", after: "e4 e5 Nf3 Nf6 Bc4 Nxe4", moves: [
        ["Bxf7+", "dubious", "White sacrifices the bishop to drag your king out."],
        ["Kxf7", "best", "Take it. The attack is not strong enough."],
        ["Nxe5+", "best", "White checks and wins a pawn back."],
        ["Kg8", "best", "Hide the king on g8. Your pieces will soon defend it."],
        ["Qh5", "best", "White threatens Qf7 mate."],
        ["Qe7", "best", "Guard f7 with the queen, which also hits the e5 knight. White has no attack left and you are a piece up: Stockfish about +6.5."]
      ] },
      { name: "Punish 4.Bxf7+: 6…g6", after: "e4 e5 Nf3 Nf6 Bc4 Nxe4 Bxf7+ Kxf7 Nxe5+ Kg8 Qh5", moves: [
        ["g6", "good", "Block the queen and stop the mate. It also wins, but 6…Qe7 is simpler."],
        ["Nxg6", "dubious", "White sacrifices again: if you take at once, Qxg6+ and Qxe4 win the knight back. (7.Qf3 would hold out longer.)"],
        ["Nf6", "best", "First move the knight away with tempo on the queen. Only then take on g6."],
        ["Qg5", "best", "The queen keeps hitting g6."],
        ["hxg6", "best", "Now take. Your knight is safe on f6, so White can't win it back."],
        ["Qxg6+", "best", "White checks."],
        ["Bg7", "best", "Block the check. You are two pieces up, and White's attack is over."]
      ] },
      // ---------- Quiet third moves ----------
      { name: "3.d3", after: "e4 e5 Nf3 Nf6", moves: [
        ["d3", "good", "A quiet move. White defends e4 with a pawn."],
        ["Nc6", "best", "Develop and defend e5."],
        ["c3", "best", "White plans d4 or Nbd2."],
        ["d5", "best", "Take the centre while White is passive."],
        ["Nbd2", "best", "White defends e4."],
        ["Bc5", "best", "Develop actively, aiming at f2."],
        ["Be2", "best", "White develops."],
        ["O-O", "best", "Castle. You have the more active position."]
      ] },
      { name: "3.Qe2", after: "e4 e5 Nf3 Nf6", moves: [
        ["Qe2", "good", "White defends e4 with the queen, which blocks the f1 bishop."],
        ["Nc6", "best", "Develop and defend e5."],
        ["c3", "best", "White prepares d4."],
        ["d5", "best", "Strike the centre. White's queen on e2 is in the way."],
        ["d3", "best", "White defends e4."],
        ["Be7", "best", "Develop and get ready to castle."],
        ["Nbd2", "best", "White develops."],
        ["O-O", "best", "Castle. You are ahead in development."]
      ] },
      { name: "3.Be2", after: "e4 e5 Nf3 Nf6", moves: [
        ["Be2", "good", "White leaves e4 hanging."],
        ["Nxe4", "best", "Take the pawn."],
        ["O-O", "best", "White castles, hoping for quick development."],
        ["d5", "best", "Support the knight."],
        ["d3", "best", "White attacks the knight."],
        ["Nf6", "best", "Retreat."],
        ["Nxe5", "best", "White wins the pawn back."],
        ["Bd6", "best", "Develop and challenge the e5 knight."],
        ["d4", "best", "White supports the knight."],
        ["O-O", "best", "Castle. You have a strong centre and an easy game."]
      ] },
      // ---------- White avoids 2.Nf3 ----------
      { name: "Vienna: 2.Nc3 Nf6 3.f4", after: "e4 e5", moves: [
        ["Nc3", "good", "The Vienna: White develops the queen's knight first."],
        ["Nf6", "best", "Develop and attack e4, the same idea as the Petrov."],
        ["f4", "best", "The Vienna Gambit: White attacks e5 with a pawn."],
        ["d5", "best", "Strike the centre at once. This is the best answer to an early f4."],
        ["fxe5", "best", "White takes on e5."],
        ["Nxe4", "best", "Take e4 with a strong central knight."],
        ["Nf3", "best", "White develops."],
        ["Be7", "best", "Develop and prepare to castle."],
        ["d4", "best", "White builds a centre."],
        ["O-O", "best", "Castle."],
        ["Bd3", "best", "White attacks your knight."],
        ["f5", "best", "Support the knight with a pawn. It cannot be moved now."]
      ] },
      { name: "Vienna: 3.Bc4", after: "e4 e5 Nc3 Nf6", moves: [
        ["Bc4", "good", "White aims at f7."],
        ["Nc6", "best", "Develop and defend e5."],
        ["d3", "best", "White supports e4."],
        ["Bc5", "best", "Develop actively, aiming at f2."],
        ["Nf3", "best", "White develops."],
        ["d6", "best", "Support e5."],
        ["O-O", "best", "White castles."],
        ["O-O", "best", "Castle. A calm, equal position."]
      ] },
      { name: "Vienna: 3.Nf3", after: "e4 e5 Nc3 Nf6", moves: [
        ["Nf3", "good", "This is the Four Knights by a different move order."],
        ["Nc6", "best", "Develop."],
        ["d4", "best", "White opens the centre."],
        ["exd4", "best", "Take."],
        ["Nxd4", "best", "White recaptures."],
        ["Bb4", "best", "Pin and attack e4, as in the Four Knights."],
        ["Nxc6", "best", "White trades."],
        ["bxc6", "best", "Recapture towards the centre."],
        ["Bd3", "best", "White defends e4."],
        ["d5", "best", "Strike the centre. Equal and active."]
      ] },
      { name: "Vienna: 3.g3", after: "e4 e5 Nc3 Nf6", moves: [
        ["g3", "good", "White plans a fianchetto."],
        ["d5", "best", "Strike the centre before the bishop gets to g2."],
        ["exd5", "best", "White takes."],
        ["Nxd5", "best", "Recapture with the knight."],
        ["Bg2", "best", "White develops."],
        ["Nxc3", "best", "Trade."],
        ["bxc3", "best", "White recaptures."],
        ["Bd6", "best", "Develop and protect e5."],
        ["Nf3", "best", "White develops."],
        ["O-O", "best", "Castle. You have a nice centre."]
      ] },
      { name: "Bishop's Opening: 2.Bc4", after: "e4 e5", moves: [
        ["Bc4", "good", "The Bishop's Opening: the bishop aims at f7."],
        ["Nf6", "best", "Develop and attack e4."],
        ["d3", "best", "White defends e4."],
        ["c6", "best", "Prepare …d5 to take the centre and blunt the bishop."],
        ["Nf3", "best", "White develops."],
        ["d5", "best", "Take the centre."],
        ["Bb3", "best", "The bishop retreats."],
        ["Bd6", "best", "Develop and protect e5."],
        ["Nc3", "best", "White adds pressure to d5."],
        ["dxe4", "best", "Release the tension."],
        ["Ng5", "best", "White attacks f7 and e4."],
        ["O-O", "best", "Castle. f7 is protected by the rook."],
        ["Ngxe4", "best", "White wins the pawn back."],
        ["Nxe4", "best", "Trade."],
        ["Nxe4", "best", "White recaptures."],
        ["Bf5", "best", "Develop with an attack on the e4 knight. Equal and active."]
      ] },
      { name: "Bishop's Opening: 3.d4", after: "e4 e5 Bc4 Nf6", moves: [
        ["d4", "good", "White opens the centre."],
        ["exd4", "best", "Take the pawn."],
        ["Nf3", "best", "White develops and attacks d4."],
        ["d5", "good", "Hit back in the centre. Stockfish rates 4…Nxe4 (taking the pawn) a little higher, but 4…d5 is simpler and keeps the game close to equal."],
        ["exd5", "best", "White takes."],
        ["Bb4+", "best", "Develop with check."],
        ["c3", "best", "White blocks the check."],
        ["Qe7+", "best", "Check on the e-file. White's king is stuck in the centre."],
        ["Be2", "best", "White blocks the check."],
        ["dxc3", "best", "Take another pawn. You are a pawn up with active pieces."]
      ] },
      { name: "Centre Game: 2.d4", after: "e4 e5", moves: [
        ["d4", "good", "The Centre Game: White opens the centre at once."],
        ["exd4", "best", "Take the pawn."],
        ["Qxd4", "best", "White recaptures with the queen, which comes out early."],
        ["Nc6", "best", "Develop with tempo on the queen."],
        ["Qe3", "best", "The queen retreats."],
        ["Nf6", "best", "Develop and attack e4."],
        ["Nc3", "best", "White defends e4."],
        ["Bb4", "best", "Pin the knight so e4 is attacked twice."],
        ["Bd2", "best", "White unpins."],
        ["O-O", "best", "Castle."],
        ["O-O-O", "best", "White castles queenside."],
        ["Re8", "best", "Put pressure on e4 and White's queen on the e-file. You are ahead in development."]
      ] },
      { name: "Danish Gambit: 3.c3", after: "e4 e5 d4 exd4", moves: [
        ["c3", "gambit", "The Danish Gambit: White offers pawns for fast development."],
        ["d5", "best", "Decline sensibly. Strike back in the centre instead of grabbing pawns."],
        ["exd5", "best", "White takes."],
        ["Qxd5", "best", "Recapture with the queen. It is safe in the centre."],
        ["cxd4", "best", "White wins the pawn back."],
        ["Nc6", "best", "Develop with pressure on d4."],
        ["Nf3", "best", "White defends d4."],
        ["Bg4", "best", "Pin the knight that defends d4."],
        ["Be2", "best", "White breaks the pin."],
        ["Bb4+", "best", "Develop with check. You have easy, active play."]
      ] },
      { name: "King's Gambit: 2.f4", after: "e4 e5", moves: [
        ["f4", "gambit", "The King's Gambit: White offers a pawn to open the f-file."],
        ["d5", "best", "The Falkbeer idea: hit the centre first."],
        ["exd5", "best", "White takes."],
        ["exf4", "best", "Now take the f4 pawn. White's kingside is weakened."],
        ["Nf3", "best", "White develops and stops …Qh4+."],
        ["Nf6", "best", "Develop and attack d5."],
        ["Bc4", "best", "White defends d5."],
        ["Nxd5", "best", "Take back the pawn. The knight is safe and strong."],
        ["O-O", "best", "White castles."],
        ["Be7", "best", "Develop and prepare to castle. You are a pawn up for now."]
      ] },
      { name: "Early queen: 2.Qh5", after: "e4 e5", moves: [
        ["Qh5", "dubious", "White brings the queen out early and attacks e5 and f7."],
        ["Nc6", "best", "Defend e5 and develop."],
        ["Bc4", "best", "White threatens Qxf7 mate."],
        ["g6", "best", "Kick the queen and block the attack on f7."],
        ["Qf3", "best", "White threatens mate on f7 again."],
        ["Nf6", "best", "Block the f-file. The mate is stopped, and you develop."],
        ["Ne2", "best", "White develops."],
        ["Bg7", "best", "Fianchetto and get ready to castle."],
        ["Nbc3", "best", "White develops."],
        ["d6", "best", "Solid. You are ahead in development, and White's queen is in the way of its own knights."]
      ] },
      { name: "3.d4: 5.dxe5", after: "e4 e5 Nf3 Nf6 d4 Nxe4 Bd3 d5", moves: [
        ["dxe5", "good", "White takes on e5 with the pawn instead of the knight."],
        ["Nc5", "best", "Stockfish's choice: the knight steps back to c5 and offers to trade White's strong d3 bishop."],
        ["Be2", "best", "White keeps the bishop."],
        ["Be7", "best", "Develop and get ready to castle. Next …O-O and …c6 or …Nc6. Stockfish: about equal."]
      ] },
    ],
    modern: [
      { name: "…a6: 6.Bd3", after: "e4 g6 d4 Bg7 Nc3 d6 Be3 a6 Qd2 b5", moves: [
        ["Bd3", "good", "White develops and guards e4."],
        ["Nd7", "best", "Flexible: the knight supports …c5 or …e5 and keeps the g7 bishop's line open."],
        ["Nf3", "best", "White develops."],
        ["Bb7", "best", "Put the bishop on the long diagonal: it presses e4 together with the g7 bishop."],
        ["O-O", "best", "White castles."],
        ["c5", "best", "Strike d4. With bishops on b7 and g7 you fight for the centre from both sides."]
      ] },
      { name: "Against 4.Nf3 (Classical)", after: "e4 g6 d4 Bg7 Nc3 d6", moves: [
        ["Nf3", "good", "Quiet development: the knight guards d4 and e5."],
        ["Nf6", "best", "Develop and hit e4. The game turns into a Pirc, which suits the g7 bishop."],
        ["Be2", "best", "White develops calmly."],
        ["O-O", "best", "King safe first."],
        ["O-O", "best", "White castles too."],
        ["c6", "best", "Prepare …b5 or …Nbd7 and …e5. A solid, flexible setup."]
      ] },
      { name: "Against 4.Bc4", after: "e4 g6 d4 Bg7 Nc3 d6", moves: [
        ["Bc4", "good", "The bishop aims at f7."],
        ["c6", "best", "Prepare …b5 to chase the bishop, and …d5 to blunt it."],
        ["Qf3", "good", "White threatens Qxf7 mate."],
        ["e6", "best", "Block the bishop's line to f7. The mate threat is gone and White's queen is not well placed."],
        ["Nge2", "best", "White develops."],
        ["b5", "best", "Chase the bishop and gain queenside space."],
        ["Bb3", "best", "The bishop retreats."],
        ["a5", "best", "Threaten …a4 to push the bishop off its diagonal for good."]
      ] },
      { name: "Against 4.Bg5", after: "e4 g6 d4 Bg7 Nc3 d6", moves: [
        ["Bg5", "good", "The bishop hits e7 and makes …Nf6 awkward."],
        ["c6", "best", "Calm: prepare …b5 and …Qb6 to hit b2 and d4."],
        ["Qd2", "best", "White connects queen and bishop, maybe for Bh6."],
        ["b5", "best", "Gain queenside space. Plan: …Nd7, …Bb7 and …c5."]
      ] },
      { name: "Against 4.g3", after: "e4 g6 d4 Bg7 Nc3 d6", moves: [
        ["g3", "good", "White fianchettoes too."],
        ["Nf6", "best", "Develop and hit e4."],
        ["Bg2", "best", "White guards e4 with the bishop."],
        ["O-O", "best", "Castle first."],
        ["Nge2", "best", "White develops."],
        ["e5", "best", "Strike the centre with a pawn. Your g7 bishop gets more scope when d4 changes."]
      ] },
      { name: "Against 3.Nf3", after: "e4 g6 d4 Bg7", moves: [
        ["Nf3", "good", "White develops before Nc3."],
        ["d6", "best", "Control e5."],
        ["Be2", "best", "Calm development."],
        ["Nf6", "best", "Hit e4."],
        ["Nc3", "best", "White guards e4."],
        ["O-O", "best", "Castle. This is the same position as the Classical: you already know the plan."]
      ] },
      { name: "Against 3.c4", after: "e4 g6 d4 Bg7", moves: [
        ["c4", "good", "White grabs a big centre with c4, d4 and e4."],
        ["d6", "best", "Control e5."],
        ["Nc3", "best", "White guards e4."],
        ["Nc6", "best", "Hit d4 at once."],
        ["Be3", "best", "White guards d4."],
        ["e5", "best", "Challenge the centre with a pawn."],
        ["d5", "best", "White gains space with tempo on your knight."],
        ["Nce7", "best", "The knight reroutes. Plan …f5, just like a King's Indian."]
      ] },
      { name: "Against 3.c3", after: "e4 g6 d4 Bg7", moves: [
        ["c3", "good", "White wants a solid pawn triangle."],
        ["d6", "best", "Control e5."],
        ["f4", "good", "White grabs more space."],
        ["Nf6", "best", "Hit e4."],
        ["Bd3", "best", "White guards e4."],
        ["O-O", "best", "Castle."],
        ["Nf3", "best", "White develops."],
        ["c5", "best", "Hit d4: White's big centre needs constant support."]
      ] },
      { name: "Early queen: 3.Bc4 and Qf3", after: "e4 g6 d4 Bg7", moves: [
        ["Bc4", "good", "The bishop aims at f7."],
        ["d6", "best", "Control e5."],
        ["Qf3", "dubious", "White threatens Qxf7 mate."],
        ["e6", "best", "Block the bishop's line to f7. Now White's queen is just in the way."],
        ["Ne2", "best", "White develops."],
        ["Nc6", "best", "Hit d4 twice (knight and bishop). Later …Ne5 can attack the queen and bishop."]
      ] },
      { name: "Against 2.Nc3", after: "e4 g6", moves: [
        ["Nc3", "good", "White develops first."],
        ["Bg7", "best", "Bishop to the long diagonal."],
        ["f4", "good", "White grabs kingside space."],
        ["c5", "best", "Hit d4 at once: your c5 pawn and g7 bishop work together, and White has not played d4 yet. Stockfish's choice: about +0.2 for you (3…d6 gives White a small edge)."],
        ["Nf3", "best", "White develops."],
        ["Nc6", "best", "Develop and control d4. Next …e6 and …Nge7, or …d6. Stockfish: about +0.2 for you."]
      ] },
      { name: "Against 2.Nf3", after: "e4 g6", moves: [
        ["Nf3", "good", "White develops."],
        ["Bg7", "best", "Bishop to the long diagonal."],
        ["d4", "best", "White takes the centre."],
        ["d6", "best", "Control e5."],
        ["Nc3", "best", "White develops."],
        ["Nf6", "best", "Hit e4. Same position as the Classical: you know the plan."]
      ] },
      { name: "Against 2.f4", after: "e4 g6", moves: [
        ["f4", "good", "White grabs space."],
        ["Bg7", "good", "Bishop to the long diagonal."],
        ["Nf3", "best", "White develops."],
        ["d6", "best", "Control e5."],
        ["d4", "best", "White builds a big centre."],
        ["Nf6", "best", "Hit e4."],
        ["Nc3", "best", "White guards e4."],
        ["O-O", "best", "Castle. Next …c5 to hit the centre before it rolls."]
      ] },
      { name: "Against 2.c4", after: "e4 g6", moves: [
        ["c4", "good", "White grabs light squares."],
        ["Bg7", "best", "Bishop to the long diagonal."],
        ["d4", "best", "White builds a centre."],
        ["d6", "best", "Control e5."],
        ["Nc3", "best", "White develops."],
        ["Nc6", "best", "Hit d4. Same as the 3.c4 line."]
      ] },
      { name: "Against 2.Bc4", after: "e4 g6", moves: [
        ["Bc4", "good", "The bishop aims at f7."],
        ["Bg7", "best", "Develop."],
        ["Qf3", "dubious", "White threatens Qxf7 mate."],
        ["e6", "best", "Block the bishop. Next …Nc6 and …Nge7; White's queen is misplaced."]
      ] },
      { name: "1.d4 g6 2.c4", moves: [
        ["d4", "good", "White starts with the queen's pawn."],
        ["g6", "best", "The Modern works against 1.d4 too."],
        ["c4", "best", "White grabs space."],
        ["Bg7", "best", "Bishop to the long diagonal."],
        ["Nc3", "best", "White develops."],
        ["d6", "best", "Control e5."],
        ["Nf3", "best", "White develops."],
        ["Bg4", "best", "Pin the knight that guards d4."],
        ["e3", "best", "White guards d4 with a pawn."],
        ["Nc6", "best", "Pile up on d4. Plan: …e5 to hit the centre."]
      ] },
      { name: "1.d4 g6 2.Nf3", after: "d4 g6", moves: [
        ["Nf3", "good", "Quiet development."],
        ["Bg7", "best", "Bishop to the long diagonal."],
        ["Bf4", "good", "A London setup."],
        ["d6", "best", "Control e5."],
        ["e3", "best", "White builds a solid centre."],
        ["Nf6", "best", "Develop."],
        ["h3", "best", "White keeps a retreat square for the bishop."],
        ["O-O", "best", "Castle. Next …c5 or …Nbd7 and …e5."]
      ] },
      { name: "1.c4 g6", moves: [
        ["c4", "good", "The English Opening."],
        ["g6", "best", "Fianchetto works here too."],
        ["Nc3", "best", "White develops."],
        ["Bg7", "best", "Bishop to the long diagonal."],
        ["g3", "best", "White fianchettoes."],
        ["c5", "best", "Copy White and fight for d4."],
        ["Bg2", "best", "White develops."],
        ["Nc6", "best", "Symmetrical and solid. Plan …e6 and …Nge7, or …d6 and …e5."]
      ] }
    ],

    "kings-indian": [
      { name: "Classical: Mar del Plata", after: "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5", moves: [
        ["O-O", "best", "White castles."],
        ["Nc6", "best", "Hit d4: White must decide what to do with the centre."],
        ["d5", "best", "White closes the centre with tempo."],
        ["Ne7", "best", "The knight goes towards the kingside. Your plan: …Nd7 and …f5 to attack the king."],
        ["Ne1", "best", "White frees the f-pawn and heads for d3."],
        ["Nd7", "best", "Clear the way for the f-pawn."],
        ["f3", "best", "White supports e4."],
        ["f5", "best", "The key break: attack e4 and open lines to White's king."],
        ["Be3", "best", "White develops."],
        ["f4", "best", "Gain space and shut the bishop out."],
        ["Bf2", "best", "The bishop steps back."],
        ["g5", "best", "Pawn storm. …g4 is next, aiming straight at White's king."]
      ] },
      { name: "Classical: Bayonet 9.b4", after: "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7", moves: [
        ["b4", "best", "White attacks on the queenside at once."],
        ["Nh5", "best", "Free the f-pawn: …f5 comes next."],
        ["Re1", "best", "White supports e4."],
        ["f5", "best", "Strike e4."],
        ["Ng5", "best", "White eyes e6 and supports e4."],
        ["Nf6", "best", "Back to defend and fight for e4."]
      ] },
      { name: "Classical: 9.Nd2", after: "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7", moves: [
        ["Nd2", "best", "White prepares c5 and b4."],
        ["a5", "best", "Slow down b4."],
        ["a3", "best", "White insists on b4."],
        ["Nd7", "best", "Prepare …f5."],
        ["Rb1", "best", "White supports b4."],
        ["f5", "best", "Your break: attack e4."],
        ["b4", "best", "White pushes on the queenside."],
        ["Kh8", "best", "Safety first: get off the g8-a2 diagonal before the play opens."]
      ] },
      { name: "Exchange Variation", after: "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5", moves: [
        ["dxe5", "good", "White trades into an ending."],
        ["dxe5", "best", "Recapture."],
        ["Qxd8", "best", "Queens come off."],
        ["Rxd8", "best", "Recapture with the rook."],
        ["Bg5", "best", "Pin the knight and eye d8."],
        ["Re8", "best", "Unpin and keep the rook safe."],
        ["Nd5", "best", "White jumps to d5."],
        ["Nxd5", "best", "Take it."],
        ["cxd5", "best", "White recaptures."],
        ["c6", "best", "Undermine d5. The ending is equal."]
      ] },
      { name: "Petrosian 7.d5", after: "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5", moves: [
        ["d5", "good", "White closes the centre at once."],
        ["a5", "best", "Stop b4 before playing …Na6-c5."],
        ["Bg5", "best", "Pin the knight."],
        ["h6", "best", "Ask the bishop."],
        ["Bh4", "best", "It keeps the pin."],
        ["Na6", "best", "The knight heads for c5, a great square."],
        ["Nd2", "best", "White covers c4."],
        ["Qe8", "best", "Unpin. Then …Nh7 and …f5."]
      ] },
      { name: "Gligoric 7.Be3", after: "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5", moves: [
        ["Be3", "good", "White develops and waits."],
        ["Ng4", "best", "Hit the bishop."],
        ["Bg5", "best", "The bishop moves with tempo on your queen."],
        ["f6", "best", "Block and gain time."],
        ["Bh4", "best", "The bishop stays active."],
        ["Nc6", "best", "Hit d4."],
        ["d5", "best", "White closes the centre."],
        ["Ne7", "best", "Knight to the kingside. Plan: …Nh6 and …f5."]
      ] },
      { name: "Sämisch: 7.d5", after: "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3 O-O Be3 c5", moves: [
        ["d5", "good", "White closes the centre and gains space."],
        ["e6", "best", "Challenge the d5 pawn at once, Benoni style."],
        ["Qd2", "best", "White develops and connects."],
        ["exd5", "best", "Open the e-file."],
        ["cxd5", "best", "White recaptures with the pawn."],
        ["a6", "best", "Prepare …b5 to grab space on the queenside. Next …Re8 hits e4. Stockfish: close to equal."]
      ] },
      { name: "Sämisch: 7.Nge2", after: "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3 O-O Be3 c5", moves: [
        ["Nge2", "good", "White keeps the tension and defends d4 again."],
        ["cxd4", "best", "Take first, so White must recapture with a piece."],
        ["Nxd4", "best", "White recaptures."],
        ["Nc6", "best", "Develop and hit the d4 knight."],
        ["Qd2", "best", "White defends and prepares to castle long."],
        ["Qa5", "best", "Stockfish's choice: the queen pins the c3 knight and eyes a2 and the open c-file."]
      ] },
      { name: "Sämisch: 7.dxc5", after: "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3 O-O Be3 c5", moves: [
        ["dxc5", "good", "White takes the pawn."],
        ["dxc5", "best", "Recapture and open the d-file."],
        ["Qxd8", "best", "Queens come off."],
        ["Rxd8", "best", "Recapture with the rook, straight onto the open file."],
        ["Bxc5", "best", "White wins a pawn."],
        ["Nc6", "best", "Develop. You are a pawn down, but far ahead in development and your g7 bishop hits b2 and c3. Stockfish: about equal."]
      ] },
      { name: "Four Pawns Attack", after: "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6", moves: [
        ["f4", "good", "Four pawns in the centre: big, but loose."],
        ["O-O", "best", "Castle first."],
        ["Nf3", "best", "White develops."],
        ["c5", "best", "Hit the centre right away."],
        ["d5", "best", "White pushes past."],
        ["e6", "best", "Open the e-file against e4."],
        ["Be2", "best", "White develops."],
        ["exd5", "best", "Trade."],
        ["cxd5", "best", "White recaptures."],
        ["Re8", "best", "Pressure on e4. Plan: …Bg4 and …Nbd7."]
      ] },
      { name: "Averbakh 5.Be2 and Bg5", after: "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6", moves: [
        ["Be2", "good", "White develops."],
        ["O-O", "best", "Castle."],
        ["Bg5", "best", "The Averbakh: pin the knight."],
        ["c5", "best", "Hit d4."],
        ["d5", "best", "White gains space."],
        ["h6", "best", "Ask the bishop."],
        ["Be3", "best", "The bishop retreats."],
        ["e6", "best", "Open the centre with your pieces ready."]
      ] },
      { name: "Makogonov 5.h3", after: "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6", moves: [
        ["h3", "good", "White stops …Ng4 and …Bg4."],
        ["O-O", "best", "Castle."],
        ["Bg5", "best", "White develops."],
        ["c5", "best", "Hit d4."],
        ["d5", "best", "White gains space."],
        ["e6", "best", "Open the e-file against the centre."]
      ] },
      { name: "Fianchetto: 7…Nbd7", after: "d4 Nf6 c4 g6 Nf3 Bg7 g3 O-O Bg2 d6 O-O", moves: [
        ["Nbd7", "best", "Support …e5."],
        ["Nc3", "best", "White develops."],
        ["e5", "best", "The classic break."],
        ["e4", "best", "White takes more space."],
        ["c6", "best", "Control d5 and prepare …Qb6 or …a5."],
        ["h3", "best", "White prevents …Ng4."],
        ["exd4", "best", "Open the e-file."],
        ["Nxd4", "best", "White recaptures."],
        ["Re8", "best", "Pressure on e4."]
      ] },
      { name: "3.Nf3 and 4.Nc3", after: "d4 Nf6 c4 g6 Nf3 Bg7", moves: [
        ["Nc3", "good", "White develops."],
        ["O-O", "best", "Castle."],
        ["e4", "best", "White takes the centre."],
        ["d6", "best", "Control e5."],
        ["Be2", "best", "White develops."],
        ["e5", "best", "Strike. This is the Classical: you already know it."]
      ] },
      { name: "3.g3 fianchetto", after: "d4 Nf6 c4 g6", moves: [
        ["g3", "good", "White fianchettoes before Nf3."],
        ["Bg7", "best", "Develop."],
        ["Bg2", "best", "White develops."],
        ["O-O", "best", "Castle."],
        ["Nf3", "best", "White develops."],
        ["d6", "best", "Control e5."],
        ["O-O", "best", "White castles."],
        ["Nbd7", "best", "Support …e5. Same as the Fianchetto line."]
      ] },
      { name: "4.Nf3 move order", after: "d4 Nf6 c4 g6 Nc3 Bg7", moves: [
        ["Nf3", "good", "White develops first."],
        ["O-O", "best", "Castle."],
        ["e4", "best", "White takes the centre."],
        ["d6", "best", "Control e5."],
        ["Be2", "best", "White develops."],
        ["e5", "best", "Strike. This is the Classical."]
      ] },
      { name: "4.Bf4", after: "d4 Nf6 c4 g6 Nc3 Bg7", moves: [
        ["Bf4", "good", "White develops the bishop early."],
        ["O-O", "best", "Castle."],
        ["e3", "best", "White builds."],
        ["d6", "best", "Control e5."],
        ["Nf3", "best", "White develops."],
        ["c5", "best", "Hit d4: your bishop on g7 loves an open long diagonal."]
      ] },
      { name: "4.Bg5", after: "d4 Nf6 c4 g6 Nc3 Bg7", moves: [
        ["Bg5", "good", "White pins the knight."],
        ["d6", "best", "Solid."],
        ["e3", "best", "White builds."],
        ["O-O", "best", "Castle."],
        ["Nf3", "best", "White develops."],
        ["c5", "best", "Hit d4."]
      ] },
      { name: "1.c4 move order", moves: [
        ["c4", "good", "The English."],
        ["Nf6", "best", "Develop."],
        ["Nc3", "best", "White develops."],
        ["g6", "best", "Fianchetto."],
        ["e4", "best", "White grabs the centre."],
        ["d6", "best", "Control e5."],
        ["d4", "best", "White builds the big centre."],
        ["Bg7", "best", "Now it's a King's Indian: you know the plans."]
      ] },
      { name: "1.Nf3 move order", moves: [
        ["Nf3", "good", "A flexible first move."],
        ["Nf6", "best", "Copy it."],
        ["c4", "best", "White takes space."],
        ["g6", "best", "Fianchetto."],
        ["Nc3", "best", "White develops."],
        ["Bg7", "best", "Develop."],
        ["e4", "best", "White takes the centre."],
        ["d6", "best", "Control e5."],
        ["d4", "best", "White builds."],
        ["O-O", "best", "A normal King's Indian."]
      ] },
      { name: "London System", after: "d4 Nf6", moves: [
        ["Nf3", "good", "Quiet development."],
        ["g6", "best", "Fianchetto."],
        ["Bf4", "good", "The London setup."],
        ["Bg7", "best", "Develop."],
        ["e3", "best", "White builds."],
        ["d6", "best", "Control e5."],
        ["h3", "best", "White keeps a home for the bishop."],
        ["O-O", "best", "Castle."],
        ["Be2", "best", "White develops."],
        ["c5", "best", "Hit d4: the standard break against the London."]
      ] },
      { name: "Trompowsky 2.Bg5", after: "d4 Nf6", moves: [
        ["Bg5", "good", "The Trompowsky: threatens to double your pawns."],
        ["Ne4", "best", "Hop away with tempo on the bishop."],
        ["Bf4", "best", "The bishop retreats."],
        ["c5", "best", "Hit d4."],
        ["f3", "best", "White kicks the knight."],
        ["Qa5+", "best", "Check first."],
        ["c3", "best", "White blocks."],
        ["Nf6", "best", "Back home."],
        ["d5", "best", "White gains space."],
        ["Qb6", "best", "Hit b2."]
      ] }
    ],

    "ruy-lopez": [
      { name: "Chigorin 9…Na5", after: "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O", moves: [
        ["h3", "best", "Stop …Bg4 before playing d4."],
        ["Na5", "best", "Black chases the bishop."],
        ["Bc2", "best", "Keep the bishop: it aims at Black's king."],
        ["c5", "best", "Black gains queenside space."],
        ["d4", "best", "Take the centre."],
        ["Qc7", "best", "Black guards e5."],
        ["Nbd2", "best", "The knight heads for f1 and g3."]
      ] },
      { name: "Breyer 9…Nb8", after: "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3", moves: [
        ["Nb8", "best", "Black reroutes the knight to d7."],
        ["d4", "best", "Take the centre."],
        ["Nbd7", "best", "Black guards e5."],
        ["Nbd2", "best", "Develop."],
        ["Bb7", "best", "Black eyes e4."],
        ["Bc2", "best", "Guard e4."],
        ["Re8", "best", "Black guards e5."],
        ["Nf1", "best", "Classic manoeuvre: the knight goes to g3."]
      ] },
      { name: "Zaitsev 9…Bb7", after: "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3", moves: [
        ["Bb7", "best", "Black eyes e4."],
        ["d4", "best", "Take the centre."],
        ["Re8", "best", "Black guards e5."],
        ["Nbd2", "best", "Develop."],
        ["Bf8", "best", "Black defends e5 again."],
        ["a3", "best", "Prevent …Nb4 and keep your bishop safe."]
      ] },
      { name: "Anti-Marshall 8.h3", after: "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3", moves: [
        ["O-O", "best", "Black castles, ready for the Marshall Gambit with …d5."],
        ["h3", "best", "Avoid the Marshall: …d5 does not work as well now."],
        ["Bb7", "best", "Black develops."],
        ["d3", "best", "Solid support for e4."],
        ["d6", "best", "Black guards e5."],
        ["a3", "best", "Keep the bishop safe from …Na5."],
        ["Na5", "best", "Black chases it anyway."],
        ["Ba2", "best", "Keep the bishop on the a2-g8 diagonal."],
        ["c5", "best", "Black gains space."],
        ["Nc3", "best", "Develop. Next Nh2-g4 or Bg5."]
      ] },
      { name: "Open Ruy Lopez 5…Nxe4", after: "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O", moves: [
        ["Nxe4", "good", "Black grabs the pawn."],
        ["d4", "best", "Open the centre while Black's king is in the middle."],
        ["b5", "best", "Black chases the bishop."],
        ["Bb3", "best", "Retreat."],
        ["d5", "best", "Black guards the knight."],
        ["dxe5", "best", "Win back the pawn and gain space."],
        ["Be6", "best", "Black guards d5."],
        ["c3", "best", "Give the bishop a retreat."],
        ["Bc5", "best", "Black develops."],
        ["Nbd2", "best", "Challenge the knight on e4."],
        ["O-O", "best", "Black castles."],
        ["Bc2", "best", "Aim at h7. Plan: Nb3 and Qe2."]
      ] },
      { name: "Arkhangelsk 5…b5 and …Bb7", after: "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O", moves: [
        ["b5", "good", "Black kicks the bishop first."],
        ["Bb3", "best", "Retreat."],
        ["Bb7", "best", "Black eyes e4."],
        ["Re1", "best", "Guard e4."],
        ["Bc5", "best", "Black aims at f2."],
        ["c3", "best", "Prepare d4."],
        ["d6", "best", "Black guards e5."],
        ["d4", "best", "Take the centre."],
        ["Bb6", "best", "The bishop backs off."],
        ["Bg5", "best", "Pin the knight. Pressure on d5 and e5."]
      ] },
      { name: "Neo-Arkhangelsk 5…Bc5", after: "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O", moves: [
        ["Bc5", "good", "Black aims at f2."],
        ["c3", "best", "Prepare d4."],
        ["b5", "best", "Black kicks the bishop."],
        ["Bb3", "best", "Retreat."],
        ["d6", "best", "Black guards e5."],
        ["a4", "best", "Attack Black's queenside."],
        ["Rb8", "best", "Black defends b5."],
        ["d4", "best", "Take the centre."],
        ["Bb6", "best", "The bishop retreats."],
        ["axb5", "best", "Open the a-file."],
        ["axb5", "best", "Black recaptures."],
        ["Na3", "best", "Hit b5."],
        ["O-O", "best", "Black castles."],
        ["Nxb5", "best", "Win a pawn."]
      ] },
      { name: "Steinitz Deferred 4…d6", after: "e4 e5 Nf3 Nc6 Bb5 a6 Ba4", moves: [
        ["d6", "good", "Black supports e5 first."],
        ["c3", "best", "Prepare d4 and give the bishop a retreat."],
        ["Bd7", "best", "Black unpins."],
        ["d4", "best", "Take the centre."],
        ["Nf6", "best", "Develop."],
        ["O-O", "best", "Castle."],
        ["Be7", "best", "Develop."],
        ["Re1", "best", "Guard e4."],
        ["O-O", "best", "Black castles."],
        ["Nbd2", "best", "Knight to f1 and g3."]
      ] },
      { name: "Noah's Ark Trap: the mistake", after: "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 d6", moves: [
        ["d4", "good", "Natural, but watch your bishop."],
        ["b5", "best", "Black kicks the bishop."],
        ["Bb3", "best", "Retreat."],
        ["Nxd4", "best", "Black takes."],
        ["Nxd4", "best", "Trade."],
        ["exd4", "best", "Black recaptures."],
        ["Qxd4", "blunder", "The mistake: now …c5 and …c4 trap the bishop. 8.Bd5 was right."],
        ["c5", "best", "Kick the queen."],
        ["Qd5", "only", "The queen keeps hitting a8."],
        ["Be6", "best", "Kick it again."],
        ["Qc6+", "only", "Check."],
        ["Bd7", "best", "Block."],
        ["Qd5", "only", "Back."],
        ["c4", "best", "The bishop on b3 is trapped. This is Noah's Ark."]
      ] },
      { name: "Classical 3…Bc5", after: "e4 e5 Nf3 Nc6 Bb5", moves: [
        ["Bc5", "good", "Black develops and aims at f2."],
        ["O-O", "best", "Castle."],
        ["Nd4", "best", "Black trades knights."],
        ["Nxd4", "best", "Trade."],
        ["Bxd4", "best", "Black recaptures."],
        ["c3", "best", "Hit the bishop."],
        ["Bb6", "best", "Retreat."],
        ["d4", "best", "Take the centre."],
        ["c6", "best", "Kick the bishop."],
        ["Ba4", "best", "Keep it."],
        ["d6", "best", "Black guards e5."],
        ["Na3", "best", "Knight to c2 or c4."]
      ] },
      { name: "Classical 4…Nf6", after: "e4 e5 Nf3 Nc6 Bb5 Bc5 O-O", moves: [
        ["Nf6", "good", "Black develops."],
        ["c3", "best", "Prepare d4."],
        ["O-O", "best", "Black castles."],
        ["d4", "best", "Take the centre."],
        ["Bb6", "best", "Retreat."],
        ["Bg5", "best", "Pin the knight."],
        ["h6", "best", "Ask the bishop."],
        ["Bh4", "best", "Keep the pin."],
        ["d6", "best", "Black guards e5."],
        ["a4", "best", "Gain queenside space."]
      ] },
      { name: "Schliemann 3…f5", after: "e4 e5 Nf3 Nc6 Bb5", moves: [
        ["f5", "dubious", "A sharp gambit."],
        ["d3", "best", "Calm: support e4."],
        ["fxe4", "best", "Black trades."],
        ["dxe4", "best", "Recapture."],
        ["Nf6", "best", "Develop."],
        ["O-O", "best", "Castle."],
        ["d6", "best", "Black guards e5."],
        ["Nc3", "best", "Develop."],
        ["Be7", "best", "Black develops."],
        ["Bc4", "best", "Aim at g8: Black's king is weak after …f5."]
      ] },
      { name: "Bird's Defence 3…Nd4", after: "e4 e5 Nf3 Nc6 Bb5", moves: [
        ["Nd4", "dubious", "Black trades knights."],
        ["Nxd4", "best", "Trade."],
        ["exd4", "best", "Black recaptures."],
        ["O-O", "best", "Castle."],
        ["c6", "best", "Kick the bishop."],
        ["Bc4", "best", "Retreat."],
        ["Nf6", "best", "Develop."],
        ["Re1", "best", "Guard e4."],
        ["d6", "best", "Black prepares …Be7 and castling."],
        ["c3", "best", "Open the c-file. Black's d4 pawn is weak."]
      ] },
      { name: "Cozio 3…Nge7", after: "e4 e5 Nf3 Nc6 Bb5", moves: [
        ["Nge7", "good", "The Cozio: rare but playable."],
        ["O-O", "best", "Castle."],
        ["g6", "best", "Black fianchettoes."],
        ["c3", "best", "Prepare d4."],
        ["Bg7", "best", "Develop."],
        ["d4", "best", "Take the centre."],
        ["exd4", "best", "Black takes."],
        ["cxd4", "best", "Recapture."],
        ["d5", "best", "Black hits e4."],
        ["exd5", "best", "Take."],
        ["Nxd5", "best", "Black recaptures."],
        ["Re1+", "best", "Check."],
        ["Be6", "best", "Block."],
        ["Bg5", "best", "Development with tempo."]
      ] },
      { name: "Smyslov 3…g6", after: "e4 e5 Nf3 Nc6 Bb5", moves: [
        ["g6", "good", "Black fianchettoes."],
        ["c3", "best", "Prepare d4."],
        ["a6", "best", "Ask the bishop."],
        ["Ba4", "best", "Keep it."],
        ["d6", "best", "Black guards e5."],
        ["d4", "best", "Take the centre."],
        ["Bd7", "best", "Unpin."],
        ["O-O", "best", "Castle."],
        ["Bg7", "best", "Develop."],
        ["Re1", "best", "Guard e4."]
      ] },
      { name: "Berlin endgame", after: "e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4 Nd6 Bxc6 dxc6 dxe5 Nf5 Qxd8+", moves: [
        ["Kxd8", "best", "Black recaptures."],
        ["Nc3", "best", "Develop."],
        ["Ke8", "best", "Black's king steps back."],
        ["h3", "best", "Stop …Ng4 and …Bg4."],
        ["h5", "best", "Black gains space."],
        ["Bf4", "best", "Develop."],
        ["Be7", "best", "Black develops."],
        ["Rad1", "best", "Take the open file."]
      ] },
      { name: "Exchange: 6…exd4", after: "e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 O-O f6 d4", moves: [
        ["exd4", "best", "Black takes."],
        ["Nxd4", "best", "Recapture."],
        ["c5", "best", "Black kicks the knight."],
        ["Nb3", "best", "Retreat."],
        ["Qxd1", "best", "Black trades queens."],
        ["Rxd1", "best", "Recapture."],
        ["Bg4", "best", "Hit the rook."],
        ["f3", "best", "Kick the bishop."],
        ["Be6", "best", "Retreat."],
        ["Nc3", "best", "Develop. You have the better pawns for the ending."]
      ] },
      { name: "Exchange: 5…Bg4", after: "e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 O-O", moves: [
        ["Bg4", "good", "Black pins."],
        ["h3", "best", "Ask the bishop."],
        ["h5", "best", "Black offers the bishop."],
        ["d3", "best", "Don't take the bishop: after hxg4 hxg4 the h-file opens and …Qh4 gives Black a mating attack. A quick engine search may miss this."],
        ["Qf6", "best", "Black develops."],
        ["Nbd2", "best", "Develop, and still leave the bishop alone: taking on g4 opens the h-file for Black's rook."]
      ] },
      { name: "Norwegian 4…b5 and …Na5", after: "e4 e5 Nf3 Nc6 Bb5 a6 Ba4", moves: [
        ["b5", "good", "Black chases the bishop at once."],
        ["Bb3", "best", "Retreat."],
        ["Na5", "good", "Black goes after the bishop."],
        ["O-O", "best", "Castle. Don't worry about the bishop."],
        ["d6", "best", "Black guards e5."],
        ["d4", "best", "Open the centre while Black's pieces are on the edge."],
        ["Nxb3", "best", "Black takes the bishop."],
        ["axb3", "best", "Recapture: your rook gets the open a-file."]
      ] },
      { name: "Closed 6…d6", after: "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1", moves: [
        ["d6", "good", "Black keeps it solid."],
        ["c3", "best", "Give the bishop a retreat and prepare d4."],
        ["O-O", "best", "Black castles."],
        ["h3", "best", "Stop …Bg4."],
        ["Bd7", "best", "Black develops."],
        ["d4", "best", "Take the centre."]
      ] },
      { name: "Latvian Gambit 2…f5", after: "e4 e5", moves: [
        ["Nf3", "best", "Develop and attack e5."],
        ["f5", "dubious", "A wild gambit that weakens Black's king."],
        ["Nxe5", "best", "Take the pawn."],
        ["Qf6", "best", "Black kicks the knight."],
        ["d4", "best", "Support the knight."],
        ["d6", "best", "Black kicks it again."],
        ["Nc4", "best", "Retreat."],
        ["fxe4", "best", "Black takes."],
        ["Nc3", "best", "Hit e4 and the queen's support: you are ahead in development."]
      ] },
      { name: "Elephant Gambit 2…d5", after: "e4 e5", moves: [
        ["Nf3", "best", "Develop and attack e5."],
        ["d5", "dubious", "An early counter-gambit."],
        ["exd5", "best", "Take the pawn."],
        ["e4", "best", "Black kicks the knight."],
        ["Qe2", "best", "Pin the e4 pawn and hit it."],
        ["Nf6", "best", "Black defends."],
        ["d3", "best", "Hit e4 again. You keep the extra pawn."]
      ] },
      { name: "Philidor 2…d6", after: "e4 e5", moves: [
        ["Nf3", "best", "Develop and attack e5."],
        ["d6", "good", "Black defends e5 with a pawn."],
        ["d4", "best", "Take the centre."],
        ["exd4", "best", "Black takes."],
        ["Nxd4", "best", "Recapture."],
        ["Nf6", "best", "Develop."],
        ["Nc3", "best", "Develop."],
        ["Be7", "best", "Develop."],
        ["Be2", "best", "Develop."],
        ["O-O", "best", "Black castles."],
        ["O-O", "best", "Castle. You have more space."]
      ] },
      { name: "Petrov 2…Nf6", after: "e4 e5", moves: [
        ["Nf3", "best", "Develop and attack e5."],
        ["Nf6", "good", "Black counterattacks."],
        ["Nxe5", "best", "Take the pawn."],
        ["d6", "best", "Black kicks the knight."],
        ["Nf3", "best", "Retreat."],
        ["Nxe4", "best", "Black takes back."],
        ["d4", "best", "Take the centre."],
        ["d5", "best", "Black supports e4."],
        ["Bd3", "best", "Hit the knight."],
        ["Nc6", "best", "Black develops."],
        ["O-O", "best", "Castle."],
        ["Be7", "best", "Black develops."],
        ["c4", "best", "Hit d5."]
      ] },
      { name: "Petrov: punish the copycat", after: "e4 e5 Nf3 Nf6 Nxe5", moves: [
        ["Nxe4", "dubious", "Black copies you."],
        ["Qe2", "best", "Pin the knight."],
        ["Nf6", "blunder", "Black moves the knight."],
        ["Nc6+", "best", "Discovered check: you win the queen."]
      ] }
    ]
  };
  (OL.OPENINGS || []).forEach(function (op) { (MORE[op.id] || []).forEach(function (l) { op.lines.push(l); }); });
})(window.OL);
