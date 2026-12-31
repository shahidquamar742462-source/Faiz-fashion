// Push notification: app band ho tab bhi dikhata hai. Koi customer data yahan nahi hota.
const BASE = new URL('./', self.location).href;

self.addEventListener('push', (event) => {
  let d = {};
  try { const j = event.data.json(); d = j.data || j.notification || j; } catch (e) { return; }
  event.waitUntil(self.registration.showNotification(String(d.title || 'QUMO').slice(0, 80), {
    body: String(d.body || '').slice(0, 200),
    icon: BASE + 'logo.png',
    badge: BASE + 'logo.png',
    tag: d.tag || undefined,
    data: { page: d.page === 'rider' ? 'delivery.html' : d.page === 'barber' ? 'barber.html' : 'index.html' },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = BASE + ((event.notification.data && event.notification.data.page) || 'index.html');
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) if (c.url.startsWith(url) && 'focus' in c) return c.focus();
    return clients.openWindow(url);
  }));
});

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
