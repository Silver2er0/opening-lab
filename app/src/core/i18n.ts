/* Languages. The site is written in English; with Arabic chosen this layer translates what is on the page.
   React writes English text into the page, and an observer here swaps each text for its Arabic one.
   Because of that, a sentence must be ONE text in JSX: {`${n} lines`}, never {n} lines.
   The Arabic texts live in public/lang/ar.js (built from /lang) and load only when they are needed. */
interface LangData {
  css: string;
  x: string;
  p: string;
  w: Record<string, string>;
}
interface Pattern {
  re: RegExp;
  kinds: string[];
  to: string;
  head: string;
}
type TrText = Text & { _ar?: string | null; _en?: string };
type TrEl = Element & { _tr?: Record<string, string> };

const KEY = 'tempo.lang';

export let lang = 'en';
let D: LangData | null = null;
const X: Record<string, string> = {};
let W: Record<string, string> = {};
let PATS: Pattern[] = [];
const memo = new Map<string, string | null>();
export const miss = new Set<string>();
let loading: Promise<boolean> | null = null;
try {
  lang = localStorage.getItem(KEY) || (/^ar\b/i.test(navigator.language || '') ? 'ar' : 'en');
} catch {
  /* storage or the engine is not there: carry on */
}
if (lang !== 'ar') lang = 'en';
export const isArabic = lang === 'ar';
const LRI = '\u2066',
  PDI = '\u2069';
