import express from 'express'
import cors from 'cors'
import webpush from 'web-push'
import dotenv from 'dotenv'

dotenv.config()
const app = express()
app.use(cors())
app.use(express.json())
const { VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY } = process.env
if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY || VAPID_PUBLIC_KEY.includes('PASTE_')) {
  console.warn('VAPID keys are missing. Generate them with: npm run vapid')
} else {
  webpush.setVapidDetails(VAPID_SUBJECT || 'mailto:admin@example.com', VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY)
}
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
    url: '/'
  })
  const results = await Promise.allSettled([...subscriptions.values()].map((sub) => webpush.sendNotification(sub, payload)))
  results.forEach((result, index) => {
    if (result.status === 'rejected' && result.reason?.statusCode === 410) {
      const endpoint = [...subscriptions.keys()][index]
      subscriptions.delete(endpoint)
    }
  })
  res.json({ sent: results.filter((r) => r.status === 'fulfilled').length, total: results.length })
})
app.post('/api/sync-demo', (_req, res) => res.json({ ok: true, note: 'Demo endpoint received the queued payload.' }))
const port = Number(process.env.PORT || 3000)
app.listen(port, () => console.log(`PWA demo server listening on http://localhost:${port}`))
