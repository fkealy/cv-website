// Service worker for Hold the hive, so the installed game opens offline.
// The page comes from the network first (so a new build shows up), with the
// last copy kept for when there's no signal. Astro's hashed files never
// change, so they're served from the cache once fetched.
const CACHE = 'hive-v3'; // a new name throws the old store away
const SHELL = ['/hive/', '/hive-app/icon-192.png', '/hive-app/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('hive-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // The game page: network first, cached copy when offline.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('/hive/', copy)); }
          return res;
        })
        .catch(() => caches.match('/hive/')),
    );
    return;
  }

  // Hashed build files, fonts and the game's own pictures: cache first. A file
  // that's missing comes back as the home page, marked OK: never keep that.
  const fixed =
    (url.origin === location.origin && (url.pathname.startsWith('/_site/') || url.pathname.startsWith('/hive-app/') || url.pathname.startsWith('/assets/hive/'))) ||
    url.hostname === 'fonts.gstatic.com';
  if (fixed) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if ((res.ok && !(res.headers.get('content-type') || '').includes('text/html')) || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      })),
    );
    return;
  }

  // Everything else (the font stylesheet, analytics): network, then any cached copy.
  if (url.hostname === 'fonts.googleapis.com') {
    e.respondWith(
      fetch(req)
        .then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; })
        .catch(() => caches.match(req)),
    );
  }
});
