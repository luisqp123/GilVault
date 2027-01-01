// Service worker: la app abre sin conexión (los datos vienen de la última copia guardada).
const VERSION = 'gilvault-v24';
const ARCHIVOS = ['./', 'index.html', 'style.css?v=24', 'app.js?v=24', 'sprites.js?v=24', 'demo.js?v=24', 'gato.js?v=24', 'aventura.js?v=24', 'manifest.webmanifest', 'heroe/idle_anim.svg?v=24', 'heroe/idle.png?v=24', 'heroe/caminata.png?v=24', 'heroe/vuelta.png?v=24', 'heroe/cansado.png?v=24', 'heroe/fogata.png?v=24', 'heroe/hechizo.png?v=24',
  'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return; // la API (POST) siempre va a la red
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    // Red primero (revalidando la caché HTTP) para tener siempre la última versión; caché si no hay conexión.
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => {
      const copia = r.clone(); caches.open(VERSION).then(c => c.put(req, copia)); return r;
    }).catch(() => caches.match(req).then(r => r || caches.match('index.html'))));
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    // Fuentes: caché primero.
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
      const copia = res.clone(); caches.open(VERSION).then(c => c.put(req, copia)); return res;
    })));
  }
});
