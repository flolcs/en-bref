// Réseau d'abord, copie enregistrée ensuite : l'application s'ouvre même sans connexion.
const CACHE = 'en-bref-1';
const COQUILLE = ['./', 'style.css', 'app.js', 'manifest.webmanifest', 'icones/icone-192.png', 'donnees/catalogue.json'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(COQUILLE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const cle = url.origin + url.pathname;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const r = await fetch(e.request);
      if (r.ok) e.waitUntil(cache.put(cle, r.clone()));
      return r;
    } catch (erreur) {
      const copie = await cache.match(cle);
      if (!copie) throw erreur;
      const h = new Headers(copie.headers);
      h.set('x-copie', '1');
      return new Response(copie.body, { status: 200, headers: h });
    }
  })());
});

self.addEventListener('push', (e) => {
  let m = {};
  try { m = e.data.json(); } catch { /* message vide */ }
  e.waitUntil(self.registration.showNotification(m.titre || 'En bref', { body: m.texte || '', icon: 'icones/icone-192.png', tag: m.id, data: { onglet: m.onglet } }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const o = e.notification.data?.onglet;
  const url = new URL(o ? `./?onglet=${o}` : './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(async (l) => {
    if (!l.length) return self.clients.openWindow(url);
    await l[0].focus();
    return l[0].navigate(url).catch(() => {});
  }));
});
