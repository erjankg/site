// Выключатель старого service worker (старый сайт регистрировал /sw.js и кэшировал страницы).
// Браузер посетителя сам находит этот файл при заходе → ставит его → он чистит кэши,
// снимает себя и перезагружает открытые вкладки уже с новым сайтом. Новый сайт SW не использует.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) await caches.delete(key);
    await self.registration.unregister();
    for (const client of await self.clients.matchAll({ type: 'window' })) client.navigate(client.url);
  })());
});
