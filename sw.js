// App-shell cache. Network-FIRST so the phone always gets the newest app when it
// has internet, and still works offline from the last cached copy. Stories load
// from GitHub (needs internet); pasted stories and the app work offline once cached.
const CACHE = 'book-reader-v3';
const SHELL = ['book-reader.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // never touch GitHub / Anthropic API calls
  if (url.hostname.endsWith('github.com') || url.hostname.endsWith('githubusercontent.com') || url.hostname.endsWith('anthropic.com')) return;
  if (url.origin !== location.origin) return;
  // network-first: fetch fresh, update the cache, fall back to cache when offline
  e.respondWith(
    fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
      return res;
    }).catch(() => caches.match(e.request).then(hit => hit || caches.match('book-reader.html')))
  );
});
