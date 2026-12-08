# python3 tests/build_claude.py — makes dist/claude.html, the copy published on claude.ai (coach runs on the viewer's Claude plan).
# Run tests/build.py first. Publish the result as the artifact "Opening Lab" with the capability {"sample": {}}.
import pathlib
root = pathlib.Path(__file__).resolve().parent.parent
s = (root / 'dist' / 'index.min.html').read_text()
for tag in ['<link rel="manifest" href="manifest.webmanifest">\n', '<link rel="apple-touch-icon" href="icon-192.png">\n', '<meta name="apple-mobile-web-app-capable" content="yes">\n']:
    s = s.replace(tag, '')
(root / 'dist' / 'claude.html').write_text(s)
print('built dist/claude.html', len(s))
