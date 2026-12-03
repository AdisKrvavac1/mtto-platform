/* MTTO portal: service worker samo za web push obavijesti (F4-11). Ne kešira stranice. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (_) { d = { body: event.data ? event.data.text() : '' }; }
  const url = typeof d.url === 'string' && d.url.startsWith('/') ? d.url : '/vijesti';
  event.waitUntil(self.registration.showNotification(d.title || 'Ministarstvo trgovine, turizma i zaštite okoliša HNK', {
    body: d.body || '',
    icon: '/mtto-grb.svg',
    badge: '/mtto-grb.svg',
    lang: 'bs',
    tag: typeof d.tag === 'string' ? d.tag : 'mtto-objave',
    renotify: true,
    data: { url },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data && event.notification.data.url ? event.notification.data.url : '/vijesti', self.location.origin).href;
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) if (c.url === url && 'focus' in c) return c.focus();
    return self.clients.openWindow(url);
  })());
});
