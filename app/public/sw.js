/* Tempo offline support: the page is fetched fresh when online and served from the cache when not.
   FILES is filled in by the build (vite.config.ts), so the whole site works offline after the first visit. */
const CACHE = 'opening-lab-v1'; // keep this name: it also holds the 99 MB of Stockfish that people already downloaded
const FILES = [];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(['./', ...FILES].map(f => c.add(new Request(f, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // drop the scripts of older versions
  const keep = new Set(FILES.map(f => new URL(f, location.href).href));
  e.waitUntil(
    caches.open(CACHE).then(async c => { for (const r of await c.keys()) if (/\/assets\//.test(r.url) && !keep.has(r.url)) await c.delete(r); }).then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', e => {
  const { request: req } = e, url = new URL(req.url);
  if (req.method !== 'GET') return;
  const fonts = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com', fixed = fonts || /\/(assets\/|sf19-full-|stockfish-19-)/.test(url.pathname); // these never change under the same name
  if (url.origin !== location.origin && !fonts) return; // game downloads and the coach always go to the network
  const load = () => fetch(req).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; });
  e.respondWith(fixed ? caches.match(req).then(hit => hit || load()) : load().catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match('./index.html'))));
});
