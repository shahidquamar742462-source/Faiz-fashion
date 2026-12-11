const CACHE_NAME = 'faiz-fashion-v155';
const IMG_CACHE = 'qumo-img-v1';   // product images (public)
const LIB_CACHE = 'qumo-lib-v1';   // Firebase SDK (version wali files)
const IMG_LIMIT = 200;
const SCOPE = self.registration.scope;
const SHELL_KEY = new URL('./index.html', SCOPE).href;
const ASSETS = ['./manifest.json', './logo.png'];

// Redirect wala response Safari navigation par reject karta hai, isliye saaf copy banate hain
function clean(res) {
  if (!res.redirected && res.type !== 'opaqueredirect') return res;
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: res.headers });
}

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then(async (cache) => {
    await Promise.all(ASSETS.map(a => cache.add(a).catch(() => {})));
    try {
      const r = await fetch(SCOPE, { cache: 'no-cache' });
      if (r.ok) await cache.put(SHELL_KEY, clean(r));
    } catch (e) {}
  }));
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

  // PAGE: network pehle (naya code), 1.5 sec me na aaye to cache turant
  if (req.mode === 'navigate') {
    const isShell = url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');
    const key = isShell ? SHELL_KEY : req.url;
    const net = (isShell ? fetch(SCOPE, { cache: 'no-cache' }) : fetch(req.url)).then((r) => {
      if (!r.ok) return r;
      const c = clean(r);
      event.waitUntil(caches.open(CACHE_NAME).then(x => x.put(key, c.clone())).catch(() => {}));
      return c;
    });
    const slow = new Promise((_, reject) => setTimeout(reject, 1500));
    event.respondWith(
      Promise.race([net, slow]).catch(async () =>
        (await caches.match(key)) || net.catch(() => caches.match(SHELL_KEY)))
    );
    return;
  }

  // STATIC: cache turant, peeche se update
  const save = (res) => {
    if (res.ok) { const copy = res.clone(); event.waitUntil(caches.open(CACHE_NAME).then(c => c.put(req, copy)).catch(()=>{})); }
    return res;
  };
  event.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(save);
    if (hit) { event.waitUntil(net.catch(()=>{})); return hit; }
    return net;
  }));
});
