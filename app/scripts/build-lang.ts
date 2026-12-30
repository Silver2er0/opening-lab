/* Makes public/lang/ar.js from lang/*.txt and the mirrored styles. Run: npm run lang
   lessons.txt: every move explanation, line name and plan. ui.txt: whole texts. patterns.txt: texts with moves, numbers or names in them. */
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import postcss, { type Rule } from 'postcss';
import rtlcss from 'rtlcss';
import { hash, norm } from '../src/core/i18n';

const read = (f: string) =>
  readFileSync(`lang/${f}`, 'utf8')
    .split('\n')
    .filter(l => l.trim() && !l.startsWith('//'));
const w: Record<string, string> = {},
  src: Record<string, string> = {};
let bad = 0;
for (const l of read('lessons.txt')) {
  const i = l.indexOf('|'),
    e = norm(l.slice(0, i)),
    h = hash(e);
  if (src[h] && src[h] !== e) {
    console.log('HASH CLASH', e, src[h]);
    bad++;
  }
  src[h] = e;
  w[h] = l.slice(i + 1);
}
const seen = new Set<string>();
for (const l of read('ui.txt')) {
  if (l.indexOf('|') < 1) {
    console.log('NO TRANSLATION', l);
    bad++;
  }
  const k = norm(l.slice(0, l.indexOf('|')));
  if (seen.has(k)) console.log('twice:', k);
  seen.add(k);
}

// The styles, mirrored for right-to-left. The board and the moves keep their direction.
const css = readFileSync('src/styles/main.css', 'utf8'),
  original: Rule[] = [],
  flipped = postcss.parse(rtlcss.process(css));
postcss.parse(css).walkRules(r => {
  original.push(r);
});
const KEEP =
  /\.board(?![-\w])|\.board-frame|\.tk-mark|\.cc-eval|\.sqs?\b|\.pcs?\b|\.pc-wrap|\.c[fr]\b|\.ann-|\.arrows|\.cc-demo-line|\.tk-line|\.mini-board/;
let k = 0;
flipped.walkRules(r => {
  const o = original[k++];
  if (r.selectors.every(x => KEEP.test(x))) r.replaceWith(o.clone());
});
flipped.walkComments(c => {
  c.remove();
});
const mirrored = `${flipped}\n${readFileSync('lang/ar.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')}`
  .split('\n')
  .map(l => l.trim())
  .filter(Boolean)
  .join('\n');

mkdirSync('public/lang', { recursive: true });
writeFileSync(
  'public/lang/ar.js',
  `/* Tempo in Arabic. Built by scripts/build-lang.ts */\nwindow.OL=window.OL||{};OL.AR=${JSON.stringify({ css: mirrored, x: read('ui.txt').join('\n'), p: read('patterns.txt').join('\n'), w })};\n`,
);
console.log(
  'lang/ar.js',
  Object.keys(w).length,
  'lesson texts,',
  seen.size,
  'ui texts,',
  statSync('public/lang/ar.js').size,
  'bytes, problems',
  bad,
);
process.exit(bad ? 1 : 0);
