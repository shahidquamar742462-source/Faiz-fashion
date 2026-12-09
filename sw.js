const CACHE_NAME = 'faiz-fashion-v151';
const IMG_CACHE = 'qumo-img-v1';   // product images (public)
const LIB_CACHE = 'qumo-lib-v1';   // Firebase SDK (version wali files)
const IMG_LIMIT = 200;
const ASSETS = ['./', './index.html', './manifest.json', './logo.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => Promise.all(ASSETS.map(a => cache.add(a).catch(()=>{})))));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(names => Promise.all(names.map(c => { if (c.startsWith('faiz-fashion-') && c !== CACHE_NAME) return caches.delete(c); })))
    .then(() => self.clients.claim())
  );
});

async function trim(cache, limit) {
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - limit)).map(k => cache.delete(k)));
}

// Pehle cache, na mile to network
async function cacheFirst(event, name, limit) {
  const cache = await caches.open(name);
  const url = event.request.url;
  const hit = await cache.match(url);
  if (hit) return hit;
  try {
    const res = await fetch(url, { mode: 'cors', credentials: 'omit' });
    if (res.ok) event.waitUntil(cache.put(url, res.clone()).then(() => limit && trim(cache, limit)).catch(()=>{}));
    return res;
  } catch (e) {
    return fetch(event.request);
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);

  if (url.hostname === 'res.cloudinary.com' && url.pathname.includes('/image/upload/')) {
    event.respondWith(cacheFirst(event, IMG_CACHE, IMG_LIMIT));
    return;
  }
  if (url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/')) {
    event.respondWith(cacheFirst(event, LIB_CACHE));
    return;
  }
  // Baaki bahar ki cheezein (Firestore, login, payment, upload) kabhi cache nahi
  if (url.origin !== self.location.origin || url.searchParams.has('ping')) return;

  const save = (res) => {
    if (res.ok) { const copy = res.clone(); event.waitUntil(caches.open(CACHE_NAME).then(c => c.put(req, copy)).catch(()=>{})); }
    return res;
  };

  // PAGE: network pehle (naya code), 3 sec me na aaye to cache
  if (req.mode === 'navigate') {
    const net = fetch(req).then(save);
    const slow = new Promise((_, reject) => setTimeout(reject, 3000));
    event.respondWith(
      Promise.race([net, slow]).catch(async () =>
        (await caches.match(req, { ignoreSearch: true })) || net.catch(() => caches.match('./index.html')))
    );
    return;
  }

  // STATIC: cache turant, peeche se update
  event.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(save);
    if (hit) { event.waitUntil(net.catch(()=>{})); return hit; }
    return net;
  }));
});
