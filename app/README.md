# Tempo

Chess openings, move by move. One TypeScript project holds the website and its server.

| Part | Built with | Where |
| --- | --- | --- |
| Website | React 19, TypeScript 7, Vite 8 | `src/screens`, `src/components`, `src/core` |
| Server (the AI coach) | Hono, Zod, Cloudflare Workers AI | `src/worker` |
| What both sides agree on | Zod schemas; the website's calls get their types from the server | `src/shared` |
| Chess engine | Stockfish 19 (WebAssembly), runs on the visitor's device | `public` |
| Checks | Vitest, Oxlint, Prettier | `tests` |
| Hosting | Cloudflare Workers, set up in typed `cloudflare.config.ts` | |

## Work on it

```sh
npm install
npm run dev      # website and server together (sign in once with: npx cf auth login)
npm run check    # types, code rules and all tests
npm run deploy   # build and put it online
```

Arabic texts live in `lang/`; `npm run lang` turns them into `public/lang/ar.js`.

## Licences

Stockfish is GPLv3 (`public/STOCKFISH-LICENSE.txt`). The piece sets have their own licences (`public/PIECES-LICENSE.txt`).
