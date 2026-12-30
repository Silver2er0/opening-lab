import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import * as I18n from '../src/core/i18n';
import { levels, OPENINGS } from '../src/core/levels';

test('every lesson text has Arabic that names the same moves', () => {
  const file = readFileSync('public/lang/ar.js', 'utf8');
  I18n._data(
    JSON.parse(
      file
        .slice(file.indexOf('OL.AR=') + 6)
        .trim()
        .replace(/;$/, ''),
    ),
  );
  const MV = /O-O-O|O-O|[KQRBN][a-h]?[1-8]?x?[a-h][1-8]|[a-h]x?[a-h]?[1-8](?![0-9])/g,
    key = (s: string) => (s.match(MV) || []).sort().join(' ');
  const texts = new Set<string>(),
    problems: string[] = [];
  OPENINGS.forEach(o => {
    texts.add(o.name);
    texts.add(o.intro);
    levels(o.id).forEach(l => {
      texts.add(l.name);
      l.steps.forEach(s => s.node.why && texts.add(s.node.why));
    });
  });
  texts.forEach(t => {
    if (!/[A-Za-z]{2}/.test(t.replace(MV, ''))) return;
    const a = I18n.t(t);
    if (!/[\u0600-\u06FF]/.test(a)) problems.push(`no Arabic: ${t}`);
    else if (key(t) !== key(a)) problems.push(`moves differ: ${t}`);
  });
  expect(problems).toEqual([]);
  expect(texts.size).toBeGreaterThan(3500);
});
