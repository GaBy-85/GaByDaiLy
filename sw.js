/* GaByDaiLy · Service Worker: la app funciona sin conexión.
   Comparte dominio con GaByFiT en GitHub Pages, así que solo toca las cachés
   que empiezan por "gabydaily-". Al publicar cambios, sube el número de versión. */
const CACHE = 'gabydaily-v2';
const ASSETS = [
  './index.html', './styles.css', './app.js', './manifest.json',
  './icon-192.png', './icon-512.png', './apple-touch-icon.png', './avatar.png'
];

self.addEventListener('install', (e) => {
  // Recurso a recurso: si falta alguno (p. ej. avatar.png) no se rompe la instalación
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(ASSETS.map((a) => c.add(new Request(a, { cache: 'reload' })).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('gabydaily-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;

  // Abrir la app (también con ?pay=1&amount=…) sirve siempre index.html sin los parámetros:
  // el importe y el comercio no se envían al servidor ni se guardan en la caché.
  const key = req.mode === 'navigate' ? new URL('./index.html', self.registration.scope).href : req.url;

  e.respondWith(caches.open(CACHE).then((c) => c.match(key).then((hit) => {
    const net = fetch(req.mode === 'navigate' ? key : req).then((res) => {
      if (res && res.ok) c.put(key, res.clone());
      return res;
    });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  })));
});
