// Hoort bij de service worker (zie vite.config.ts): toont meldingen en opent de app.
self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data.json()
  } catch {
    // Leeg of onleesbaar: toch iets tonen, dat is verplicht op iOS.
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'FattyPal', {
      body: data.body || '',
      tag: data.tag,
      icon: '/icon-192.png',
    }),
  )
})
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      const open = windows.find((w) => 'focus' in w)
      return open ? open.focus() : self.clients.openWindow('/')
    }),
  )
})
