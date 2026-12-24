// My Trip on the iPhone Home Screen: shows trip notifications. Registered only for /MyTrip/, caches nothing.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch { /* show the plain title below */ }
  event.waitUntil(self.registration.showNotification(d.title || 'Sanzari Tourism', {
    body: d.body || '',
    tag: d.tag || undefined,
    icon: '/icon-192.png',
    data: { url: d.url || '/MyTrip/' },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL((event.notification.data && event.notification.data.url) || '/MyTrip/', self.location.origin).href;
  event.waitUntil((async () => {
    if (url.startsWith(self.registration.scope)) {
      for (const c of await self.clients.matchAll({ type: 'window' })) {
        if (c.url.startsWith(self.registration.scope)) return c.focus();
      }
    }
    return self.clients.openWindow(url);
  })());
});
