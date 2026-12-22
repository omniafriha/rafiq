// Loaded by the generated service worker (workbox importScripts). Shows Rafiq's reminders.
self.addEventListener('push', event => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (e) { d = { body: event.data && event.data.text() }; }
  event.waitUntil(self.registration.showNotification(d.title || 'رفيق', {
    body: d.body || '', tag: d.tag, lang: 'ar', dir: 'rtl',
    icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { url: d.url || 'home' },
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || 'home';
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if ('focus' in c) { c.postMessage({ type: 'rafiq-open', target }); return c.focus(); }
    }
    return self.clients.openWindow(new URL('./#' + target, self.registration.scope).href);
  })());
});
