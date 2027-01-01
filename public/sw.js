// Caches static files and an offline page only. Account, admin and checkout pages are never stored.
const V = 'bolupona-v1'; const base = new URL(self.registration.scope).pathname.replace(/\/$/, '');
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll([`${base}/offline`, `${base}/brand/logo.svg`])).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== V).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return; const p = u.pathname.slice(base.length);
  if (/^\/(build|fonts|brand)\//.test(p)) { e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(V).then((c) => c.put(e.request, copy)); } return r; }))); return; }
  if (e.request.mode === 'navigate' && !/^\/(admin|account|checkout|cart|pay|order|invoice|quote|booking|setup)/.test(p)) e.respondWith(fetch(e.request).catch(() => caches.match(`${base}/offline`)));
});
