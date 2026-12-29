"""Build dist/index.html (single file, readable) and dist/index.min.html (comment lines stripped).
Run from the project root: python3 tests/build.py"""
import re, pathlib

root = pathlib.Path(__file__).resolve().parent.parent
html = (root / 'index.html').read_text()

def strip_js(src):
    out = []
    for line in src.split('\n'):
        s = line.strip()
        if not s or s.startswith('//'):
            continue
        out.append(s)
    text = '\n'.join(out)
    # whole-line block comments only (start of a line), never inside code
    text = re.sub(r'(?m)^/\*.*?\*/\n?', '', text, flags=re.S)
    return text

def strip_css(src):
    src = re.sub(r'/\*.*?\*/', '', src, flags=re.S)
    return '\n'.join(l.strip() for l in src.split('\n') if l.strip())

def build(minify):
    out = html
    css = (root / 'css/styles.css').read_text()
    out = out.replace('<link rel="stylesheet" href="css/styles.css">',
                      '<style>\n' + (strip_css(css) if minify else css) + '\n</style>')
    def js(m):
        src = (root / m.group(1)).read_text()
        if minify:
            src = strip_js(src)
        assert '</script' not in src, m.group(1)
        return '<script>\n' + src + '\n</script>'
    out = re.sub(r'<script src="(js/[a-z0-9]+\.js)"></script>', js, out)
    assert 'src="js/' not in out
    return out

(root / 'dist/index.html').write_text(build(False))
(root / 'dist/index.min.html').write_text(build(True))
print('built', len(build(False)), len(build(True)))

import shutil
if (root / 'brain').exists(): shutil.copytree(root / 'brain', root / 'dist' / 'brain', dirs_exist_ok=True)   # the coach's AI (WebLLM, Apache 2.0)
# Stockfish (GPLv3) ships next to the page: the worker loads the .js, which loads the .wasm beside it.
import shutil
for f in ['stockfish-19-lite-single.js', 'stockfish-19-lite-single.wasm', 'stockfish-19-single.js', 'STOCKFISH-LICENSE.txt'] + ['sf19-full-%d.bin' % i for i in range(5)]:
    if (root / f).exists():   # the Stockfish files live next to the site (repo root), not in src/
        shutil.copy(root / f, root / 'dist' / f)
