/* Recibe las notificaciones aunque la app esté cerrada. No guarda copias de la página: siempre se usa la más nueva. */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('push', function (e) {
  var d = {}; try { d = e.data.json(); } catch (x) { d = {}; }
  e.waitUntil(self.registration.showNotification(d.t || 'IMPERIA', { body: d.x || 'Tienes un aviso nuevo.', icon: 'icono-192.png', badge: 'insignia-96.png', tag: 'imperia-' + (d.n || ''), lang: 'es-MX', data: { u: d.u || '', t: d.t || '', x: d.x || '' } }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var d = e.notification.data || {}, u = /^https:\/\/script\.google\.com\//.test(d.u || '') ? d.u : '', iphone = /iPhone|iPad|iPod/.test(self.navigator.userAgent);
  /* En iPhone se abre primero esta página, con el aviso y el botón para ir a la app. */
  var destino = u && !iphone ? u : './' + (u ? '?u=' + encodeURIComponent(u) + '&x=' + encodeURIComponent(d.t) + '&y=' + encodeURIComponent(d.x) : '');
  e.waitUntil(self.clients.openWindow(destino));
});
