
// This is a basic service worker file.
// You can add more complex caching strategies here.

self.addEventListener('install', (event) => {
  console.log('Service Worker installing.');
});

self.addEventListener('activate', (event) => {
  console.log('Service Worker activating.');
});

self.addEventListener('fetch', (event) => {
  // Basic fetch handling
  event.respondWith(fetch(event.request));
});
