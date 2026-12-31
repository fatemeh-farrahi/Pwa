const $ = (id) => document.getElementById(id)
const VERSION = '1.0.0'
const VAPID_PUBLIC_KEY = 'REPLACE_WITH_YOUR_VAPID_PUBLIC_KEY'

let deferredInstallPrompt = null
let swRegistration = null

function setText(id, text) { $(id).textContent = text }
function updateNetwork() {
  setText('networkStatus', navigator.onLine ? 'آنلاین' : 'آفلاین')
}
window.addEventListener('online', () => {
  updateNetwork()
  setText('queueStatus', 'اتصال برگشت؛ تلاش برای ارسال صف در حال انجام است.')
  swRegistration?.sync?.register('pwa-demo-sync').catch(() => {})
})
window.addEventListener('offline', updateNetwork)
updateNetwork()
setText('appVersion', VERSION)

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  deferredInstallPrompt = event
  $('installButton').hidden = false
})
$('installButton').addEventListener('click', async () => {
  if (!deferredInstallPrompt) {
    setText('updateMessage', 'اگر دکمه نصب در دسترس نیست، از منوی مرورگر گزینه Install یا Add to Home Screen را انتخاب کن.')
    return
  }
  deferredInstallPrompt.prompt()
  const choice = await deferredInstallPrompt.userChoice
  setText('updateMessage', choice.outcome === 'accepted' ? 'درخواست نصب پذیرفته شد.' : 'نصب لغو شد.')
  deferredInstallPrompt = null
})
window.addEventListener('appinstalled', () => setText('updateMessage', 'برنامه با موفقیت نصب شد.'))

async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) {
    setText('swStatus', 'پشتیبانی نمی‌شود')
    return
  }
  try {
    swRegistration = await navigator.serviceWorker.register('./sw.js', { scope: './' })
    await navigator.serviceWorker.ready
    setText('swStatus', 'فعال')
    swRegistration.addEventListener('updatefound', () => {
      const worker = swRegistration.installing
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) {
          setText('updateMessage', 'نسخه جدید آماده است؛ برای فعال‌سازی دکمه مربوط را بزن.')
        }
      })
    })
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      setText('updateMessage', 'نسخه جدید فعال شد. در صورت نیاز صفحه را تازه‌سازی کن.')
    })
  } catch (error) {
    setText('swStatus', 'خطا در ثبت')
    console.error(error)
  }
}
await registerServiceWorker()

$('checkUpdateButton').addEventListener('click', async () => {
  if (!swRegistration) return setText('updateMessage', 'Service Worker ثبت نشده است.')
  await swRegistration.update()
  setText('updateMessage', 'بررسی نسخه انجام شد. اگر نسخه جدیدی موجود باشد پیام آن نمایش داده می‌شود.')
})
$('skipWaitingButton').addEventListener('click', () => {
  const waiting = swRegistration?.waiting
  if (waiting) waiting.postMessage({ type: 'SKIP_WAITING' })
  else setText('updateMessage', 'نسخه جدیدی در انتظار فعال‌سازی نیست.')
})

const DB_NAME = 'pwa-lab'
const STORE = 'outbox'
function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true })
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}
async function enqueue(payload) {
  const db = await openDB()
  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).add({ payload, createdAt: Date.now() })
    tx.oncomplete = resolve
    tx.onerror = () => reject(tx.error)
  })
  db.close()
  try { await swRegistration?.sync?.register('pwa-demo-sync') } catch {}
}
async function readQueue() {
  const db = await openDB()
  const items = await new Promise((resolve, reject) => {
    const request = db.transaction(STORE).objectStore(STORE).getAll()
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  db.close()
  return items
}
$('queueButton').addEventListener('click', async () => {
  await enqueue({ message: 'درخواست نمونه', at: new Date().toISOString() })
  setText('queueStatus', navigator.onLine ? 'درخواست ذخیره شد؛ Background Sync در صورت پشتیبانی آن را ارسال می‌کند.' : 'آفلاین هستی؛ درخواست در IndexedDB صف شد.')
})
$('showQueueButton').addEventListener('click', async () => {
  const items = await readQueue()
  setText('queueStatus', `تعداد درخواست‌های منتظر: ${items.length}`)
})

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))
}
$('subscribeButton').addEventListener('click', async () => {
  try {
    if (!('PushManager' in window) || !('Notification' in window)) throw new Error('این مرورگر Push API را پشتیبانی نمی‌کند.')
    if (VAPID_PUBLIC_KEY.startsWith('REPLACE_')) throw new Error('ابتدا کلید عمومی VAPID را در app.js تنظیم کن.')
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') throw new Error('مجوز اعلان داده نشد.')
    const subscription = await swRegistration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
    })
    const response = await fetch('/api/subscribe', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(subscription)
    })
    if (!response.ok) throw new Error('ثبت اشتراک در سرور ناموفق بود؛ سرور Push را اجرا کن.')
    setText('pushStatus', 'اشتراک Push با موفقیت در سرور ثبت شد.')
  } catch (error) { setText('pushStatus', error.message) }
})
$('testPushButton').addEventListener('click', async () => {
  try {
    const response = await fetch('/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: 'PWA Lab', body: 'این یک اعلان آزمایشی است.' }) })
    if (!response.ok) throw new Error('سرور Push پاسخ موفق نداد.')
    setText('pushStatus', 'درخواست ارسال اعلان به سرور فرستاده شد.')
  } catch (error) { setText('pushStatus', error.message) }
})

$('shareButton').addEventListener('click', async () => {
  try {
    if (!navigator.share) throw new Error('Web Share API در این مرورگر پشتیبانی نمی‌شود.')
    await navigator.share({ title: document.title, text: 'آزمایشگاه قابلیت‌های PWA', url: location.href })
    setText('platformStatus', 'پنجره اشتراک‌گذاری باز شد.')
  } catch (error) { if (error.name !== 'AbortError') setText('platformStatus', error.message) }
})
$('badgeButton').addEventListener('click', async () => {
  if (!('setAppBadge' in navigator)) return setText('platformStatus', 'Badging API پشتیبانی نمی‌شود.')
  await navigator.setAppBadge(3)
  setText('platformStatus', 'نشان عدد ۳ روی آیکون تنظیم شد.')
})
$('copyButton').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(location.href); setText('platformStatus', 'لینک کپی شد.') }
  catch { setText('platformStatus', 'Clipboard API در این محیط مجوز ندارد.') }
})
$('periodicButton').addEventListener('click', async () => {
  try {
    if (!('periodicSync' in swRegistration)) throw new Error('Periodic Background Sync پشتیبانی نمی‌شود.')
    const permission = await navigator.permissions.query({ name: 'periodic-background-sync' })
    if (permission.state !== 'granted') throw new Error('مرورگر مجوز Periodic Sync را صادر نکرد.')
    await swRegistration.periodicSync.register('pwa-periodic-demo', { minInterval: 24 * 60 * 60 * 1000 })
    setText('platformStatus', 'درخواست همگام‌سازی دوره‌ای ثبت شد؛ زمان اجرا در اختیار مرورگر است.')
  } catch (error) { setText('platformStatus', error.message) }
})

$('note').value = localStorage.getItem('pwa-lab-note') || ''
$('note').addEventListener('input', (event) => {
  localStorage.setItem('pwa-lab-note', event.target.value)
  setText('storageStatus', 'یادداشت ذخیره شد.')
})
