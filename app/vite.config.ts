import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cloudflare } from '@cloudflare/vite-plugin';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/** Writes the list of built files into sw.js, so the site works offline after the first visit. */
const offline: Plugin = {
  name: 'offline-files',
  apply: 'build',
  writeBundle({ dir }) {
    const sw = join(dir ?? '', 'sw.js');
    if (!dir || !existsSync(sw)) return; // the server's build has no website files
    const files = readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter(
      f => /^(index\.html|manifest\.webmanifest|icon-|assets\/|coaches\/|lang\/)/.test(f) && /\.\w+$/.test(f),
    );
    writeFileSync(sw, readFileSync(sw, 'utf8').replace('const FILES = [];', `const FILES = ${JSON.stringify(files.sort())};`));
  },
};

export default defineConfig({
  // the tests need no Cloudflare: they call the server's code directly
  plugins: [react(), offline, ...(process.env.VITEST ? [] : [cloudflare()])],
  build: { target: 'es2023', chunkSizeWarningLimit: 900 },
  test: { environment: 'jsdom', include: ['tests/**/*.test.{ts,tsx}'], testTimeout: 60000 },
});
