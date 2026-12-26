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

/** Klaarleggen welke melding is aangetikt; de app haalt dit op (src/lib/tapped.ts). */
async function remember(tag) {
  try {
    const cache = await caches.open('fattypal-melding')
    await cache.put('/melding', new Response(JSON.stringify({ tag, at: Date.now() })))
  } catch {
    // Dan opent de app gewoon op het dagscherm.
  }
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    (async () => {
      await remember(event.notification.tag)
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const open = windows.find((w) => 'focus' in w)
      if (!open) return self.clients.openWindow('/')
      try {
        await open.focus()
        open.postMessage('melding')
      } catch {
        await self.clients.openWindow('/')
      }
    })(),
  )
})
