# Opening Lab roadmap

Goal: the best place to learn a chess opening with every variation. For every position, the site shows every move the opponent can play, your best answer, why it is best, and how to punish mistakes.

Each improvement run picks the **first unchecked item**, builds it, tests it, deploys it, and ticks it here with the date.

## How to work on it
- Source: `index.html`, `css/styles.css`, `js/*.js` (no build step). Load order: chess, openings, levels, board, engine, explain, app.
- Tests (all must pass): `node tests/run.js && node tests/engine-check.js && node tests/explain-check.js`
- Build the deploy file: `python3 tests/build.py` → `dist/index.min.html`
- Deploy: upload `dist/index.min.html` as `index.html` to github.com/Silver2er0/opening-lab (branch main, root). GitHub Pages serves https://silver2er0.github.io/opening-lab/
- Verify live with `?v=<n>` to skip the cache, and check the browser console for errors.
- Opening data format and rules: see the header of `js/openings.js` and README.md. Every move needs a plain-English "why".

## Backlog
- [x] Every possible opponent move with your best answer and the reason (Explore view, built-in engine) — 2026-11-28
- [x] **Punish mistakes trainer** (`#punish-<opening>`): the computer plays a real mistake from a book position, you find the punishing move (3 tries, hint, answer with reasons) — 2026-11-28
- [ ] Punish trainer, part 2: save missed punishments into spaced review; prefer mistakes club players really make (cheap-looking developing moves, early queen moves, pawn grabs) over random engine blunders; let the user choose difficulty (Mistake vs Blunder).
- [ ] Add "traps" lines to the book for the most popular openings (Italian, Ruy Lopez, Sicilian, Queen's Gambit, London, Caro-Kann, French, Scandinavian): Legal trap, Fishing Pole, Noah's Ark, Elephant trap, Lasker trap, Englund, Blackburne Shilling, Siberian, etc. Each with the refutation and why.
- [ ] Explain the opponent's move too: what it threatens, what it weakens (loose pieces, king safety, lost tempo), so the "why" of your answer is concrete.
- [x] Deep repertoire for Modern (18 levels), King's Indian (22) and Ruy Lopez (26): every sensible opponent try with your answer; "Whatever they play" tree on each opening page; all levels open — 2026-11-28
- [ ] Same depth for the other openings, starting with the user's next favourites (ask). Run `node tests/audit.js <id>` to engine-check every new line.
- [ ] Engine: iterative deepening in the background so scores improve the longer you stay; show depth reached; cache results per position in localStorage.
- [x] Repertoire map on the progress page, colour-coded by mastery — 2026-11-28
- [x] Mistake bank with drills — 2026-11-28
- [~] Mobile: bottom bar and installable app done; still check every page at 375px.
- [ ] Accessibility pass: screen-reader move announcements, focus order, contrast.
- [x] Move and capture sounds (Settings) — 2026-11-28
- [ ] PGN export of a line and a "share this position" link.

## Done
- 2026-11-30: Chess coach (js/coach.js): chat beside every training board, runs on Claude via the artifact `sample` capability in the claude.ai copy (https://claude.ai/artifact/8WenVsLASQ31TUKvQuhnhY, built by tests/build_claude.py); tools check_line (site engine), show_line (plays moves on the board), draw_arrows; quizzes keep the answer hidden. Hidden on the GitHub site. #settings renamed #options (claude.ai reserves it).
- 2026-11-29: Petrov Defence full repertoire: 40 lines, 408 moves, 204 White moves answered (3.Nxe5 with 5.d4/Nc3/c4/Qe2/d3/Bd3, 4.Nxf7/Nc4/Nd3, 3.d4, Four Knights incl. Halloween, 3.Bc4, 3.d3/Qe2/Be2, Vienna, Bishop's Opening, Centre Game, Danish, King's Gambit, 2.Qh5); engine audit 0 flagged.
- 2026-11-29: Find my mistakes. Fetch games from Lichess or Chess.com by username and period, or upload a PGN file; every move is checked by the built-in engine in Web Workers (Lichess evaluations used when present); big mistakes grouped into habits (pieces left to be taken, too fast, winning games slipped, free pieces missed, mates allowed or missed, lessons left early, king in the centre, time); report with when-mistakes-happen chart, stages, clock, week trend, openings, surprises; habit pages; 7-day training plan with a slow-down drill; positions train until right twice. js/analyze.js, tests/analyze-check.js.
- 2026-11-28: every move in Modern Defence (128), King's Indian (200) and Ruy Lopez (270) now has a full "why" explanation (js/why.js). Next: the other 36 openings.
 log
- 2026-11-28: My openings home (Today plan, favourites, openings tried), stars + My openings filter, mistake bank + drills, progress page (repertoire map, weak spots, practice days), Play it out vs engine, Check my real games (Lichess / Chess.com), settings (board colours, coordinates, speed, sounds, read aloud, dark mode, backup), phone bottom bar, installable offline app.
- 2026-11-28: Modern, King's Indian and Ruy Lopez deepened (js/lines.js), repertoire tree, levels no longer locked, tests/audit.js engine audit.
- 2026-11-28: Punish trainer, Levels page links to Every possible move and Punish mistakes. Fixed an engine bug where a search started from a finished search's callback was cancelled.
- 2026-11-28: Explore shows all legal opponent moves, graded, with your best reply and explanation. Retry buttons on results. 39 openings.

## Ideas from the 2026-11-28 design review, not built yet
- [ ] Timed speed drill (answer each move in 5 seconds)
- [ ] Daily puzzle from your own openings
- [ ] Keyboard shortcuts
- [ ] Train as the other side
- [ ] Share a position or line by link
- [ ] Add a lesson from "Moves opponents surprised you with" in My games
