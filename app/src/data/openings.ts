/* Tempo openings. Each opening is a list of lines; the app merges them into a move tree.
   A line: { name, after?, moves: [[san, rating, why], ...] }.
   - `after` lists moves already given by an earlier line (plain SAN, space separated).
   - rating: best | good | gambit | dubious | trap | blunder | only.
   - Every line ending becomes a level named after its line. A line where *your* side plays a blunder is a watch-only trap lesson.
   Run `node tests/run.js` after editing: it rejects illegal moves and wrong notation. */
import type { OpeningSource } from '../core/types';

export const OPENINGS_BASE: OpeningSource[] = [
  {
    id: "italian", name: "Italian Game", userSide: "white", moves: "1. e4 e5 2. Nf3 Nc6 3. Bc4",
    intro: "A classic for White. You develop quickly, castle early and aim your bishop at f7, the weakest square in Black’s camp.",
    lines: [
      { name: "Giuoco Piano: main line", moves: [
        ["e4", "best", "Grabs the centre and opens lines for your queen and light-squared bishop."],
        ["e5", "best", "Black copies you and claims the centre too."],
        ["Nf3", "best", "Develops with tempo: the knight attacks the e5 pawn, so Black has to react."],
        ["Nc6", "best", "The most natural defence: develops a piece and protects e5."],
        ["Bc4", "best", "The Italian Game. The bishop aims at f7, the weakest square in Black's camp — only the king defends it."],
        ["Bc5", "best", "Giuoco Piano: Black mirrors you and aims at your f2 square."],
        ["c3", "best", "Prepares d4 to build a big pawn centre."],
        ["Nf6", "best", "Black hits your e4 pawn — the most active reply."],
        ["d4", "best", "Strike now: the pawn attacks e5 and opens the centre while you are ahead in development."],
        ["exd4", "best", "Black must take — otherwise your pawns kick Black's pieces around."],
        ["cxd4", "best", "Recapture towards the centre: now you own two strong pawns on d4 and e4."],
        ["Bb4+", "best", "Check, to trade pieces and ease the pressure."],
        ["Bd2", "best", "Block with a piece and offer the trade. Simple and safe."],
        ["Bxd2+", "best", "Black trades bishops."],
        ["Nbxd2", "best", "Recapture with the knight: it develops and keeps e4 protected."],
        ["d5", "best", "Black's key break. Your plan: exd5 Nxd5, then Qb3 and castle — your pieces are more active."],
      ] },
      { name: "Giuoco Piano: …d6", after: "e4 e5 Nf3 Nc6 Bc4 Bc5 c3", moves: [
        ["d6", "good", "Solid: Black keeps e5 well protected."],
        ["d4", "best", "Same plan — claim the centre with two pawns."],
        ["exd4", "good", "Black releases the tension."],
        ["cxd4", "best", "The ideal centre: pawns on d4 and e4."],
        ["Bb6", "best", "The bishop retreats. Plan Nc3, O-O and h3, then push for d5 or e5."],
      ] },
      { name: "Quiet Italian", after: "e4 e5 Nf3 Nc6 Bc4 Bc5", moves: [
        ["O-O", "good", "Castle first and keep your options open. King safety before action."],
        ["Nf6", "best", "Black develops and hits e4."],
        ["d3", "good", "The slow \"Giuoco Pianissimo\": defend e4 and manoeuvre with c3, Re1 and Nbd2."],
      ] },
      { name: "Evans Gambit", after: "e4 e5 Nf3 Nc6 Bc4 Bc5", moves: [
        ["b4", "gambit", "The Evans Gambit: give a pawn to gain time for c3 and d4."],
        ["Bxb4", "best", "Black accepts the pawn."],
        ["c3", "best", "Kick the bishop away with tempo — d4 is coming."],
        ["Ba5", "best", "Plan: d4 and O-O right away — a pawn down but far ahead in development."],
      ] },
      { name: "Two Knights: main line", after: "e4 e5 Nf3 Nc6 Bc4", moves: [
        ["Nf6", "good", "The Two Knights Defence: Black counter-attacks e4."],
        ["Ng5", "good", "Knight + bishop attack f7 twice, and only the king defends it."],
        ["d5", "best", "Black's best defence: block the bishop's diagonal."],
        ["exd5", "best", "Take the pawn."],
        ["Na5", "best", "Correct for Black: attack your bishop and give a pawn for quick development."],
        ["Bb5+", "best", "Check first, and keep the extra pawn."],
        ["c6", "best", "Black blocks and hits your bishop."],
        ["dxc6", "best", "Take — don't let Black win d5 back easily."],
        ["bxc6", "best", "Black recaptures, opening lines."],
        ["Be2", "best", "Retreat and consolidate. You are a pawn up. Plan: Nf3, d3, O-O."],
      ] },
      { name: "Punish …Nxd5", after: "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5", moves: [
        ["Nxd5", "blunder", "A mistake: the knight on d5 is loose and f7 is exposed again."],
        ["d4", "good", "Open the centre while Black's king is still stuck there (the Lolli Attack). Stockfish rates 6.Nxf7, the Fried Liver, a bit higher, but 6.d4 also keeps a clear edge and puts your own king in less danger."],
      ] },
      { name: "Fried Liver Attack", after: "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5", moves: [
        ["Nxf7", "gambit", "The Fried Liver: sacrifice the knight to drag Black's king out."],
        ["Kxf7", "best", "Black takes the knight."],
        ["Qf3+", "best", "Check — and you attack the d5 knight at the same time."],
        ["Ke6", "best", "The king has to defend the knight."],
        ["Nc3", "best", "Pile on the pinned d5 knight. Black's king is exposed — next O-O and d4."],
      ] },
      { name: "Two Knights: quiet d3", after: "e4 e5 Nf3 Nc6 Bc4 Nf6", moves: [
        ["d3", "good", "Quiet and safe: protect e4. Plan c3, O-O, Re1."],
      ] },
      { name: "Hungarian Defence", after: "e4 e5 Nf3 Nc6 Bc4", moves: [
        ["Be7", "good", "The Hungarian Defence: very solid but passive."],
        ["d4", "best", "Take space — Black's pieces are cramped."],
      ] },
      { name: "Blackburne Trap: stay safe", after: "e4 e5 Nf3 Nc6 Bc4", moves: [
        ["Nd4", "trap", "Trap alert! e5 looks free — but it's the Blackburne–Shilling trap."],
        ["Nxd4", "best", "Correct: just trade knights."],
        ["exd4", "best", "Black recaptures."],
        ["O-O", "best", "Castle. You are ahead in development and Black's d4 pawn is a target: later c3 or Re1 and d3 hit it. Stockfish rates this about +1.3 for you, clearly better than 5.c3."],
      ] },
      { name: "Blackburne Trap: the mistake", after: "e4 e5 Nf3 Nc6 Bc4 Nd4", moves: [
        ["Nxe5", "blunder", "Greedy! This walks into the trap."],
        ["Qg5", "best", "The queen attacks your knight and g2."],
        ["Nxf7", "blunder", "Forking queen and rook looks great… but it loses."],
        ["Qxg2", "best", "Black takes g2 and attacks your rook."],
        ["Rf1", "only", "You save the rook."],
        ["Qxe4+", "best", "Check down the e-file."],
        ["Be2", "only", "The only block — but the bishop is now pinned."],
        ["Nf3#", "best", "Checkmate! Lesson: against …Nd4, never grab e5."],
      ] },
      { name: "Philidor Defence", after: "e4 e5 Nf3", moves: [
        ["d6", "good", "The Philidor: solid but passive."],
        ["d4", "best", "Strike the centre at once."],
        ["exd4", "good", "Black gives up the centre."],
        ["Nxd4", "best", "A strong central knight. Develop with Nc3, Bc4 and O-O."],
      ] },
      { name: "Petrov Defence", after: "e4 e5 Nf3", moves: [
        ["Nf6", "good", "The Petrov: Black counter-attacks e4."],
        ["Nxe5", "best", "Take the pawn — it's free for now."],
        ["d6", "best", "Correct: Black kicks your knight first."],
        ["Nf3", "best", "Retreat to a good square."],
        ["Nxe4", "best", "Black wins the pawn back."],
        ["d4", "best", "Take the centre and develop fast with Bd3, O-O and c4."],
      ] },
      { name: "Petrov: punish the copycat", after: "e4 e5 Nf3 Nf6 Nxe5", moves: [
        ["Nxe4", "dubious", "Copying you is a mistake here! After 4.Qe2 Stockfish rates you clearly better (about +0.8)."],
        ["Qe2", "best", "The queen lines up on the e-file. If Black's knight leaves e4, Nc6+ is a discovered check that wins the queen."],
      ] },
      { name: "Italian Game", after: "e4", moves: [
        ["c5", "good", "The Sicilian — study it in its own opening."],
      ] },
      { name: "French Defence: first steps", after: "e4", moves: [
        ["e6", "good", "The French Defence. Black prepares …d5."],
        ["d4", "best", "Take the full centre. Meet …d5 with Nc3, Nd2 or e5."],
      ] },
      { name: "Caro-Kann: first steps", after: "e4", moves: [
        ["c6", "good", "The Caro-Kann. Black also prepares …d5."],
        ["d4", "best", "Build the big centre, then meet …d5 with Nc3 or e5."],
      ] },
    ]
  },
  {
    id: "sicilian", name: "Sicilian Defence", userSide: "black", moves: "1. e4 c5",
    intro: "The fighting answer to 1. e4. You play Black and avoid a symmetrical game, steering toward the Najdorf.",
    lines: [
      { name: "Najdorf: English Attack", moves: [
        ["e4", "good", "White's most popular first move."],
        ["c5", "best", "The Sicilian: fight for d4 from the side and create an unbalanced game."],
        ["Nf3", "best", "White prepares d4."],
        ["d6", "best", "Controls e5 and frees your c8 bishop. Next …Nf6."],
        ["d4", "best", "The Open Sicilian."],
        ["cxd4", "best", "Trade your side pawn for a centre pawn — a long-term plus."],
        ["Nxd4", "best", "White recaptures."],
        ["Nf6", "best", "Develop with tempo: attack e4."],
        ["Nc3", "best", "White defends e4."],
        ["a6", "best", "The Najdorf: take b5 from White and prepare …e5 or …b5."],
        ["Be3", "best", "White plans f3, Qd2 and O-O-O."],
        ["e5", "best", "Kick the d4 knight and grab space."],
        ["Nb3", "best", "The knight retreats."],
        ["Be6", "best", "Fight for d5. Plan …Be7, …O-O, …Nbd7, …b5."],
      ] },
      { name: "Najdorf: 6.Bg5", after: "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6", moves: [
        ["Bg5", "good", "Pins your knight — very sharp."],
        ["e6", "best", "Keep d5 covered. Plan …Be7, …Nbd7, …Qc7."],
      ] },
      { name: "Najdorf: 6.Be2", after: "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6", moves: [
        ["Be2", "good", "A quiet, classical setup."],
        ["e5", "best", "Grab space. Next …Be7, …O-O, …Be6."],
      ] },
      { name: "Moscow Variation", after: "e4 c5 Nf3 d6", moves: [
        ["Bb5+", "good", "White avoids the main lines."],
        ["Bd7", "best", "Block with the bishop and offer a trade."],
        ["Bxd7+", "best", "White trades."],
        ["Qxd7", "best", "Plan …Nc6, …Nf6, …e6 — easy and solid. White keeps only a small edge."],
      ] },
      { name: "Alapin", after: "e4 c5", moves: [
        ["c3", "good", "The Alapin: White wants d4 backed by a pawn."],
        ["Nf6", "best", "Hit e4 right now."],
        ["e5", "best", "White kicks your knight."],
        ["Nd5", "best", "A great central square. Plan …Nc6, …d6, …e6."],
      ] },
      { name: "Closed Sicilian", after: "e4 c5", moves: [
        ["Nc3", "good", "A slow kingside build-up."],
        ["Nc6", "best", "Develop and watch d4. Plan …g6, …Bg7, …d6."],
      ] },
      { name: "2.Bc4 sideline", after: "e4 c5", moves: [
        ["Bc4", "dubious", "Looks natural, but the bishop hits a wall."],
        ["e6", "best", "Blunt the bishop. Next …d5 with tempo."],
      ] },
      { name: "Smith–Morra Gambit", after: "e4 c5", moves: [
        ["d4", "gambit", "White wants the Smith–Morra Gambit."],
        ["cxd4", "best", "Take it."],
        ["c3", "gambit", "White offers a pawn for fast development."],
        ["Nf6", "best", "Decline safely by hitting e4. If e5, play …Nd5."],
      ] },
    ]
  },
  {
    id: "queens-gambit", name: "Queen's Gambit", userSide: "white", moves: "1. d4 d5 2. c4",
    intro: "Solid and strategic. You offer a pawn on c4 to win the centre, and learn two traps everyone should know.",
    lines: [
      { name: "QGD: Classical", moves: [
        ["d4", "best", "Claims the centre — the pawn is protected by your queen."],
        ["d5", "best", "Black claims the centre too."],
        ["c4", "best", "The Queen's Gambit: offer the c-pawn to pull d5 away from the centre."],
        ["e6", "best", "Black holds d5 rock-solid."],
        ["Nc3", "best", "More pressure on d5."],
        ["Nf6", "best", "Black defends d5 again."],
        ["Bg5", "best", "Pin the f6 knight — it defends d5."],
        ["Be7", "best", "Black breaks the pin."],
        ["e3", "best", "Free your f1 bishop."],
        ["O-O", "best", "Black castles."],
        ["Nf3", "best", "Classical setup. Plan Rc1, Bd3, O-O and later b4–b5."],
      ] },
      { name: "Elephant Trap: stay safe", after: "d4 d5 c4 e6 Nc3 Nf6 Bg5", moves: [
        ["Nbd7", "trap", "It looks like d5 will fall — but this sets the Elephant Trap."],
        ["cxd5", "best", "Fine to exchange."],
        ["exd5", "best", "Now d5 looks free…"],
        ["e3", "best", "Correct: keep developing and leave the pawn alone."],
      ] },
      { name: "Elephant Trap: the mistake", after: "d4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 cxd5 exd5", moves: [
        ["Nxd5", "blunder", "The Elephant Trap! Grabbing the pawn loses a piece."],
        ["Nxd5", "best", "Black gives up the queen on purpose…"],
        ["Bxd8", "best", "You take the queen… but the mistake was 6.Nxd5 a move ago. Now the trap springs."],
        ["Bb4+", "best", "…and Black checks."],
        ["Qd2", "only", "The only move."],
        ["Bxd2+", "best", "Black takes your queen back."],
        ["Kxd2", "only", "Forced."],
        ["Kxd8", "best", "Black is a piece up. Lesson: after exd5, play e3."],
      ] },
      { name: "QGA: main line", after: "d4 d5 c4", moves: [
        ["dxc4", "good", "Black takes the pawn but gives up the centre."],
        ["e3", "best", "Prepare Bxc4 to win the pawn back."],
        ["Nf6", "best", "Black develops."],
        ["Bxc4", "best", "Material is level again."],
        ["e6", "best", "Black frees the f8 bishop."],
        ["Nf3", "best", "Nice centre. Plan O-O, Qe2, Rd1, then e4."],
      ] },
      { name: "QGA: punish …b5", after: "d4 d5 c4 dxc4 e3", moves: [
        ["b5", "blunder", "Trying to keep the pawn is a classic mistake."],
        ["a4", "best", "Attack the b5 pawn that holds c4."],
        ["c6", "good", "Black defends b5."],
        ["axb5", "best", "Take."],
        ["cxb5", "blunder", "This natural recapture is the real mistake: it opens the long diagonal to the a8 rook. After Qf3, Stockfish rates White as winning (more than +5)."],
        ["Qf3", "best", "The queen hits the a8 rook. …Bb7 just loses the bishop. You win material."],
      ] },
      { name: "Slav Defence", after: "d4 d5 c4", moves: [
        ["c6", "good", "Black supports d5 with a pawn."],
        ["Nf3", "best", "Develop and control e5."],
        ["Nf6", "best", "Black develops."],
        ["Nc3", "best", "More pressure on d5."],
        ["dxc4", "best", "Black takes, hoping for …b5."],
        ["a4", "best", "Stop …b5 so Black can't keep the pawn."],
        ["Bf5", "best", "Plan e3 and Bxc4, then O-O."],
      ] },
      { name: "Albin Countergambit", after: "d4 d5 c4", moves: [
        ["e5", "dubious", "Aggressive but risky for Black."],
        ["dxe5", "best", "Take the pawn."],
        ["d4", "best", "Black's pawn wedges into your position."],
        ["Nf3", "best", "Develop. Avoid e3?, which runs into the Lasker Trap."],
        ["Nc6", "best", "Plan g3, Bg2, O-O, Nbd2 — keep the extra pawn."],
      ] },
      { name: "Indian setups: first steps", after: "d4", moves: [
        ["Nf6", "good", "An Indian defence."],
        ["c4", "best", "Still take space with c4."],
      ] },
    ]
  },
  {
    id: "ruy-lopez", name: "Ruy Lopez", userSide: "white", moves: "1. e4 e5 2. Nf3 Nc6 3. Bb5",
    intro: "The Spanish Game, played at every level for 500 years. Your bishop pressures the knight that defends e5, and you build a lasting edge.",
    lines: [
      { name: "Closed Ruy Lopez", moves: [
        ["e4", "best", "Grabs the centre and opens lines for your queen and bishop."],
        ["e5", "best", "Black claims the centre too."],
        ["Nf3", "best", "Develops and attacks the e5 pawn."],
        ["Nc6", "best", "Black defends e5 with a knight."],
        ["Bb5", "best", "The Ruy Lopez: attack the knight that defends e5. The pressure lasts for many moves."],
        ["a6", "best", "The Morphy Defence: Black asks the bishop what it wants."],
        ["Ba4", "best", "Keep the bishop and keep the pressure. Taking on c6 is a different plan (the Exchange)."],
        ["Nf6", "best", "Black develops and attacks e4."],
        ["O-O", "best", "Castle. e4 is not really hanging: after …Nxe4, Re1 and d4 win it back with a great position."],
        ["Be7", "best", "Black calmly prepares to castle."],
        ["Re1", "best", "Protect e4. Now Bxc6 followed by Nxe5 is a real threat."],
        ["b5", "best", "Black kicks the bishop before it can take on c6."],
        ["Bb3", "best", "The bishop retreats to a great diagonal, aiming at f7."],
        ["d6", "best", "Black supports e5."],
        ["c3", "best", "Prepare d4 and keep a retreat square on c2 for your bishop."],
        ["O-O", "best", "Black castles. Your plan: h3 to stop …Bg4, then d4 for the classic Ruy Lopez centre."]
      ] },
      { name: "Exchange Variation", after: "e4 e5 Nf3 Nc6 Bb5 a6", moves: [
        ["Bxc6", "good", "The Exchange Variation: give up the bishop to damage Black's pawn structure."],
        ["dxc6", "best", "Black recaptures toward the centre and opens a line for the c8 bishop."],
        ["O-O", "best", "Castle first. Now Nxe5 is a real threat, because the e5 pawn has lost its defender."],
        ["f6", "best", "Black protects e5 with a pawn."],
        ["d4", "best", "Open the centre. In the endgame your healthy 4-against-3 pawn majority on the kingside is a long-term plus."]
      ] },
      { name: "Berlin Defence", after: "e4 e5 Nf3 Nc6 Bb5", moves: [
        ["Nf6", "good", "The Berlin: Black attacks e4 right away."],
        ["O-O", "best", "Castle and don't worry about e4."],
        ["Nxe4", "best", "Black takes the pawn."],
        ["d4", "best", "Open the centre and use the e-file against Black's uncastled king."],
        ["Nd6", "best", "The knight retreats and attacks your bishop."],
        ["Bxc6", "best", "Trade the bishop first."],
        ["dxc6", "best", "Black recaptures."],
        ["dxe5", "best", "Kick the knight with your pawn."],
        ["Nf5", "best", "The knight goes to f5."],
        ["Qxd8+", "best", "Trade queens: the famous Berlin endgame. Black can no longer castle, and you have the healthy kingside pawn majority."]
      ] },
      { name: "Steinitz Defence", after: "e4 e5 Nf3 Nc6 Bb5", moves: [
        ["d6", "good", "Solid but a little passive: Black defends e5 with a pawn."],
        ["d4", "best", "Hit the centre right away."],
        ["Bd7", "best", "Black breaks the pin on the c6 knight."],
        ["Nc3", "best", "Develop and keep the pressure on e5. You have more space and an easy game."]
      ] }
    ]
  },
  {
    id: "scotch", name: "Scotch Game", userSide: "white", moves: "1. e4 e5 2. Nf3 Nc6 3. d4",
    intro: "Open the centre on move three. Easy to learn, clear plans, and Black has fewer tricky ways to play than in the Ruy Lopez.",
    lines: [
      { name: "Classical Scotch", moves: [
        ["e4", "best", "Grabs the centre."],
        ["e5", "best", "Black claims the centre too."],
        ["Nf3", "best", "Develops and attacks e5."],
        ["Nc6", "best", "Black defends e5."],
        ["d4", "best", "The Scotch: open the centre at once."],
        ["exd4", "best", "Black takes — almost forced, or you win space with d5."],
        ["Nxd4", "best", "Recapture with a strong central knight."],
        ["Bc5", "best", "Black attacks the d4 knight."],
        ["Be3", "best", "Defend the knight and develop at the same time."],
        ["Qf6", "best", "Black piles up on d4."],
        ["c3", "best", "Solid support for the knight."],
        ["Nge7", "best", "Black develops. Your plan: Bc4, O-O and Nd2 — free, easy development."]
      ] },
      { name: "Schmid Variation", after: "e4 e5 Nf3 Nc6 d4 exd4 Nxd4", moves: [
        ["Nf6", "good", "Black attacks e4 instead."],
        ["Nxc6", "best", "Trade first, so Black's pawns get split."],
        ["bxc6", "best", "Black recaptures toward the centre."],
        ["e5", "best", "Kick the f6 knight with tempo."],
        ["Qe7", "best", "Black pins your e5 pawn against your king."],
        ["Qe2", "best", "Unpin. This is the Mieses Variation."],
        ["Nd5", "best", "The knight jumps to d5."],
        ["c4", "best", "Kick it again. You have space and a clear plan: g3, Bg2 and O-O."]
      ] },
      { name: "Knight trade", after: "e4 e5 Nf3 Nc6 d4 exd4 Nxd4", moves: [
        ["Nxd4", "good", "Black trades knights."],
        ["Qxd4", "best", "Recapture with the queen. It is strong in the centre and hard to chase. Next Nc3, Be3 and O-O-O."]
      ] }
    ]
  },
  {
    id: "kings-gambit", name: "King's Gambit", userSide: "white", moves: "1. e4 e5 2. f4",
    intro: "The romantic attacking opening. You give a pawn on move two to open the f-file and grab the centre.",
    lines: [
      { name: "Kieseritzky Gambit", moves: [
        ["e4", "best", "Grabs the centre."],
        ["e5", "best", "Black claims the centre too."],
        ["f4", "gambit", "Offer a pawn to open the f-file and win the centre with d4. Stockfish rates the King's Gambit about −0.5 for you, so it is a fighting choice rather than the safest one: you get quick play in return."],
        ["exf4", "best", "Black accepts the pawn."],
        ["Nf3", "best", "Stop …Qh4+ and prepare d4."],
        ["g5", "good", "Black defends the extra pawn on f4."],
        ["h4", "best", "Undermine the g5 pawn right away."],
        ["g4", "best", "Black kicks your knight."],
        ["Ne5", "best", "The Kieseritzky: the knight jumps to a strong central square. Next d4 and Bxf4 win the pawn back."]
      ] },
      { name: "Modern Defence …d5", after: "e4 e5 f4 exf4 Nf3", moves: [
        ["d5", "best", "Black returns the pawn to free their game — the most solid answer."],
        ["exd5", "best", "Take it."],
        ["Nf6", "best", "Black develops and attacks d5."],
        ["Bb5+", "good", "Check first, so Black can't simply recapture."],
        ["c6", "best", "Black blocks the check."],
        ["dxc6", "best", "Take."],
        ["bxc6", "best", "Black recaptures."],
        ["Bc4", "best", "The bishop aims at f7. Plan: d4, O-O and Bxf4 to win back the pawn."]
      ] },
      { name: "Declined with …Bc5", after: "e4 e5 f4", moves: [
        ["Bc5", "good", "Black declines and aims at g1 to stop you castling."],
        ["Nf3", "best", "Develop first — this also guards against …Qh4+."],
        ["d6", "best", "Black supports e5."],
        ["c3", "best", "Prepare d4 to kick the bishop and build a big centre."]
      ] },
      { name: "Trap: don't take on e5", after: "e4 e5 f4 Bc5", moves: [
        ["fxe5", "blunder", "Greedy! This opens the diagonal to your king."],
        ["Qh4+", "best", "Check — and your e4 pawn is hanging."],
        ["g3", "only", "You block the check."],
        ["Qxe4+", "best", "Check again, and now the queen also hits your rook."],
        ["Qe2", "only", "You block."],
        ["Qxh1", "best", "Black wins the rook. Lesson: after …Bc5, play Nf3 first."]
      ] }
    ]
  },
  {
    id: "london", name: "London System", userSide: "white", moves: "1. d4 2. Bf4 3. e3",
    intro: "One setup against almost everything: pawns on d4, e3 and c3, bishop on f4. Very little theory and a safe, solid game.",
    lines: [
      { name: "London against …d5 and …c5", moves: [
        ["d4", "best", "Claim the centre."],
        ["d5", "best", "Black mirrors you."],
        ["Bf4", "best", "The London: get the bishop out before e3 locks it in."],
        ["Nf6", "best", "Black develops."],
        ["e3", "best", "Solid pawn chain — your f4 bishop is already outside it."],
        ["c5", "best", "Black's most testing reply: attack d4."],
        ["c3", "best", "Support d4. Pawns on c3, d4 and e3 form the London triangle."],
        ["Nc6", "best", "Black develops."],
        ["Nd2", "best", "Knight to d2, so f3 stays free for the other knight."],
        ["e6", "best", "Black plays solid."],
        ["Ngf3", "best", "Plan: Bd3, O-O, then Ne5 and a kingside attack."]
      ] },
      { name: "London against …g6", after: "d4", moves: [
        ["Nf6", "good", "Black delays …d5."],
        ["Bf4", "best", "The same setup works against almost everything."],
        ["g6", "good", "Black goes for a fianchetto."],
        ["e3", "best", "Keep the solid structure."],
        ["Bg7", "best", "The bishop goes to the long diagonal."],
        ["Nf3", "best", "Develop."],
        ["O-O", "best", "Black castles."],
        ["Be2", "best", "Plan: O-O, h3 so your f4 bishop has a retreat, and c4 later."]
      ] },
      { name: "Meeting …Qb6", after: "d4 d5 Bf4", moves: [
        ["c5", "good", "Black hits the centre straight away."],
        ["e3", "best", "Stay solid."],
        ["Nc6", "best", "Black develops."],
        ["c3", "best", "Support d4."],
        ["Qb6", "good", "Black attacks b2 — your bishop left it undefended."],
        ["Qb3", "best", "Offer a queen trade. If …Qxb3, axb3 opens the a-file for your rook. Don't let b2 fall."]
      ] }
    ]
  },
  {
    id: "english", name: "English Opening", userSide: "white", moves: "1. c4",
    intro: "Control the centre from the side. Flexible and positional — you often get a Sicilian with an extra move.",
    lines: [
      { name: "Reversed Sicilian", moves: [
        ["c4", "best", "The English: control d5 from the side."],
        ["e5", "best", "Black takes the centre."],
        ["Nc3", "best", "More control of d5."],
        ["Nf6", "best", "Black develops."],
        ["g3", "best", "Fianchetto: the bishop will rule the long diagonal."],
        ["d5", "good", "Black grabs space."],
        ["cxd5", "best", "Trade your side pawn for Black's centre pawn."],
        ["Nxd5", "best", "Black recaptures."],
        ["Bg2", "best", "The bishop hits the d5 knight and the b7 pawn."],
        ["Nb6", "best", "The knight retreats."],
        ["Nf3", "best", "Develop. Plan: O-O, d3, then a3 and b4 on the queenside."]
      ] },
      { name: "Symmetrical English", after: "c4", moves: [
        ["c5", "good", "Black copies you."],
        ["Nc3", "best", "Develop toward d5."],
        ["Nc6", "best", "Black mirrors."],
        ["g3", "best", "Prepare the fianchetto."],
        ["g6", "best", "Black does the same."],
        ["Bg2", "best", "Your bishop takes the long diagonal."],
        ["Bg7", "best", "Black mirrors. Plan: Nf3, O-O, d3 and a quick a3–b4."]
      ] },
      { name: "Mikenas Attack", after: "c4", moves: [
        ["Nf6", "good", "A flexible reply."],
        ["Nc3", "best", "Develop."],
        ["e6", "good", "Black prepares …d5 or …Bb4."],
        ["e4", "best", "Grab the centre — the Mikenas idea."],
        ["d5", "best", "Black strikes back."],
        ["e5", "best", "Kick the knight and gain space."]
      ] }
    ]
  },
  {
    id: "french", name: "French Defence", userSide: "black", moves: "1. e4 e6",
    intro: "A solid, strategic defence. You build a strong pawn chain and attack the base of White's centre.",
    lines: [
      { name: "Advance Variation", moves: [
        ["e4", "good", "White's most popular first move."],
        ["e6", "best", "The French: prepare …d5 with a solid pawn chain."],
        ["d4", "best", "White takes the full centre."],
        ["d5", "best", "Strike at e4."],
        ["e5", "best", "The Advance: White grabs space."],
        ["c5", "best", "Hit the base of White's pawn chain at d4 — the key French idea."],
        ["c3", "best", "White supports d4."],
        ["Nc6", "best", "More pressure on d4."],
        ["Nf3", "best", "White defends d4 again."],
        ["Qb6", "best", "A third attacker on d4, and b2 is hit too. Plan: …Bd7, …Nge7 and …Nf5."]
      ] },
      { name: "Exchange Variation", after: "e4 e6 d4 d5", moves: [
        ["exd5", "good", "White makes it symmetrical and quiet."],
        ["exd5", "best", "Recapture. Your c8 bishop is free now."],
        ["Bd3", "best", "White develops."],
        ["Bd6", "best", "Mirror and develop. Plan: …Nf6, …O-O, …Re8 — an easy game."]
      ] },
      { name: "Winawer Variation", after: "e4 e6 d4 d5", moves: [
        ["Nc3", "best", "White defends e4 with a knight."],
        ["Bb4", "best", "The Winawer: pin the knight that defends e4."],
        ["e5", "best", "White gains space."],
        ["c5", "best", "Same idea: hit d4."],
        ["a3", "best", "White asks the bishop."],
        ["Bxc3+", "best", "Take — White's pawns get doubled."],
        ["bxc3", "best", "White recaptures."],
        ["Ne7", "best", "Develop. Plan: …Qc7, …Nbc6, and …b6 with …Ba6 to trade your bad bishop."]
      ] },
      { name: "Tarrasch Variation", after: "e4 e6 d4 d5", moves: [
        ["Nd2", "good", "The Tarrasch: the knight defends e4 but keeps the c-pawn free."],
        ["c5", "best", "Hit the centre right away."],
        ["exd5", "best", "White exchanges."],
        ["Qxd5", "best", "Recapture with the queen. It is safe: the knight is on d2, so it can't come to c3 to chase it."],
        ["Ngf3", "best", "White develops."],
        ["cxd4", "best", "Trade pawns."],
        ["Bc4", "best", "White hits your queen."],
        ["Qd6", "best", "A safe square. Plan: …Nf6, …Be7, …O-O."]
      ] }
    ]
  },
  {
    id: "caro-kann", name: "Caro-Kann Defence", userSide: "black", moves: "1. e4 c6",
    intro: "Rock-solid against 1. e4. You support …d5 with a pawn and keep your light-squared bishop free.",
    lines: [
      { name: "Classical Variation", moves: [
        ["e4", "good", "White's most popular first move."],
        ["c6", "best", "The Caro-Kann: prepare …d5 and keep your light bishop free."],
        ["d4", "best", "White takes the centre."],
        ["d5", "best", "Hit e4."],
        ["Nc3", "best", "White defends e4."],
        ["dxe4", "best", "Take."],
        ["Nxe4", "best", "White recaptures."],
        ["Bf5", "best", "The Classical: develop the bishop outside your pawn chain, with tempo on the knight."],
        ["Ng3", "best", "White chases your bishop."],
        ["Bg6", "best", "Retreat to safety."],
        ["h4", "best", "White threatens h5 to trap the bishop."],
        ["h6", "best", "Make room: if h5, your bishop drops back to h7."]
      ] },
      { name: "Advance Variation", after: "e4 c6 d4 d5", moves: [
        ["e5", "good", "White gains space."],
        ["Bf5", "best", "Develop the bishop before …e6 locks it in."],
        ["Nf3", "best", "White develops."],
        ["e6", "best", "Now your pawn chain is solid."],
        ["Be2", "best", "White develops."],
        ["c5", "best", "Hit d4. Plan: …Nc6 and …Qb6."]
      ] },
      { name: "Exchange Variation", after: "e4 c6 d4 d5", moves: [
        ["exd5", "good", "White makes it symmetrical."],
        ["cxd5", "best", "Recapture."],
        ["Bd3", "best", "White's bishop eyes h7."],
        ["Nc6", "best", "Develop and pressure d4."],
        ["c3", "best", "White supports d4."],
        ["Nf6", "best", "Plan: …Bg4, …e6 and …Bd6 — close to equal and easy to play."]
      ] }
    ]
  },
  {
    id: "scandinavian", name: "Scandinavian Defence", userSide: "black", moves: "1. e4 d5",
    intro: "Challenge e4 on move one. Simple plans, few surprises, and you choose the kind of game.",
    lines: [
      { name: "Main line …Qa5", moves: [
        ["e4", "good", "White's most popular first move."],
        ["d5", "best", "The Scandinavian: challenge e4 immediately. Stockfish gives White a small edge here (as it does in most defences), but the lines are easy to learn."],
        ["exd5", "best", "White takes."],
        ["Qxd5", "best", "Recapture with the queen."],
        ["Nc3", "best", "White gains time by attacking your queen."],
        ["Qa5", "best", "The main retreat: the queen stays active and pins the c3 knight later with …Bb4."],
        ["d4", "best", "White takes the centre."],
        ["Nf6", "best", "Develop."],
        ["Nf3", "best", "White develops."],
        ["c6", "best", "Give your queen a retreat and control b5 and d5."],
        ["Bc4", "best", "White develops."],
        ["Bf5", "best", "Develop outside your pawn chain. Plan: …e6, …Nbd7 and …Bb4."]
      ] },
      { name: "Modern …Qd6", after: "e4 d5 exd5 Qxd5 Nc3", moves: [
        ["Qd6", "good", "The modern retreat: solid and safe."],
        ["d4", "best", "White takes the centre."],
        ["Nf6", "best", "Develop."],
        ["Nf3", "best", "White develops."],
        ["a6", "best", "Stop Nb5 hitting your queen. Plan: …Bg4 or …g6 and …Bg7."]
      ] },
      { name: "…Nf6 gambit-style", after: "e4 d5 exd5", moves: [
        ["Nf6", "good", "Win the pawn back later with the knight."],
        ["d4", "best", "White holds the extra pawn for now."],
        ["Nxd5", "best", "Take it back."],
        ["c4", "best", "White kicks the knight."],
        ["Nb6", "best", "Retreat. Plan: …g6 and …Bg7 to pressure d4."]
      ] }
    ]
  },
  {
    id: "kings-indian", name: "King's Indian Defence", userSide: "black", moves: "1. d4 Nf6 2. c4 g6",
    intro: "Let White build a big centre, then strike it with …e5 or …c5. A fighting defence played by Fischer and Kasparov.",
    lines: [
      { name: "Classical Variation", moves: [
        ["d4", "good", "White claims the centre."],
        ["Nf6", "best", "Flexible: control e4."],
        ["c4", "best", "White takes more space."],
        ["g6", "best", "Prepare the fianchetto."],
        ["Nc3", "best", "White develops."],
        ["Bg7", "best", "Your bishop will press the long diagonal."],
        ["e4", "best", "White builds a big centre."],
        ["d6", "best", "Restrain e5 and prepare …e5 yourself."],
        ["Nf3", "best", "White develops."],
        ["O-O", "best", "Castle into safety."],
        ["Be2", "best", "White develops."],
        ["e5", "best", "The King's Indian strike: fight for the dark squares in the centre."]
      ] },
      { name: "Sämisch Variation", after: "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6", moves: [
        ["f3", "good", "The Sämisch: rock-solid e4, planning Be3, Qd2 and O-O-O."],
        ["O-O", "best", "Castle."],
        ["Be3", "best", "White develops."],
        ["c5", "best", "Hit d4 at once. Stockfish's top choice (about −0.3, close to equal): if the centre opens, your g7 bishop bites down the long diagonal. The older 6…e5 lets White close the centre with an edge (about −0.9)."]
      ] },
      { name: "Fianchetto Variation", after: "d4 Nf6 c4 g6", moves: [
        ["Nf3", "good", "White keeps it flexible."],
        ["Bg7", "best", "Fianchetto."],
        ["g3", "best", "White fianchettoes too."],
        ["O-O", "best", "Castle."],
        ["Bg2", "best", "White develops."],
        ["d6", "best", "Prepare …Nbd7 and …e5."],
        ["O-O", "best", "White castles. Plan: …Nbd7 and …e5, or …Nc6 and …a6."]
      ] }
    ]
  },
  {
    id: "nimzo-indian", name: "Nimzo-Indian Defence", userSide: "black", moves: "1. d4 Nf6 2. c4 e6 3. Nc3 Bb4",
    intro: "One of the most respected defences to 1. d4. You pin White's knight and fight for e4 with your pieces.",
    lines: [
      { name: "Rubinstein Variation", moves: [
        ["d4", "good", "White claims the centre."],
        ["Nf6", "best", "Control e4."],
        ["c4", "best", "White takes more space."],
        ["e6", "best", "Prepare …Bb4 or …d5."],
        ["Nc3", "best", "White prepares e4."],
        ["Bb4", "best", "The Nimzo: pin the knight so e4 is harder to play."],
        ["e3", "best", "The Rubinstein: quiet and solid."],
        ["O-O", "best", "Castle."],
        ["Bd3", "best", "White develops."],
        ["d5", "best", "Claim the centre. Plan: …c5 and …Nc6."]
      ] },
      { name: "Classical Variation", after: "d4 Nf6 c4 e6 Nc3 Bb4", moves: [
        ["Qc2", "good", "White avoids doubled pawns."],
        ["O-O", "best", "Castle first."],
        ["a3", "best", "White asks the bishop."],
        ["Bxc3+", "best", "Take the knight."],
        ["Qxc3", "best", "White recaptures with the queen."],
        ["b6", "best", "Fianchetto your bishop to fight for e4."]
      ] },
      { name: "Queen's Indian (after 3. Nf3)", after: "d4 Nf6 c4 e6", moves: [
        ["Nf3", "good", "White avoids the Nimzo."],
        ["b6", "best", "The Queen's Indian: your bishop will fight for e4 from the side."],
        ["g3", "best", "White fianchettoes."],
        ["Ba6", "best", "Hit c4 — the modern main line."]
      ] }
    ]
  },
  {
    id: "slav", name: "Slav Defence", userSide: "black", moves: "1. d4 d5 2. c4 c6",
    intro: "Meet the Queen's Gambit with a solid pawn on c6. You keep your light-squared bishop free to develop.",
    lines: [
      { name: "Main line", moves: [
        ["d4", "good", "White claims the centre."],
        ["d5", "best", "Claim the centre too."],
        ["c4", "best", "The Queen's Gambit."],
        ["c6", "best", "The Slav: support d5 and keep the c8 bishop free."],
        ["Nf3", "best", "White develops."],
        ["Nf6", "best", "Develop."],
        ["Nc3", "best", "White adds pressure on d5."],
        ["dxc4", "best", "Take the pawn."],
        ["a4", "best", "White stops …b5."],
        ["Bf5", "best", "Develop outside the chain. Plan: …e6, …Bb4 and …O-O."]
      ] },
      { name: "Exchange Variation", after: "d4 d5 c4 c6", moves: [
        ["cxd5", "good", "White makes it symmetrical."],
        ["cxd5", "best", "Recapture."],
        ["Nc3", "best", "White develops."],
        ["Nf6", "best", "Develop."],
        ["Bf4", "best", "White develops."],
        ["Nc6", "best", "Develop. Equal and solid."]
      ] },
      { name: "Quiet 4. e3", after: "d4 d5 c4 c6 Nf3 Nf6", moves: [
        ["e3", "good", "White plays quietly."],
        ["Bf5", "best", "Get the bishop out before …e6. Plan: …e6, …Nbd7 and …Bd6."]
      ] }
    ]
  },
  {
    id: "pirc", name: "Pirc Defence", userSide: "black", moves: "1. e4 d6 2. d4 Nf6 3. Nc3 g6",
    intro: "A hypermodern answer to 1. e4: let White build a centre, then attack it from the side with your bishop on g7.",
    lines: [
      { name: "Against the 150 Attack", moves: [
        ["e4", "good", "White's most popular first move."],
        ["d6", "best", "The Pirc: let White take the centre, then attack it."],
        ["d4", "best", "White builds the centre."],
        ["Nf6", "best", "Attack e4."],
        ["Nc3", "best", "White defends e4."],
        ["g6", "best", "Prepare to put your bishop on g7, aimed at d4."],
        ["Be3", "good", "White plans Qd2 and Bh6 to trade your best bishop."],
        ["Bg7", "best", "Fianchetto."],
        ["Qd2", "best", "White lines up Bh6."],
        ["c6", "best", "Prepare …b5 — counterplay on the queenside while White goes for your king."]
      ] },
      { name: "Austrian Attack", after: "e4 d6 d4 Nf6 Nc3 g6", moves: [
        ["f4", "good", "The Austrian Attack: a huge pawn centre."],
        ["Bg7", "best", "Fianchetto."],
        ["Nf3", "best", "White develops."],
        ["O-O", "best", "Castle. Next …c5 to hit the centre before it rolls forward."]
      ] },
      { name: "Classical Variation", after: "e4 d6 d4 Nf6 Nc3 g6", moves: [
        ["Nf3", "good", "Quiet and solid."],
        ["Bg7", "best", "Fianchetto."],
        ["Be2", "best", "White develops."],
        ["O-O", "best", "Castle."],
        ["O-O", "best", "White castles. Plan: …c6, …Nbd7 and …e5."]
      ] }
    ]
  },
  {
    id: "modern", name: "Modern Defence", userSide: "black", moves: "1. e4 g6",
    intro: "Fianchetto first and decide later. Very flexible: you fight the centre with your g7 bishop and quick queenside play.",
    lines: [
      { name: "Main line …a6", moves: [
        ["e4", "good", "White's most popular first move."],
        ["g6", "best", "The Modern: put the bishop on g7 before anything else."],
        ["d4", "best", "White takes the centre."],
        ["Bg7", "best", "Your bishop aims at d4."],
        ["Nc3", "best", "White develops."],
        ["d6", "best", "Control e5."],
        ["Be3", "good", "White plans Qd2 and Bh6."],
        ["a6", "best", "Prepare …b5."],
        ["Qd2", "best", "White continues the plan."],
        ["b5", "best", "Grab queenside space. Plan: …Bb7, …Nd7, …c5."]
      ] },
      { name: "Against f4", after: "e4 g6 d4 Bg7 Nc3 d6", moves: [
        ["f4", "good", "White builds a big centre."],
        ["a6", "best", "Stockfish's choice: prepare …b5 and …Bb7, so you can attack White's big centre from the side."],
        ["Nf3", "best", "White develops."],
        ["b5", "best", "Grab queenside space."],
        ["Bd3", "best", "White develops and guards e4."],
        ["Nd7", "best", "Develop the knight. Next …Bb7 and …c5 to hit d4. White has more space (Stockfish about +0.7), so stay patient and strike at the centre."]
      ] }
    ]
  },
  {
    id: "alekhine", name: "Alekhine's Defence", userSide: "black", moves: "1. e4 Nf6",
    intro: "Provoke White's pawns forward, then attack the overextended centre. Surprising and fun.",
    lines: [
      { name: "Modern Variation", moves: [
        ["e4", "good", "White's most popular first move."],
        ["Nf6", "best", "Alekhine's Defence: attack e4 and invite White's pawns forward."],
        ["e5", "best", "White chases the knight."],
        ["Nd5", "best", "The knight jumps to the centre."],
        ["d4", "best", "White builds the centre."],
        ["d6", "best", "Hit e5 — the big centre is your target."],
        ["Nf3", "best", "The Modern Variation: White supports e5."],
        ["Bg4", "best", "Pin the knight that defends e5."],
        ["Be2", "best", "White breaks the pin."],
        ["e6", "best", "Solid. Plan: …Be7, …O-O and …c5 or …Nc6."]
      ] },
      { name: "Exchange Variation", after: "e4 Nf6 e5 Nd5 d4 d6", moves: [
        ["c4", "good", "White grabs space with tempo."],
        ["Nb6", "best", "The knight retreats."],
        ["exd6", "best", "White exchanges."],
        ["cxd6", "best", "Recapture toward the centre. Plan: …g6, …Bg7, …O-O and pressure on d4."]
      ] }
    ]
  },
  {
    id: "nimzowitsch", name: "Nimzowitsch Defence", userSide: "black", moves: "1. e4 Nc6",
    intro: "An offbeat reply: develop the knight and pressure d4. Most opponents won't know the theory.",
    lines: [
      { name: "Main line …d5", moves: [
        ["e4", "good", "White's most popular first move."],
        ["Nc6", "best", "The Nimzowitsch: develop and pressure d4."],
        ["d4", "best", "White takes the centre."],
        ["d5", "best", "Hit e4."],
        ["e5", "best", "White gains space."],
        ["Bf5", "best", "Develop outside the pawn chain."],
        ["Nf3", "best", "White develops."],
        ["e6", "best", "A solid chain. Plan: …Nge7 and …f6 to attack e5."]
      ] },
      { name: "Against 2. Nf3", after: "e4 Nc6", moves: [
        ["Nf3", "good", "White develops."],
        ["d6", "best", "Flexible."],
        ["d4", "best", "White takes the centre."],
        ["Nf6", "best", "Develop with pressure on e4."]
      ] }
    ]
  },
  {
    id: "petrov", name: "Petrov Defence", userSide: "black", moves: "1. e4 e5 2. Nf3 Nf6",
    intro: "One of the most solid answers to 1. e4. Instead of defending e5, you attack e4. Learn one simple rule (kick the knight with …d6 before taking on e4) and a clear plan against every White try.",
    lines: [
      { name: "Classical main line: 5.d4", moves: [
        ["e4", "good", "White takes the centre and opens lines for the queen and the f1 bishop."],
        ["e5", "best", "Claim the centre with a pawn of your own. It stops d4 from being easy and frees your f8 bishop."],
        ["Nf3", "best", "White develops with a threat: the knight attacks your e5 pawn."],
        ["Nf6", "best", "The Petrov. Instead of defending e5, attack e4. If White takes on e5, you take on e4 and the material stays level."],
        ["Nxe5", "best", "White takes the pawn. This is the main line."],
        ["d6", "best", "The key rule of the Petrov: kick the knight first. Taking on e4 straight away (3…Nxe4?) runs into 4.Qe2, and the pinned knight can cost you the queen."],
        ["Nf3", "best", "The knight retreats to its best square."],
        ["Nxe4", "best", "Now take the pawn back. Material is level and your knight sits actively in the centre."],
        ["d4", "best", "White takes the centre and prepares Bd3 to challenge your knight."],
        ["d5", "best", "Support the knight on e4 with a pawn. It is now hard to kick out, and your position mirrors White's."],
        ["Bd3", "best", "White develops with an attack on your knight."],
        ["Nc6", "best", "Develop and press on d4. The knight also eyes b4, where it can chase the d3 bishop."],
        ["O-O", "best", "White castles."],
        ["Be7", "best", "Develop and get ready to castle. The bishop also covers g5 and h4 against any attack."],
        ["c4", "best", "White attacks d5, the pawn that holds your e4 knight."],
        ["Nb4", "best", "Hit the d3 bishop. White must spend a move, and the pressure on d5 drops."],
        ["Be2", "best", "The bishop retreats but keeps watch over the kingside."],
        ["O-O", "best", "Castle. Your king is safe, and the rook joins the game."],
        ["Nc3", "best", "White adds a third attacker to d5 and challenges your e4 knight."],
        ["Bf5", "best", "Develop with a purpose: the bishop supports the e4 knight and controls the b1-h7 diagonal."],
        ["a3", "best", "White kicks your b4 knight."],
        ["Nxc3", "best", "Trade first, so you are not pushed back. After bxc3 White's pawns are slightly weaker."],
        ["bxc3", "best", "White recaptures towards the centre."],
        ["Nc6", "best", "The knight goes back to its natural square and presses d4 again."],
        ["Re1", "best", "White puts the rook on the open e-file."],
        ["Re8", "best", "Meet it with your own rook. The e-file will not belong to White alone."],
        ["Bf4", "best", "White develops the last minor piece."],
        ["dxc4", "best", "Release the tension: take the pawn so that the c4 square is clear and White's pawn centre is reduced."],
        ["Bxc4", "best", "White recaptures."],
        ["Bd6", "best", "Challenge White's best bishop. Trading it removes White's most active piece. The position is equal and easy to play."]
      ] },
      { name: "Trap: don't copy White", after: "e4 e5 Nf3 Nf6 Nxe5", moves: [
        ["Nxe4", "dubious", "Copying White looks natural, but now your knight is on the same file as your king. Stockfish: after 4.Qe2 White is clearly better (about +0.8)."],
        ["Qe2", "best", "The queen lines up on the e-file. If your e4 knight moves, White's queen gives a discovered check."],
        ["Nf6", "blunder", "This retreat loses the queen."],
        ["Nc6+", "best", "A discovered check from the queen, and the knight attacks your queen on d8. You lose the queen. Remember: kick the knight with 3…d6 first."]
      ] }
    ]
  },
  {
    id: "philidor", name: "Philidor Defence", userSide: "black", moves: "1. e4 e5 2. Nf3 d6",
    intro: "Defend e5 with a pawn and build a compact, solid position. Simple plans and few forcing lines.",
    lines: [
      { name: "Lion setup", moves: [
        ["e4", "good", "White's most popular first move."],
        ["e5", "best", "Claim the centre."],
        ["Nf3", "best", "White attacks e5."],
        ["d6", "best", "The Philidor: defend e5 with a pawn."],
        ["d4", "best", "White strikes the centre."],
        ["Nf6", "best", "Attack e4."],
        ["Nc3", "best", "White defends e4."],
        ["Nbd7", "best", "Keep your pawn on e5."],
        ["Bc4", "best", "White aims at f7."],
        ["Be7", "best", "Calm development. Plan: …O-O, …c6 and …Qc7."]
      ] },
      { name: "Exchange line", after: "e4 e5 Nf3 d6 d4", moves: [
        ["exd4", "good", "Give up the centre for free piece play."],
        ["Nxd4", "best", "White recaptures."],
        ["Nf6", "best", "Attack e4."],
        ["Nc3", "best", "White defends."],
        ["Be7", "best", "Plan: …O-O, …Re8 and …Bf8."]
      ] }
    ]
  },
  {
    id: "two-knights", name: "Two Knights Defence", userSide: "black", moves: "1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6",
    intro: "Meet the Italian Game with active counterplay. You must know the Ng5 attack and the Fried Liver.",
    lines: [
      { name: "Main line against Ng5", moves: [
        ["e4", "good", "White's most popular first move."],
        ["e5", "best", "Claim the centre."],
        ["Nf3", "best", "White attacks e5."],
        ["Nc6", "best", "Defend e5."],
        ["Bc4", "best", "The Italian: White aims at f7."],
        ["Nf6", "best", "The Two Knights: counterattack e4."],
        ["Ng5", "good", "White attacks f7 twice."],
        ["d5", "best", "Block the bishop's diagonal."],
        ["exd5", "best", "White takes."],
        ["Na5", "best", "Don't recapture! Hit the bishop instead."],
        ["Bb5+", "best", "White checks."],
        ["c6", "best", "Block with tempo."],
        ["dxc6", "best", "White takes."],
        ["bxc6", "best", "Recapture."],
        ["Be2", "best", "The bishop retreats."],
        ["h6", "best", "Kick the knight. You are a pawn down but far ahead in development."]
      ] },
      { name: "Fried Liver: what not to do", after: "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5", moves: [
        ["Nxd5", "blunder", "Recapturing looks natural, but f7 is now weak."],
        ["Nxf7", "gambit", "The Fried Liver: White sacrifices the knight."],
        ["Kxf7", "only", "You take."],
        ["Qf3+", "best", "Check, and the d5 knight is attacked."],
        ["Ke6", "only", "Your king must defend the knight."],
        ["Nc3", "best", "Your king is stuck in the centre under fire. Lesson: play 5…Na5."]
      ] },
      { name: "Against quiet d3", after: "e4 e5 Nf3 Nc6 Bc4 Nf6", moves: [
        ["d3", "good", "White plays quietly."],
        ["Bc5", "best", "Develop. Plan: …d6, …O-O, …a6."]
      ] }
    ]
  },
  {
    id: "sicilian-dragon", name: "Sicilian Dragon", userSide: "black", moves: "1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6",
    intro: "The sharpest Sicilian. Your g7 bishop breathes fire down the long diagonal while both kings get attacked.",
    lines: [
      { name: "Yugoslav Attack", moves: [
        ["e4", "good", "White's most popular first move."],
        ["c5", "best", "The Sicilian."],
        ["Nf3", "best", "White prepares d4."],
        ["d6", "best", "Control e5."],
        ["d4", "best", "White opens the centre."],
        ["cxd4", "best", "Trade a side pawn for a centre pawn."],
        ["Nxd4", "best", "White recaptures."],
        ["Nf6", "best", "Attack e4."],
        ["Nc3", "best", "White defends."],
        ["g6", "best", "The Dragon: fianchetto the bishop."],
        ["Be3", "best", "The Yugoslav Attack begins."],
        ["Bg7", "best", "Fianchetto."],
        ["f3", "best", "White protects e4 and prepares g4."],
        ["O-O", "best", "Castle."],
        ["Qd2", "best", "White plans O-O-O and Bh6."],
        ["Nc6", "best", "Develop."],
        ["Bc4", "best", "White aims at f7 and stops …d5."],
        ["Bd7", "best", "Develop. Plan: …Rc8, …Ne5–c4 and a fast queenside attack."]
      ] },
      { name: "Classical 6. Be2", after: "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6", moves: [
        ["Be2", "good", "White plays the quiet Classical line."],
        ["Bg7", "best", "Fianchetto."],
        ["O-O", "best", "White castles."],
        ["O-O", "best", "Castle."],
        ["Be3", "best", "White develops."],
        ["Nc6", "best", "Develop. Plan: …a6 and …b5, or the …d5 break."]
      ] }
    ]
  },
  {
    id: "qgd-black", name: "Queen's Gambit Declined (as Black)", userSide: "black", moves: "1. d4 d5 2. c4 e6",
    intro: "The classical way to meet the Queen's Gambit. Keep d5 rock-solid — and win a piece with the Elephant Trap.",
    lines: [
      { name: "Orthodox main line", moves: [
        ["d4", "good", "White claims the centre."],
        ["d5", "best", "Claim the centre too."],
        ["c4", "best", "The Queen's Gambit."],
        ["e6", "best", "Decline: keep d5 rock-solid."],
        ["Nc3", "best", "More pressure on d5."],
        ["Nf6", "best", "Defend d5 again."],
        ["Bg5", "best", "White pins your knight."],
        ["Be7", "best", "Break the pin."],
        ["e3", "best", "White develops."],
        ["O-O", "best", "Castle."],
        ["Nf3", "best", "White develops."],
        ["h6", "best", "Ask the bishop. Plan: …b6 and …Bb7, or …Ne4 to trade pieces."]
      ] },
      { name: "Elephant Trap", after: "d4 d5 c4 e6 Nc3 Nf6 Bg5", moves: [
        ["Nbd7", "trap", "Set the trap: it looks like d5 can be won."],
        ["cxd5", "best", "White exchanges."],
        ["exd5", "best", "Recapture."],
        ["Nxd5", "blunder", "White grabs the pawn — and falls for it."],
        ["Nxd5", "best", "Give up your queen on purpose."],
        ["Bxd8", "best", "White takes the queen. The real mistake was 6.Nxd5 a move ago; now the trap springs."],
        ["Bb4+", "best", "Check!"],
        ["Qd2", "only", "White's only move."],
        ["Bxd2+", "best", "Take the queen back."],
        ["Kxd2", "only", "Forced."],
        ["Kxd8", "best", "You are a whole piece up."]
      ] },
      { name: "Exchange Variation", after: "d4 d5 c4 e6 Nc3 Nf6", moves: [
        ["cxd5", "good", "White exchanges early."],
        ["exd5", "best", "Recapture — your c8 bishop is free now."],
        ["Bg5", "best", "White pins."],
        ["c6", "best", "Solid. Plan: …Be7, …Nbd7, …O-O."]
      ] }
    ]
  },
  {
    id: "qga-black", name: "Queen's Gambit Accepted (as Black)", userSide: "black", moves: "1. d4 d5 2. c4 dxc4",
    intro: "Take the pawn, then give it back for quick, free development and a clear plan with …c5.",
    lines: [
      { name: "Main line", moves: [
        ["d4", "good", "White claims the centre."],
        ["d5", "best", "Claim the centre too."],
        ["c4", "best", "The Queen's Gambit."],
        ["dxc4", "best", "Accept: take the pawn, then develop freely."],
        ["Nf3", "best", "White develops."],
        ["Nf6", "best", "Develop."],
        ["e3", "best", "White prepares Bxc4."],
        ["e6", "best", "Free your f8 bishop."],
        ["Bxc4", "best", "White wins the pawn back."],
        ["c5", "best", "Hit d4. Plan: …a6, …b5 and …Bb7."]
      ] },
      { name: "Against 3. e4", after: "d4 d5 c4 dxc4", moves: [
        ["e4", "good", "White grabs the centre."],
        ["e5", "best", "Strike back at once."],
        ["Nf3", "best", "White develops."],
        ["exd4", "best", "Take."],
        ["Bxc4", "best", "White wins back c4."],
        ["Nc6", "best", "Develop and protect d4. Plan: …Bb4+ and …Nf6."]
      ] }
    ]
  },
  {
    id: "grunfeld", name: "Grünfeld Defence", userSide: "black", moves: "1. d4 Nf6 2. c4 g6 3. Nc3 d5",
    intro: "Let White build a big centre, then attack it with pawns and pieces. Dynamic and respected at the top level.",
    lines: [
      { name: "Exchange Variation", moves: [
        ["d4", "good", "White claims the centre."],
        ["Nf6", "best", "Control e4."],
        ["c4", "best", "White takes space."],
        ["g6", "best", "Prepare the fianchetto."],
        ["Nc3", "best", "White develops."],
        ["d5", "best", "The Grünfeld: hit the centre right away."],
        ["cxd5", "best", "The Exchange Variation."],
        ["Nxd5", "best", "Recapture."],
        ["e4", "best", "White chases the knight and builds a big centre."],
        ["Nxc3", "best", "Trade."],
        ["bxc3", "best", "White recaptures."],
        ["Bg7", "best", "Your bishop now hits c3 and d4."],
        ["Nf3", "best", "White develops."],
        ["c5", "best", "Attack the centre. Plan: …O-O, …Bg4, …Nc6 — pressure on d4."]
      ] },
      { name: "Against 4. Bf4", after: "d4 Nf6 c4 g6 Nc3 d5", moves: [
        ["Bf4", "good", "White develops the bishop."],
        ["Bg7", "best", "Fianchetto."],
        ["e3", "best", "White supports d4."],
        ["O-O", "best", "Castle; …c5 comes next."]
      ] }
    ]
  },
  {
    id: "queens-indian", name: "Queen's Indian Defence", userSide: "black", moves: "1. d4 Nf6 2. c4 e6 3. Nf3 b6",
    intro: "A calm, solid defence. Your bishop on b7 fights for the e4 square.",
    lines: [
      { name: "Fianchetto line", moves: [
        ["d4", "good", "White claims the centre."],
        ["Nf6", "best", "Control e4."],
        ["c4", "best", "White takes space."],
        ["e6", "best", "Prepare …b6 or …d5."],
        ["Nf3", "best", "White avoids the Nimzo."],
        ["b6", "best", "The Queen's Indian: fianchetto to fight for e4."],
        ["g3", "best", "White fianchettoes."],
        ["Bb7", "best", "Your bishop takes the long diagonal."],
        ["Bg2", "best", "White's bishop opposes it."],
        ["Be7", "best", "Develop."],
        ["O-O", "best", "White castles."],
        ["O-O", "best", "Castle. Plan: …d5 or …Ne4."]
      ] },
      { name: "Modern …Ba6", after: "d4 Nf6 c4 e6 Nf3 b6 g3", moves: [
        ["Ba6", "good", "The modern …Ba6: attack c4."],
        ["b3", "best", "White defends c4."],
        ["Bb4+", "best", "Check to disrupt."],
        ["Bd2", "best", "White blocks."],
        ["Be7", "best", "Retreat — White's bishop on d2 now stands awkwardly."]
      ] }
    ]
  },
  {
    id: "bogo-indian", name: "Bogo-Indian Defence", userSide: "black", moves: "1. d4 Nf6 2. c4 e6 3. Nf3 Bb4+",
    intro: "A solid, low-theory defence. A bishop check forces White to block, and you aim for a comfortable game.",
    lines: [
      { name: "Against 4. Bd2", moves: [
        ["d4", "good", "White claims the centre."],
        ["Nf6", "best", "Control e4."],
        ["c4", "best", "White takes space."],
        ["e6", "best", "Prepare …Bb4."],
        ["Nf3", "best", "White avoids the Nimzo."],
        ["Bb4+", "best", "The Bogo-Indian: a check White must block."],
        ["Bd2", "best", "White blocks with the bishop."],
        ["Qe7", "best", "Protect the bishop and keep the tension."],
        ["g3", "best", "White fianchettoes."],
        ["Nc6", "best", "Develop. Plan: …Bxd2+ and …e5."]
      ] },
      { name: "Against 4. Nbd2", after: "d4 Nf6 c4 e6 Nf3 Bb4+", moves: [
        ["Nbd2", "good", "White blocks with the knight."],
        ["b6", "best", "Fianchetto to fight for e4."],
        ["a3", "best", "White asks the bishop."],
        ["Bxd2+", "best", "Trade."],
        ["Bxd2", "best", "White recaptures."],
        ["Bb7", "best", "Plan: …O-O, …d6, …Nbd7 — solid and easy."]
      ] }
    ]
  },
  {
    id: "benoni", name: "Modern Benoni", userSide: "black", moves: "1. d4 Nf6 2. c4 c5 3. d5 e6",
    intro: "Unbalance the game: a queenside pawn majority, an open e-file and a powerful g7 bishop.",
    lines: [
      { name: "Main line", moves: [
        ["d4", "good", "White claims the centre."],
        ["Nf6", "best", "Control e4."],
        ["c4", "best", "White takes space."],
        ["c5", "best", "Hit d4 from the side."],
        ["d5", "best", "White pushes past."],
        ["e6", "best", "The Modern Benoni: challenge d5 and open the e-file."],
        ["Nc3", "best", "White develops."],
        ["exd5", "best", "Trade."],
        ["cxd5", "best", "White recaptures with a pawn."],
        ["d6", "best", "Stop e5."],
        ["e4", "best", "White builds the centre."],
        ["g6", "best", "Fianchetto. Plan: …Bg7, …O-O, …Re8 and the …b5 break."]
      ] },
      { name: "Fianchetto system", after: "d4 Nf6 c4 c5 d5 e6 Nc3 exd5 cxd5 d6", moves: [
        ["Nf3", "good", "White develops quietly."],
        ["g6", "best", "Fianchetto."],
        ["g3", "best", "White fianchettoes too."],
        ["Bg7", "best", "Your bishop takes the long diagonal."],
        ["Bg2", "best", "White develops."],
        ["O-O", "best", "Castle. Plan: …Re8, …Na6–c7 and …b5."]
      ] }
    ]
  },
  {
    id: "benko", name: "Benko Gambit", userSide: "black", moves: "1. d4 Nf6 2. c4 c5 3. d5 b5",
    intro: "Give a pawn for long-lasting pressure on the a- and b-files. Easy to understand, hard to meet.",
    lines: [
      { name: "Accepted", moves: [
        ["d4", "good", "White claims the centre."],
        ["Nf6", "best", "Control e4."],
        ["c4", "best", "White takes space."],
        ["c5", "best", "Hit d4."],
        ["d5", "best", "White pushes past."],
        ["b5", "gambit", "The Benko: give a pawn to open lines on the queenside."],
        ["cxb5", "best", "White accepts."],
        ["a6", "best", "Offer a second pawn to open lines fast."],
        ["bxa6", "best", "White takes again."],
        ["Bxa6", "best", "Recapture. Plan: …g6, …Bg7, …d6, …O-O and rooks on a8 and b8."]
      ] },
      { name: "Declined", after: "d4 Nf6 c4 c5 d5 b5", moves: [
        ["Nf3", "good", "White declines and develops."],
        ["b4", "best", "Take queenside space. Plan: …g6, …Bg7, …d6."]
      ] }
    ]
  },
  {
    id: "budapest", name: "Budapest Gambit", userSide: "black", moves: "1. d4 Nf6 2. c4 e5",
    intro: "A surprise gambit against 1. d4. Quick piece play and real chances to win the pawn back.",
    lines: [
      { name: "Main line", moves: [
        ["d4", "good", "White claims the centre."],
        ["Nf6", "best", "Control e4."],
        ["c4", "best", "White takes space."],
        ["e5", "gambit", "The Budapest: give a pawn for fast piece play."],
        ["dxe5", "best", "White takes."],
        ["Ng4", "best", "Attack e5 straight away."],
        ["Bf4", "best", "White defends e5."],
        ["Nc6", "best", "More pressure on e5."],
        ["Nf3", "best", "White defends again."],
        ["Bb4+", "best", "Check to speed up development. Plan: …Qe7 and win back e5."]
      ] },
      { name: "Against 4. e4", after: "d4 Nf6 c4 e5 dxe5 Ng4", moves: [
        ["e4", "good", "White returns the pawn to take the centre."],
        ["Nxe5", "best", "Win the pawn back."],
        ["f4", "best", "White kicks the knight."],
        ["Nec6", "best", "Retreat. Plan: …Bc5, …d6, …O-O and hit White's loose centre."]
      ] }
    ]
  },
  {
    id: "dutch", name: "Dutch Defence", userSide: "black", moves: "1. d4 f5",
    intro: "An aggressive answer to 1. d4. Control e4 and aim for a kingside attack — the Stonewall setup is easy to learn.",
    lines: [
      { name: "Stonewall", moves: [
        ["d4", "good", "White claims the centre."],
        ["f5", "best", "The Dutch: control e4 and prepare a kingside attack."],
        ["g3", "best", "White fianchettoes against your kingside."],
        ["Nf6", "best", "Develop."],
        ["Bg2", "best", "White develops."],
        ["e6", "best", "Prepare …d5."],
        ["Nf3", "best", "White develops."],
        ["d5", "best", "The Stonewall: pawns on d5, e6 and f5."],
        ["O-O", "best", "White castles."],
        ["Bd6", "best", "Plan: …O-O, …c6, …Ne4 and a kingside attack."]
      ] },
      { name: "Against the Staunton Gambit", after: "d4 f5", moves: [
        ["e4", "gambit", "The Staunton Gambit."],
        ["fxe4", "best", "Take it."],
        ["Nc3", "best", "White develops."],
        ["Nf6", "best", "Develop and hold e4."],
        ["Bg5", "best", "White pins."],
        ["g6", "best", "Fianchetto: the bishop goes to g7, and you keep the extra pawn for now. Stockfish's choice, about equal. The older 4…e6 lets 5.Nxe4 win the pawn back with an easy game for White."],
        ["f3", "best", "White offers more material to open lines."],
        ["d5", "best", "Hold e4 with a pawn and claim the centre. If 6.fxe4, take back with the knight (6…Nxe4): Stockfish rates that clearly better than 6…dxe4."]
      ] }
    ]
  },
  {
    id: "vienna", name: "Vienna Game", userSide: "white", moves: "1. e4 e5 2. Nc3",
    intro: "Develop the queen's knight first and keep the f4 push ready. Tricky and attacking.",
    lines: [
      { name: "Vienna Gambit", moves: [
        ["e4", "best", "Grab the centre."],
        ["e5", "best", "Black claims the centre too."],
        ["Nc3", "best", "The Vienna: develop and prepare f4."],
        ["Nf6", "best", "Black develops."],
        ["f4", "gambit", "The Vienna Gambit: open the f-file."],
        ["d5", "best", "Black strikes back in the centre."],
        ["fxe5", "best", "Take."],
        ["Nxe4", "best", "Black's knight jumps to e4."],
        ["Nf3", "best", "Develop. Plan: d3 to kick the knight, then a kingside attack."]
      ] },
      { name: "Against …Nc6", after: "e4 e5 Nc3", moves: [
        ["Nc6", "good", "Black develops."],
        ["Bc4", "best", "Aim at f7."],
        ["Nf6", "best", "Black develops."],
        ["d3", "best", "Solid. Plan: f4 or Nf3 and O-O."]
      ] }
    ]
  },
  {
    id: "four-knights", name: "Four Knights Game", userSide: "white", moves: "1. e4 e5 2. Nf3 Nc6 3. Nc3 Nf6",
    intro: "Classical development, easy plans. Great first opening for White.",
    lines: [
      { name: "Scotch Four Knights", moves: [
        ["e4", "best", "Grab the centre."],
        ["e5", "best", "Black claims the centre too."],
        ["Nf3", "best", "Attack e5."],
        ["Nc6", "best", "Black defends."],
        ["Nc3", "best", "Develop the other knight."],
        ["Nf6", "best", "Black mirrors."],
        ["d4", "best", "Open the centre."],
        ["exd4", "best", "Black takes."],
        ["Nxd4", "best", "Recapture."],
        ["Bb4", "best", "Black pins the c3 knight."],
        ["Nxc6", "best", "Trade first."],
        ["bxc6", "best", "Black recaptures."],
        ["Bd3", "best", "Defend e4. Plan: O-O, then Bg5 or e5."]
      ] },
      { name: "Spanish Four Knights", after: "e4 e5 Nf3 Nc6 Nc3 Nf6", moves: [
        ["Bb5", "good", "Pin-like pressure on the c6 knight."],
        ["Bb4", "best", "Black mirrors."],
        ["O-O", "best", "Castle."],
        ["O-O", "best", "Black castles."],
        ["d3", "best", "Plan: Bg5 and Ne2 — slow pressure."]
      ] }
    ]
  },
  {
    id: "catalan", name: "Catalan Opening", userSide: "white", moves: "1. d4 Nf6 2. c4 e6 3. g3",
    intro: "Queen's Gambit plus a fianchetto. Your g2 bishop presses on the queenside for a long, comfortable edge.",
    lines: [
      { name: "Closed Catalan", moves: [
        ["d4", "best", "Claim the centre."],
        ["Nf6", "best", "Black controls e4."],
        ["c4", "best", "Take space."],
        ["e6", "best", "Black prepares …d5."],
        ["g3", "best", "The Catalan: your bishop will press the long diagonal."],
        ["d5", "best", "Black claims the centre."],
        ["Bg2", "best", "Fianchetto."],
        ["Be7", "best", "Black develops."],
        ["Nf3", "best", "Develop."],
        ["O-O", "best", "Black castles."],
        ["O-O", "best", "Castle. Plan: Qc2, Rd1 and pressure on Black's queenside."]
      ] },
      { name: "Open Catalan", after: "d4 Nf6 c4 e6 g3 d5 Bg2", moves: [
        ["dxc4", "good", "Black takes the pawn."],
        ["Nf3", "best", "Develop; you will win it back."],
        ["Be7", "best", "Black develops."],
        ["O-O", "best", "Castle."],
        ["O-O", "best", "Black castles."],
        ["Qc2", "best", "The queen wins back c4."]
      ] }
    ]
  },
  {
    id: "colle", name: "Colle System", userSide: "white", moves: "1. d4 d5 2. Nf3 Nf6 3. e3",
    intro: "A simple system: solid pawns, quick castling, then e4 to open lines against Black's king.",
    lines: [
      { name: "Classical Colle", moves: [
        ["d4", "best", "Claim the centre."],
        ["d5", "best", "Black mirrors."],
        ["Nf3", "best", "Develop."],
        ["Nf6", "best", "Black develops."],
        ["e3", "best", "The Colle: a solid pawn pyramid."],
        ["e6", "best", "Black plays solid."],
        ["Bd3", "best", "Bishop aims at h7."],
        ["c5", "best", "Black hits d4."],
        ["c3", "best", "Support d4."],
        ["Nc6", "best", "Black develops."],
        ["Nbd2", "best", "Plan: O-O, then e4 to open lines toward Black's king."]
      ] },
      { name: "Against …Bf5", after: "d4 d5 Nf3 Nf6 e3", moves: [
        ["Bf5", "good", "Black develops the bishop before …e6."],
        ["Bd3", "best", "Offer a trade of bishops."],
        ["e6", "best", "Black keeps the tension."],
        ["Bxf5", "best", "Trade."],
        ["exf5", "best", "Black recaptures. Plan: Qd3 and Nbd2, hit the f5 pawn."]
      ] }
    ]
  },
  {
    id: "torre", name: "Torre Attack", userSide: "white", moves: "1. d4 Nf6 2. Nf3 e6 3. Bg5",
    intro: "Pin the f6 knight early and play a solid centre. A low-theory system similar to the London.",
    lines: [
      { name: "Against …e6", moves: [
        ["d4", "best", "Claim the centre."],
        ["Nf6", "best", "Black controls e4."],
        ["Nf3", "best", "Develop."],
        ["e6", "best", "Black prepares …d5 or …c5."],
        ["Bg5", "best", "The Torre: pin the knight."],
        ["c5", "best", "Black hits d4."],
        ["e3", "best", "Stay solid."],
        ["h6", "good", "Black asks the bishop."],
        ["Bh4", "best", "Keep the pin. Plan: c3, Nbd2, Bd3 and e4."]
      ] },
      { name: "Against …g6", after: "d4 Nf6 Nf3", moves: [
        ["g6", "good", "A King's Indian setup."],
        ["Bg5", "best", "Same idea."],
        ["Bg7", "best", "Black fianchettoes."],
        ["Nbd2", "best", "Develop."],
        ["O-O", "best", "Black castles."],
        ["e4", "best", "Grab the centre. Plan: c3, Bd3, O-O."]
      ] }
    ]
  },
  {
    id: "reti", name: "Réti Opening", userSide: "white", moves: "1. Nf3 d5 2. c4",
    intro: "A hypermodern start: attack Black's centre from the side with c4 and a fianchetto.",
    lines: [
      { name: "Main line", moves: [
        ["Nf3", "best", "A flexible start."],
        ["d5", "best", "Black takes the centre."],
        ["c4", "best", "The Réti: attack d5 from the side."],
        ["e6", "good", "Black holds d5."],
        ["g3", "best", "Prepare the fianchetto."],
        ["Nf6", "best", "Black develops."],
        ["Bg2", "best", "Fianchetto."],
        ["Be7", "best", "Black develops."],
        ["O-O", "best", "Castle. Plan: b3, Bb2 and d3."]
      ] },
      { name: "Against …d4", after: "Nf3 d5 c4", moves: [
        ["d4", "good", "Black pushes past."],
        ["e3", "best", "Challenge d4."],
        ["Nc6", "best", "Black defends."],
        ["exd4", "best", "Take."],
        ["Nxd4", "best", "Black recaptures."],
        ["Nxd4", "best", "Trade."],
        ["Qxd4", "best", "Black's queen is centralised."],
        ["Nc3", "best", "Develop with tempo on the queen."]
      ] }
    ]
  },
  {
    id: "kia", name: "King's Indian Attack", userSide: "white", moves: "1. Nf3 d5 2. g3",
    intro: "One setup against everything: fianchetto, castle, d3, Nbd2 and e4, then attack on the kingside.",
    lines: [
      { name: "Against …c5", moves: [
        ["Nf3", "best", "A flexible start."],
        ["d5", "best", "Black takes the centre."],
        ["g3", "best", "The King's Indian Attack: fianchetto first."],
        ["Nf6", "best", "Black develops."],
        ["Bg2", "best", "Fianchetto."],
        ["c5", "good", "Black grabs space."],
        ["O-O", "best", "Castle."],
        ["Nc6", "best", "Black develops."],
        ["d3", "best", "Plan: Nbd2 and e4, then a kingside attack."]
      ] },
      { name: "Against …e6", after: "Nf3 d5 g3 Nf6 Bg2", moves: [
        ["e6", "good", "Black plays solid."],
        ["O-O", "best", "Castle."],
        ["Be7", "best", "Black develops."],
        ["d3", "best", "Prepare e4."],
        ["O-O", "best", "Black castles."],
        ["Nbd2", "best", "Plan: e4 to open the centre."]
      ] }
    ]
  },
  {
    id: "bird", name: "Bird's Opening", userSide: "white", moves: "1. f4",
    intro: "Control e5 from the side and build a kingside attack. Know From's Gambit and you're ready.",
    lines: [
      { name: "Main line", moves: [
        ["f4", "good", "Bird's Opening: control e5 from the side. Stockfish rates 1.e4 and 1.d4 a little higher, but 1.f4 is fully playable and leads to the kind of game you want."],
        ["d5", "best", "Black takes the centre."],
        ["Nf3", "best", "Develop."],
        ["Nf6", "best", "Black develops."],
        ["e3", "best", "Free your f1 bishop."],
        ["g6", "good", "Black fianchettoes."],
        ["b3", "best", "Your bishop goes to b2 to aim at e5."],
        ["Bg7", "best", "Black develops."],
        ["Bb2", "best", "Plan: Be2, O-O and a kingside attack."]
      ] },
      { name: "From's Gambit", after: "f4", moves: [
        ["e5", "gambit", "From's Gambit: Black offers a pawn."],
        ["fxe5", "best", "Take it."],
        ["d6", "best", "Black offers another to open lines."],
        ["exd6", "best", "Take."],
        ["Bxd6", "best", "Black threatens …Qh4+."],
        ["Nf3", "best", "Cover h4. Now …Qh4+ is impossible and your king is safe."]
      ] }
    ]
  },
  {
    id: "vs-kings-gambit", name: "Petrov player vs King's Gambit", userSide: "black", moves: "1. e4 e5 2. f4",
    intro: "You play the Petrov, so you answer 1. e4 with 1…e5. Some players skip 2. Nf3 and throw in the King's Gambit, 2. f4. Your plan: take the pawn, then hit back in the centre with …d5 or …Nf6 and develop fast. Every line here was checked with Stockfish 19, and in each one you end up equal or better.",
    lines: [
      { name: "Modern: 5. Bc4 and 6. O-O", moves: [
        ["e4", "good", "White opens with the king's pawn. As a Petrov player you answer …e5."],
        ["e5", "best", "Your usual reply: a pawn in the centre, just like in the Petrov."],
        ["f4", "gambit", "The King's Gambit. White offers a pawn to open the f-file and to build a big centre with d4."],
        ["exf4", "best", "Take the pawn. Stockfish likes this best. The pawn on f4 also gets in the way of White's dark-squared bishop."],
        ["Nf3", "best", "White's most common move (about 7 games in 10). It stops …Qh4+ and prepares d4."],
        ["d5", "best", "The Modern Defence. Strike in the centre at once: you open lines for your pieces before White's centre can form."],
        ["exd5", "best", "White takes the pawn."],
        ["Nf6", "best", "Develop with tempo: the knight attacks d5. Soon …Nxd5 wins the pawn back."],
        ["Bc4", "best", "White protects d5 with the bishop."],
        ["Nxd5", "best", "Take anyway. The knight on d5 is protected by your queen, and you are a pawn up again because f4 is still yours."],
        ["O-O", "best", "White castles and hopes to use the f-file."],
        ["Be6", "best", "Protect the d5 knight a second time and develop a piece."],
        ["Bb3", "best", "White keeps the bishop and keeps aiming at d5."],
        ["Nc6", "best", "Develop your last minor piece. Your pieces come out fast and the f4 pawn is still yours."],
        ["Kh1", "best", "Stockfish's choice for White: the king steps off the g1–a7 diagonal before anything happens."],
        ["Qf6", "best", "The queen protects f4 and watches the long diagonal."],
        ["c4", "best", "White kicks the d5 knight."],
        ["Nde7", "best", "Retreat to e7. From there the knight can go to g6 to guard f4 again. You stay a pawn up with a solid position (Stockfish: about +0.6 for you)."]
      ] },
      { name: "Modern: 6. Bxd5", after: "e4 e5 f4 exf4 Nf3 d5 exd5 Nf6 Bc4 Nxd5", moves: [
        ["Bxd5", "good", "White gives the bishop for your knight."],
        ["Qxd5", "best", "Take back with the queen. She is strong in the centre, and White has given up the bishop that guarded the light squares."],
        ["Nc3", "best", "White develops and attacks your queen."],
        ["Qf5", "best", "Stockfish's top move: the queen stays active and protects the f4 pawn."],
        ["d4", "best", "White takes the centre."],
        ["Bd6", "best", "Develop and add a second defender to f4."],
        ["Qe2+", "best", "White checks along the e-file."],
        ["Qe6", "good", "Offer a queen trade. Without queens White has no attack, and your extra pawn counts for more."]
      ] },
      { name: "Modern: 5. Bb5+ and 8. O-O", after: "e4 e5 f4 exf4 Nf3 d5 exd5 Nf6", moves: [
        ["Bb5+", "good", "Check, so that White can hold on to the d5 pawn for now."],
        ["c6", "best", "Block with a pawn. It attacks d5 at the same time."],
        ["dxc6", "best", "White takes."],
        ["Nxc6", "best", "Recapture with the knight: you develop a piece and keep your pawns healthy. Stockfish prefers it to …bxc6."],
        ["d4", "best", "White builds a centre."],
        ["Bd6", "best", "Develop and protect the f4 pawn."],
        ["O-O", "best", "White castles."],
        ["O-O", "best", "Castle too. Your king is safe and you keep the extra pawn on f4."],
        ["Nbd2", "best", "White develops the last knight."],
        ["Bc7", "best", "The bishop keeps guarding f4 from c7 and aims at h2. Next …Qd6 or …Bg4. Stockfish: about +0.9 for you."]
      ] },
      { name: "Modern: 5. Bb5+ and 8. Qe2+", after: "e4 e5 f4 exf4 Nf3 d5 exd5 Nf6 Bb5+ c6 dxc6 Nxc6 d4 Bd6", moves: [
        ["Qe2+", "good", "White checks on the e-file before castling."],
        ["Be6", "best", "Block with the bishop. It develops at the same time."],
        ["Ng5", "best", "White attacks your bishop on e6."],
        ["O-O", "best", "Castle and let White take on e6. Stockfish shows that grabbing it costs White too much time: your pieces come out fast while White's king is still in the centre."]
      ] },
      { name: "Bishop's Gambit: 5. Bb3", after: "e4 e5 f4 exf4", moves: [
        ["Bc4", "good", "The Bishop's Gambit (about 1 game in 4). The bishop aims at f7 and controls d5."],
        ["Nf6", "best", "Develop and attack the e4 pawn at once."],
        ["Nc3", "best", "White protects e4."],
        ["c6", "best", "Prepare …d5 to shut out the c4 bishop."],
        ["Bb3", "best", "White moves the bishop out of the way of …d5."],
        ["d5", "best", "Now strike in the centre."],
        ["exd5", "best", "White takes."],
        ["cxd5", "best", "Recapture with the pawn: you get a strong pawn centre."],
        ["d4", "best", "White fights for the centre."],
        ["Bb4", "best", "Develop with a pin on the c3 knight. Next …O-O. You are still a pawn up thanks to f4 (Stockfish: about +0.5 for you)."]
      ] },
      { name: "Bishop's Gambit: 5. d4", after: "e4 e5 f4 exf4 Bc4 Nf6 Nc3 c6", moves: [
        ["d4", "good", "White builds a centre at once instead of retreating the bishop."],
        ["Bb4", "good", "Pin the c3 knight. Now the e4 pawn is weak, because the knight can't defend it."],
        ["e5", "best", "White kicks your knight."],
        ["Ne4", "best", "Jump forward. The knight attacks c3 and is hard to chase away."],
        ["Qf3", "best", "White attacks the knight and the f4 pawn."],
        ["Qh4+", "best", "Check first! White's king has to step aside and can no longer castle."],
        ["Kf1", "best", "White's king moves."],
        ["d5", "best", "Support the knight and open the way for your c8 bishop."],
        ["exd6", "best", "White takes en passant."],
        ["Nxc3", "best", "Take the knight. White's pawns get broken up and your pieces are more active (Stockfish: about +0.4 for you)."]
      ] },
      { name: "Modern: 5. c4", after: "e4 e5 f4 exf4 Nf3 d5 exd5 Nf6", moves: [
        ["c4", "good", "White protects the d5 pawn with another pawn."],
        ["c6", "best", "Hit d5 again. Stockfish likes this best: you open lines before White can sort out the centre."],
        ["d4", "best", "White takes the centre and frees the c1 bishop."],
        ["cxd5", "best", "Take back the pawn. The f4 pawn is still yours."],
        ["c5", "best", "White grabs space on the queenside and stops …Bd6."],
        ["b6", "best", "Attack the c5 pawn at once, so White's chain can't settle."],
        ["b4", "best", "White protects c5 with another pawn."],
        ["Be7", "best", "Calm development. Next you castle, then hit the pawns with …a5 or …bxc5."],
        ["Bb5+", "best", "White checks to swap off pieces."],
        ["Bd7", "best", "Block with the bishop. Your king stays safe and you are at least equal (Stockfish: about +0.2 for you)."]
      ] },
      { name: "Modern: 5. Nc3", after: "e4 e5 f4 exf4 Nf3 d5 exd5 Nf6", moves: [
        ["Nc3", "good", "White protects d5 with the knight."],
        ["Nxd5", "best", "Take anyway. Your queen protects the knight."],
        ["Bb5+", "best", "White checks first."],
        ["c6", "best", "Block with the pawn. It also attacks the b5 bishop."],
        ["Qe2+", "best", "White checks again, now on the e-file."],
        ["Be6", "best", "Block with the bishop. It develops and protects the d5 knight."],
        ["Nxd5", "best", "White swaps knights."],
        ["Qxd5", "best", "Take back with the queen. She is strong in the centre and attacks the b5 bishop."],
        ["Ba4", "best", "The bishop steps back."],
        ["Na6", "best", "Develop the knight. It is going to c5 or b4. You keep the f4 pawn (Stockfish: about +0.35 for you)."]
      ] },
      { name: "Modern: 4. Nc3", after: "e4 e5 f4 exf4 Nf3 d5", moves: [
        ["Nc3", "good", "White develops instead of taking on d5."],
        ["d4", "best", "Push past and kick the knight. Stockfish's top move."],
        ["Ne2", "best", "The knight goes to e2. From there it can win back f4."],
        ["Nc6", "best", "Develop and protect your d4 pawn."],
        ["c3", "best", "White attacks d4 to break up your centre."],
        ["g5", "best", "Protect the f4 pawn with another pawn. You are clearly better (Stockfish: about +0.9 for you)."]
      ] },
      { name: "Mason: 3. Nc3", after: "e4 e5 f4 exf4", moves: [
        ["Nc3", "good", "White develops before playing Nf3."],
        ["Nc6", "best", "Develop your knight too."],
        ["Nf3", "best", "Now White stops …Qh4+."],
        ["g5", "best", "Protect the f4 pawn with the g-pawn. Stockfish likes this best."],
        ["g3", "best", "White attacks f4 again."],
        ["d6", "best", "Open the line for your c8 bishop and control e5."],
        ["d4", "best", "White takes the centre."],
        ["Bg7", "best", "The bishop goes to the long diagonal and puts pressure on d4."],
        ["d5", "best", "White kicks your c6 knight."],
        ["Ne5", "best", "Jump to the centre. The knight is strong on e5."],
        ["gxf4", "best", "White wins back the f4 pawn."],
        ["gxf4", "best", "Take back with the g-pawn. White's king has no safe home and you have good play (Stockfish: about +0.4 for you)."]
      ] },
      { name: "Lesser Bishop's Gambit: 3. Be2", after: "e4 e5 f4 exf4", moves: [
        ["Be2", "good", "A quiet move. White plans Bh5+ against your king."],
        ["f5", "best", "Stockfish's top move: attack the e4 pawn at once."],
        ["e5", "best", "White pushes the pawn past."],
        ["d6", "best", "Hit e5 at once and open the line for your c8 bishop."],
        ["d4", "best", "White protects e5."],
        ["dxe5", "best", "Take the pawn."],
        ["dxe5", "best", "White takes back."],
        ["Qxd1+", "best", "Swap queens with check. Now White can't attack your king."],
        ["Bxd1", "best", "White takes back with the bishop."],
        ["Nc6", "best", "Develop and attack e5. The weak e5 pawn makes your ending easier (Stockfish: about +1.3 for you)."]
      ] },
      { name: "3. d4", after: "e4 e5 f4 exf4", moves: [
        ["d4", "good", "White takes the centre but leaves the e1–h4 diagonal open."],
        ["Qh4+", "best", "Check! White's king has to move and can never castle."],
        ["Ke2", "best", "The only good square for the king."],
        ["d5", "best", "Strike the centre and open the c8 bishop."],
        ["exd5", "best", "White takes."],
        ["Bg4+", "best", "Another check. White's king is stuck in the middle and you are clearly better (Stockfish: about +1.0 for you)."]
      ] }
    ]
  },
  {
    id: "vs-caro-kann", name: "Ruy Lopez player vs Caro-Kann", userSide: "white", moves: "1. e4 c6",
    intro: "You open 1. e4 and play the Ruy Lopez, but some opponents answer 1…c6, the Caro-Kann. Your plan is the Advance Variation: push e4-e5 to grab space, then develop calmly with Nf3, Be2 and O-O (the Short system). It is easy to learn and you keep a little extra space in every line. Every line here was checked with Stockfish 19.",
    lines: [
      { name: "Advance: 5…Nd7 6…Ne7", moves: [
        ["e4", "best", "Your usual first move, the same as in the Ruy Lopez."],
        ["c6", "good", "The Caro-Kann: Black prepares …d5 with a pawn behind it."],
        ["d4", "best", "Take the whole centre with a second pawn."],
        ["d5", "best", "Black attacks your e4 pawn."],
        ["e5", "best", "The Advance Variation. Push past the d5 pawn to grab space. Your e5 pawn cramps Black's kingside and takes the f6 square from Black's knight."],
        ["Bf5", "best", "Black develops the bishop before …e6 shuts it in (about 3 games in 4)."],
        ["Nf3", "best", "Start the Short system: develop calmly, castle, then use your extra space."],
        ["e6", "best", "Black builds a solid pawn chain."],
        ["Be2", "best", "Develop and get ready to castle. Simple and safe."],
        ["Nd7", "best", "Black prepares …c5 and watches your e5 pawn."],
        ["O-O", "best", "Castle first. Your king is safe before the centre opens."],
        ["Ne7", "best", "Black develops; the knight can go to g6 or f5."],
        ["Nbd2", "best", "Head for b3. From there the knight controls c5 and makes …c5 hard to play."],
        ["h6", "best", "Black makes a safe square on h7 for the f5 bishop."],
        ["Nb3", "best", "The knight reaches b3 and stops …c5."],
        ["g5", "best", "Black grabs space on the kingside, but it loosens Black's king."],
        ["a4", "best", "Now take space on the other wing: a4-a5 is next (Stockfish: about +0.5 for you)."]
      ] },
      { name: "Advance: 5…Nd7 6…h6, then …a6", after: "e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 Nd7 O-O", moves: [
        ["h6", "good", "Black makes a retreat square on h7 for the bishop."],
        ["a4", "best", "Take space on the queenside. With a5 next, …b6 and …c5 get harder for Black."],
        ["Ne7", "best", "Black develops."],
        ["a5", "best", "The a5 pawn stops …b6 and gives you space."],
        ["a6", "best", "Black stops your pawn from going further."],
        ["b4", "best", "Add b4: your queenside pawns keep …c5 out for good (Stockfish: about +0.9 for you)."]
      ] },
      { name: "Advance: 5…Nd7 6…h6, then …g5", after: "e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 Nd7 O-O h6 a4 Ne7 a5", moves: [
        ["g5", "good", "Black grabs space on the kingside instead."],
        ["a6", "best", "Push on: a6 hits b7 and opens up Black's queenside (Stockfish: about +0.8 for you)."]
      ] },
      { name: "Advance: 5…c5 6. Be3 cxd4", after: "e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2", moves: [
        ["c5", "good", "Black attacks d4 at once."],
        ["Be3", "best", "Protect d4 with the bishop. If Black takes, you take back with the knight."],
        ["cxd4", "best", "Black releases the tension (6 games in 10)."],
        ["Nxd4", "best", "Recapture with the knight. It stands well in the centre and eyes the f5 bishop."],
        ["Ne7", "best", "Black develops."],
        ["Nd2", "best", "Develop the other knight. It can go to f3 to protect d4 and e5."],
        ["Nbc6", "best", "Black attacks your d4 knight."],
        ["N2f3", "best", "The second knight comes to f3 and guards d4 and e5. Next O-O and c3 (Stockfish: about +0.4 for you)."]
      ] },
      { name: "Advance: 5…c5 6…Qb6 (pawn grab)", after: "e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 Be3", moves: [
        ["Qb6", "good", "Very common at club level: Black attacks b2 and adds pressure on d4."],
        ["Nc3", "best", "Develop and offer the b2 pawn. If Black's queen takes it, she gets into danger."],
        ["Nc6", "best", "Black adds more pressure on d4."],
        ["O-O", "best", "Castle and let b2 go."],
        ["Qxb2", "best", "Black grabs the pawn."],
        ["Qe1", "best", "Protect the c3 knight. Now Rb1 and Nb5 are threats against Black's queen, which is stuck far from home."],
        ["cxd4", "best", "Black takes on d4."],
        ["Bxd4", "best", "Take back with the bishop. You are a pawn down, but far ahead in development and Black's queen is in trouble (Stockfish: about +0.9 for you)."]
      ] },
      { name: "Advance: 5…Ne7", after: "e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2", moves: [
        ["Ne7", "good", "Black develops the knight first, heading for g6 or f5."],
        ["O-O", "best", "Castle first, before the centre opens."],
        ["c5", "best", "Black attacks d4."],
        ["c4", "good", "Strike back at d5 and open the centre while your king is safe."],
        ["Nbc6", "best", "Black develops and presses d4."],
        ["dxc5", "best", "Take the pawn. Black now has to work to win it back."],
        ["d4", "best", "Black pushes the pawn forward."],
        ["Qb3", "best", "The queen hits b7 and supports your c4 pawn."],
        ["Qd7", "best", "Black guards b7."],
        ["Rd1", "best", "Put a rook on the d-file to attack the d4 pawn (Stockfish: about +0.5 for you)."]
      ] },
      { name: "Advance: 5…Ne7, 8…dxc4", after: "e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 Ne7 O-O c5 c4 Nbc6 dxc5", moves: [
        ["dxc4", "good", "Black takes on c4 instead."],
        ["Bxc4", "best", "Take back. Your bishop is active and you stay a pawn up (the c5 pawn)."],
        ["Ng6", "best", "Black's knight hits your e5 pawn."],
        ["Be3", "best", "Protect the c5 pawn and finish developing (Stockfish: about +0.5 for you)."]
      ] },
      { name: "Advance: 3…c5", after: "e4 c6 d4 d5 e5", moves: [
        ["c5", "good", "Black hits d4 at once (about 1 game in 5)."],
        ["Nf3", "best", "Develop and protect d4."],
        ["cxd4", "best", "Black takes."],
        ["Nxd4", "best", "Take back with the knight."],
        ["Nc6", "best", "Black challenges your knight."],
        ["Nxc6", "best", "Trade knights. Black's pawns get a weakness on c6."],
        ["bxc6", "best", "Black recaptures."],
        ["Bd3", "best", "Develop the bishop towards Black's king, then castle."],
        ["e6", "best", "Black builds the pawn chain."],
        ["O-O", "best", "Castle."],
        ["Ne7", "best", "Black develops."],
        ["Re1", "best", "The rook backs up your e5 pawn, the key to your position (Stockfish: about +0.4 for you)."]
      ] },
      { name: "Advance: 3…e6", after: "e4 c6 d4 d5 e5", moves: [
        ["e6", "good", "Black plays like a French Defence. That means …c5 will take two moves instead of one."],
        ["Nf3", "best", "Develop."],
        ["c5", "best", "Black hits d4."],
        ["c3", "best", "Support d4 with a pawn, as in the French Advance."],
        ["Nc6", "best", "Black adds pressure on d4."],
        ["Bd3", "best", "Develop the bishop."],
        ["Nge7", "best", "The knight heads for f5 to attack d4."],
        ["O-O", "best", "Castle."],
        ["cxd4", "best", "Black trades pawns."],
        ["cxd4", "best", "Take back with the pawn and keep your d4-e5 chain."],
        ["Nf5", "best", "Black's knight attacks d4."],
        ["Be3", "best", "Protect d4."],
        ["Nxe3", "best", "Black takes your bishop."],
        ["fxe3", "best", "Take back towards the centre: e3 protects d4 and your rook gets the open f-file (Stockfish: about +0.6 for you)."]
      ] }
    ]
  }
];
