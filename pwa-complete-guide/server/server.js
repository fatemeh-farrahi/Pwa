import express from 'express'
import cors from 'cors'
import webpush from 'web-push'
import dotenv from 'dotenv'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

dotenv.config()
const app = express()
app.use(cors())
app.use(express.json())
const here = dirname(fileURLToPath(import.meta.url))
// سرویس فایل‌های فرانت‌اند و API از یک origin برای ساده‌شدن Push و Background Sync
app.use(express.static(resolve(here, '../..')))

const { VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY } = process.env
if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY || VAPID_PUBLIC_KEY.includes('PASTE_')) {
  console.warn('VAPID keys are missing. Generate them with: npm run vapid')
} else {
  webpush.setVapidDetails(VAPID_SUBJECT || 'mailto:admin@example.com', VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY)
}
// فقط برای نمونه آموزشی؛ در تولید اشتراک‌ها باید در دیتابیس نگهداری شوند.
const subscriptions = new Map()

app.get('/api/health', (_req, res) => res.json({ ok: true }))
app.post('/api/subscribe', (req, res) => {
  const subscription = req.body
  if (!subscription?.endpoint || !subscription?.keys) return res.status(400).json({ error: 'Invalid subscription' })
  subscriptions.set(subscription.endpoint, subscription)
  res.status(201).json({ ok: true })
})
app.post('/api/push', async (req, res) => {
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY || VAPID_PUBLIC_KEY.includes('PASTE_')) {
    return res.status(503).json({ error: 'VAPID is not configured' })
  }
  const payload = JSON.stringify({
    title: req.body.title || 'PWA Lab',
    body: req.body.body || 'پیام آزمایشی',
    url: '/pwa-complete-guide/'
  })
  const entries = [...subscriptions.entries()]
  const results = await Promise.allSettled(entries.map(([, sub]) => webpush.sendNotification(sub, payload)))
  results.forEach((result, index) => {
    if (result.status === 'rejected' && result.reason?.statusCode === 410) subscriptions.delete(entries[index][0])
  })
  res.json({ sent: results.filter((r) => r.status === 'fulfilled').length, total: results.length })
})
app.post('/api/sync-demo', (_req, res) => res.json({ ok: true, note: 'Demo endpoint received the queued payload.' }))
const port = Number(process.env.PORT || 3000)
app.listen(port, () => console.log(`Open http://localhost:${port}/pwa-complete-guide/`))
