# Tempo

Tempo teaches chess openings move by move: 41 openings and 484 lines for White and Black, every move explained and checked by Stockfish.

**Live site:** https://silver2er0.github.io/opening-lab/

- **Learn:** the computer plays your opponent and explains each move. After your move the lesson waits until you press Next.
- **Quiz:** play the line from memory. 0 mistakes = 3 stars.
- **Review:** passed lines come back after 1, 3, 7, 16 and 35 days.
- **Random opponent:** your opponent can play any move your repertoire covers, so you never know which line is coming.
- **Explore and Punish:** browse every line, and learn to punish common mistakes.
- **Find my mistakes:** analyse your Lichess or Chess.com games and find the habits that cost you.
- **Stockfish 19:** checks moves you play that are not in the lesson, powers the analysis, and verified every lesson line.
- **A coach you can talk to:** ask about any move in your own words. Stockfish and the lesson notes find the answer. On a computer you can add a free AI model (Gemma 4 E2B, one 2.8 GB download, runs in the browser with WebGPU): it understands free questions, explains things more simply and speaks Arabic. No server, no account, nothing you write leaves your computer.
- **Light and dark mode:** follows your computer or phone, or switch with the moon/sun button.
- **Board feel:** pieces slide and settle, captures fade away, a king in check pulses, and every move has a wooden "clack" (sound can be turned off under the board).

## What is in this repository

| Path | What it is |
| --- | --- |
| `index.html` | The whole site in one file (built from `src/`). This is what GitHub Pages serves. |
| `stockfish-19-lite-single.*` | Stockfish 19 lite (1.8 MB), starts instantly. |
| `stockfish-19-single.js`, `sf19-full-0…4.bin` | Stockfish 19 full strength (99 MB wasm, split in 5 parts). Downloads in the background, then takes over. |
| `brain/` | The coach's AI: WebLLM and its worker. The model (Gemma 4 E2B) downloads from Hugging Face when the student asks for it. |
| `sw.js`, `manifest.webmanifest`, icons | Offline support and install as an app. |
| `src/` | The source code: `js/`, `css/`, `index.html` (development page), `tests/`, design notes and roadmap. |
| `src/dist/claude.html` | The copy that runs inside Claude with the AI coach. |

## Building

```
cd src
python3 tests/build.py        # dist/index.html, dist/index.min.html
python3 tests/build_claude.py # dist/claude.html (Claude copy with the coach)
npm i rtlcss postcss && node tests/build_lang.js # dist/lang/ar.js (Arabic: texts from src/lang, mirrored styles); copy it to /lang/ar.js
node tests/run.js             # tests
```

Copy `src/dist/index.min.html` to `index.html` at the top of the repository to publish.

## Licences

- Stockfish is free software under the GNU GPL v3 (`STOCKFISH-LICENSE.txt`). The browser build comes from https://github.com/nmrugg/stockfish.js (v19.0.1); Stockfish's source is at https://github.com/official-stockfish/Stockfish.
- Chess pieces: Colin M.L. Burnett's Staunton set (CC BY-SA 3.0 / GPL / BSD).
- The coach's AI runs with WebLLM (Apache 2.0, `brain/WEBLLM-LICENSE.txt`). The model is Gemma 4 E2B by Google (open weights, Apache 2.0).
