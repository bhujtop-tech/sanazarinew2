// The old installable web app (PWA) is retired: the Android app and /MyTrip/ replaced it.
// Browsers that still have its service worker fetch this file, clear the old cached pages and remove the worker,
// so every visitor gets the live site. Keep this file; deleting it would leave old caches on some phones.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) await caches.delete(key);
    await self.registration.unregister();
  })());
});