const MV = '(?:O-O-O|O-O|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?)[+#]?[!?]*';
const NM = `(?:\\d{1,3}\\s?(?:…|\\.{1,3})\\s?)?…?${MV}`; // a move with its number: 9…Bf5, 10.exf5
const RUN = new RegExp(`(^|[^A-Za-z0-9\\u2066.…])((?:${NM})(?:(?:\\s+|[–-])(?:${NM}))*|[+−-]\\d+(?:[.,]\\d+)?)(?![A-Za-z0-9])`, 'g');
const PIECE: Record<string, string> = { king: 'الملك', queen: 'الوزير', rook: 'القلعة', bishop: 'الفيل', knight: 'الحصان', pawn: 'البيدق' };
const PIECE1: Record<string, string> = { king: 'ملك', queen: 'وزير', rook: 'قلعة', bishop: 'فيل', knight: 'حصان', pawn: 'بيدق' };
const MONTH: Record<string, string> = {
  January: 'يناير',
  February: 'فبراير',
  March: 'مارس',
  April: 'أبريل',
  May: 'مايو',
  June: 'يونيو',
  July: 'يوليو',
  August: 'أغسطس',
  September: 'سبتمبر',
  October: 'أكتوبر',
  November: 'نوفمبر',
  December: 'ديسمبر',
};
// moves keep their own direction inside an Arabic sentence
export function iso(s: string) {
  return s.replace(/[\u2066\u2069]/g, '').replace(RUN, (_: string, a: string, b: string) => a + LRI + b + PDI);
}
export function hash(s: string) {
  let h = 2166136261,
    i;
  for (i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}
export function norm(s: string) {
  return s
    .replace(/[\u2066\u2069]/g, '')
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}
const KIND: Record<string, [source: string, arabic: (x: string) => string | undefined]> = {
  m: [`(\\*{0,2}(?:${NM})(?:\\s+(?:${NM}))*\\*{0,2})`, (x: string) => x],
  n: ['([+−-]?[\\d.,]+%?)', (x: string) => x],
  q: ['([a-h][1-8])', (x: string) => x],
  c: ['(White|Black)', (x: string) => (x === 'White' ? 'الأبيض' : 'الأسود')],
  p: ['(king|queen|rook|bishop|knight|pawn)', (x: string) => PIECE[x]],
  i: ['(king|queen|rook|bishop|knight|pawn)', (x: string) => PIECE1[x]],
  y: [
    'your (king|queen|rook|bishop|knight|pawn)',
    (x: string) =>
      (
        ({
          king: 'ملكك',
          queen: 'وزيرك',
          rook: 'قلعتك',
          bishop: 'فيلك',
          knight: 'حصانك',
          pawn: 'بيدقك',
        }) as Record<string, string>
      )[x],
  ],
  z: [
    'their (king|queen|rook|bishop|knight|pawn)',
    (x: string) =>
      (
        ({
          king: 'ملكه',
          queen: 'وزيره',
          rook: 'قلعته',
          bishop: 'فيله',
          knight: 'حصانه',
          pawn: 'بيدقه',
        }) as Record<string, string>
      )[x],
  ],
  d: [
    '(\\d{1,2} (?:January|February|March|April|May|June|July|August|September|October|November|December)(?: \\d{4})?)',
    (x: string) => x.replace(/[A-Z][a-z]+/, (m: string) => MONTH[m]),
  ],
  r: ['(.+?)', (x: string) => x],
  s: [
    '(.+?)',
    (x: string) => {
      const t = find(x);
      return t == null ? undefined : t;
    },
  ],
};
// Arabic counts: one line, two lines, 3 to 10 lines, 11 or more. "خط واحد~خطان~خطوط~خطا"; 100, 200 … take the plain word
function count(v: string, f: string[]) {
  const n = parseInt(String(v).replace(/,/g, ''), 10),
    m = n % 100;
  if (n === 1) return f[0];
  if (n === 2) return f[1];
  return `${v} ${m >= 3 && m <= 10 ? f[2] : m >= 11 || n === 0 ? f[3] : f[0].split(' ')[0]}`;
}
function setTexts(data: LangData) {
  D = data;
  memo.clear();
  data.x.split('\n').forEach((l: string) => {
    const i = l.indexOf('|');
    if (i > 0) X[norm(l.slice(0, i))] = l.slice(i + 1);
  });
  W = data.w;
  PATS = data.p
    .split('\n')
    .filter(Boolean)
    .map((l: string) => {
      const i = l.indexOf('|'),
        kinds: string[] = [],
        src = norm(l.slice(0, i))
          .replace(/[.*+?^$()[\]\\]/g, '\\$&')
          .replace(/\{(\w)\}/g, (_: string, k: string) => {
            kinds.push(k);
            return KIND[k][0];
          });
      return { re: new RegExp(`^${src}$`), kinds, to: l.slice(i + 1), head: norm(l.slice(0, i)).split('{')[0] };
    });
}
function one(s: string): string | null {
  // the whole text, as one entry
  if (X[s] != null) return X[s];
  let w = W[hash(s)];
  if (w) return w;
  if (/^[a-z]/.test(s)) {
    const up = s.charAt(0).toUpperCase() + s.slice(1);
    w = X[up] || W[hash(up)];
    if (w) return w;
  }
  for (let i = 0; i < PATS.length; i++) {
    const p = PATS[i];
    if (p.head && s.lastIndexOf(p.head, 0) !== 0) continue;
    const m = p.re.exec(s);
    if (!m) continue;
    let ok = true;
    const vals = p.kinds.map((k: string, j: number) => {
      const v = KIND[k][1](m[j + 1]);
      if (v === undefined) ok = false;
      return v;
    });
    if (ok)
      return p.to
        .replace(/\{#(\d) ([^}]*)\}/g, (_: string, n: string, f: string) => count(vals[+n - 1] as string, f.split('~')))
        .replace(/(ل)?\{(\d)\}/g, (_: string, l: string, n: string) => {
          const v = vals[+n - 1] as string;
          return l && v.startsWith('ال') ? `لل${v.slice(2)}` : (l || '') + v;
        });
  }
  return null;
}
const NOTE = new RegExp(`(?:${NM}|\\bpgn\\b|\\bPGN\\b)`, 'g');
function bare(s: string) {
  return !/[A-Za-z]{2,}/.test(s.replace(NOTE, ' '));
} // only moves, numbers and signs
function find(s: string): string | null {
  if (memo.has(s)) return memo.get(s)!;
  memo.set(s, null);
  let t = bare(s) ? s : one(s);
  if (t == null) {
    // several sentences: the longest beginning we know, then the rest
    const cuts = [];

    const re = /[.!?…:](?:["”')*]*)\s+/g;
    let m;
    while ((m = re.exec(s))) cuts.push(m.index + m[0].length);
    for (let i = cuts.length - 1; i >= 0 && t == null; i--) {
      const a = one(s.slice(0, cuts[i]).trim());
      if (a == null) continue;
      const b = find(s.slice(cuts[i]).trim());
      if (b != null) t = `${a} ${b}`;
    }
  }
  memo.set(s, t);
  return t;
}
// English in, Arabic out. What is not known stays English and is remembered in OL.I18n.miss.
export function t(s: string): string {
  if (!D || s == null) return s;
  const raw = String(s),
    n = norm(raw);
  if (!n || /[\u0600-\u06FF]/.test(n)) return raw;
  const r = find(n);
  if (r == null) {
    miss.add(n);
    return raw;
  }
  return raw.match(/^\s*/)![0] + iso(r) + raw.match(/\s*$/)![0];
}

// ---------- the page ----------
const SKIP = 'svg,script,style,textarea,.board,[data-notr],.cc-msg.me',
  ATTR = ['aria-label', 'title', 'placeholder', 'alt'];
function node(x: TrText) {
  if (x._ar != null && x._ar === x.data) return;
  if (!/[A-Za-z0-9]/.test(x.data) || !x.parentElement || x.parentElement.closest(SKIP)) return;
  const a = t(x.data);
  if (a !== x.data) {
    x._en = x.data;
    x._ar = a;
    x.data = a;
  } else x._ar = null;
}
function attrs(el: TrEl) {
  if (el.closest('[data-notr]')) return;
  const st = (el._tr ||= {});
  ATTR.forEach(k => {
    const v = el.getAttribute(k);
    if (!v || st[k] === v || !/[A-Za-z]/.test(v)) return;
    const a = t(v);
    if (a !== v) {
      st[k] = a;
      el.setAttribute(k, a);
    }
  });
}
function page(root: Node) {
  if (root instanceof Text) return node(root);
  if (!(root instanceof Element)) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let x;
  while ((x = w.nextNode())) node(x as TrText);
  if (root.matches('[aria-label],[title],[placeholder],[alt]')) attrs(root);
  root.querySelectorAll('[aria-label],[title],[placeholder],[alt]').forEach(attrs);
}
function watch() {
  const mo = new MutationObserver(list => {
    for (const r of list) {
      if (r.type === 'childList')
        r.addedNodes.forEach(n => {
          if (n.isConnected) page(n);
        });
      else if (r.type === 'characterData') node(r.target as TrText);
      else attrs(r.target as Element);
    }
    mo.takeRecords();
  });
  mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
  page(document.documentElement);
}

/** Loads the Arabic texts, once. */
export function load(): Promise<boolean> {
  if (D) return Promise.resolve(true);
  return (loading ||= new Promise<boolean>(ok => {
    const s = document.createElement('script');
    s.src = 'lang/ar.js';
    s.onload = () => {
      const data = (window as unknown as { OL?: { AR?: LangData } }).OL?.AR;
      if (data) setTexts(data);
      ok(!!data);
    };
    s.onerror = () => {
      loading = null;
      ok(false);
    };
    document.head.appendChild(s);
  }));
}
export function setLanguage(l: 'en' | 'ar') {
  try {
    localStorage.setItem(KEY, l);
  } catch {
    /* private mode */
  }
  location.reload();
}

/** Before the first screen: with Arabic chosen, turn the page around and load the Arabic texts and mirrored styles. */
export async function initLanguage() {
  if (lang !== 'ar') return;
  const html = document.documentElement;
  html.lang = 'ar';
  html.dir = 'rtl';
  if (!(await load())) {
    html.lang = 'en';
    html.dir = 'ltr';
    return;
  }
  const font = document.createElement('link');
  font.rel = 'stylesheet';
  font.href = 'https://fonts.googleapis.com/css2?family=Cairo:wght@400..900&display=swap';
  const style = document.createElement('style');
  style.textContent = D!.css;
  document.head.appendChild(font);
  document.head.appendChild(style);
  document.querySelectorAll('link[rel="stylesheet"][href*="assets/"], style[data-vite-dev-id]').forEach(x => x.remove());
  watch();
}
/** For tests and the build script. */
export const _data = (data: LangData) => setTexts(data);
