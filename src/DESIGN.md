# Design

World: a wooden tournament board next to a paper scoresheet. Quiet, precise, light. The board is the one bold element; everything else is ink on paper.

## Color
| Token | Hex | Use |
|---|---|---|
| paper | #EEF0EC | page ground |
| surface | #FBFCFA | panels, scoresheet |
| ink | #172033 | text, primary buttons |
| ink-2 | #4C5566 | secondary text (≥4.5:1 on paper) |
| rule | #D3D8D0 | hairlines |
| maple / walnut / frame | #E6CFA4 / #A9764B / #5B3B22 | board |
| teal | #12705F | best move, correct, passed |
| vermilion | #B03A27 | mistake |
| ochre | #855A05 | trap, dubious, due for review |
| blue | #2A5A9E | good move, focus ring, selection |
| violet | #5E4593 | gambit, review round |

Ratings are always shown as a word in a chip, never color alone.

## Type
One family: Schibsted Grotesk (400–900), tabular numerals on. Display 800 with -0.03em tracking; body 16–17px, 1.55 line height.

## Components
- Board: squares are buttons (roving tabindex, arrow keys), pieces are authored SVG, moves slide 220ms ease-out. Last move = yellow wash, selection = blue wash, legal targets = dots/rings, arrows: blue (move), teal (correct), vermilion (your wrong move).
- Coach card: who moved, the move in large notation, rating chip, the reason. States: correct (teal), wrong (vermilion), also-good (blue).
- Scoresheet: two-column White/Black table, current move inverted.
- Ladder: level rows with a status disc (number, check, lock), stars and actions.

## Motion
One authored moment: pieces gliding. Plus a short shake for an illegal or wrong move and the star pop on results. All disabled under prefers-reduced-motion.
