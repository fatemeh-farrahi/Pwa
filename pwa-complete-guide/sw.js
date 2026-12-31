const CACHE_VERSION = 'pwa-lab-v1'
const APP_SHELL = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.webmanifest',
  './offline.html',
  './icons/icon.svg'
]

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_VERSION).then((cache) => cache.addAll(APP_SHELL)))
  // عمداً skipWaiting خودکار اجرا نمی‌شود؛ کاربر از رابط برنامه نسخه جدید را فعال می‌کند.
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key)))
    await self.clients.claim()
  })())
})

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting()
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(request)
        const cache = await caches.open(CACHE_VERSION)
        cache.put('./index.html', fresh.clone())
        return fresh
      } catch {
        return (await caches.match(request)) || (await caches.match('./index.html')) || (await caches.match('./offline.html'))
      }
    })())
    return
  }

  event.respondWith((async () => {
    const cached = await caches.match(request)
    const network = fetch(request).then((response) => {
      if (response.ok) caches.open(CACHE_VERSION).then((cache) => cache.put(request, response.clone()))
      return response
    })
    return cached || network.catch(() => caches.match('./offline.html'))
  })())
})

self.addEventListener('sync', (event) => {
  if (event.tag === 'pwa-demo-sync') event.waitUntil(flushOutbox())
})
async function flushOutbox() {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open('pwa-lab', 1)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
    request.onupgradeneeded = () => request.result.createObjectStore('outbox', { keyPath: 'id', autoIncrement: true })
  })
  const items = await new Promise((resolve, reject) => {
    const request = db.transaction('outbox').objectStore('outbox').getAll()
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  // endpoint نمایشی است؛ برای ارسال واقعی، آن را به API واقعی خودت تغییر بده.
  for (const item of items) {
    const response = await fetch('/api/sync-demo', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(item.payload)
    })
    if (!response.ok) throw new Error('ارسال ناموفق؛ مرورگر می‌تواند Sync را دوباره تلاش کند.')
    await new Promise((resolve, reject) => {
      const tx = db.transaction('outbox', 'readwrite')
      tx.objectStore('outbox').delete(item.id)
      tx.oncomplete = resolve
      tx.onerror = () => reject(tx.error)
    })
  }
  db.close()
}

self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'pwa-periodic-demo') event.waitUntil((async () => {
    // محل اجرای کار سبک دوره‌ای؛ اجرای دقیق و تضمین‌شده نیست.
    await self.registration.showNotification('همگام‌سازی دوره‌ای', { body: 'مرورگر اجرای رویداد دوره‌ای را مجاز دانست.' })
  })())
})

self.addEventListener('push', (event) => {
  let data = { title: 'اعلان PWA', body: 'یک پیام جدید دریافت شد.', url: './' }
  try { if (event.data) data = { ...data, ...event.data.json() } } catch {}
  event.waitUntil(self.registration.showNotification(data.title, {
    body: data.body,
    icon: './icons/icon.svg',
    badge: './icons/icon.svg',
    data: { url: data.url || './' }
  }))
})
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = new URL(event.notification.data?.url || './', self.location.href).href
  event.waitUntil((async () => {
    const windows = await clients.matchAll({ type: 'window', includeUncontrolled: true })
    const existing = windows.find((client) => client.url === target)
    if (existing) return existing.focus()
    return clients.openWindow(target)
  })())
})
