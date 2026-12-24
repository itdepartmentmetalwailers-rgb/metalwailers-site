// La web anterior era de Flutter y dejó este service worker instalado en los navegadores de quienes ya la visitaron.
// Mientras exista en esa ruta, el navegador lo actualiza por éste, que borra lo guardado y se desinstala.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const c of await caches.keys()) await caches.delete(c);
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url);
})()));
