import { useEffect, useState } from 'react'

const STORAGE_KEY = 'pwa-task-manager-tasks'

function readTasks() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? []
  } catch {
    return []
  }
}

export default function App() {
  const [tasks, setTasks] = useState(readTasks)
  const [title, setTitle] = useState('')
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [installPrompt, setInstallPrompt] = useState(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks))
  }, [tasks])

  useEffect(() => {
    const online = () => setIsOnline(true)
    const offline = () => setIsOnline(false)
    window.addEventListener('online', online)
    window.addEventListener('offline', offline)
    return () => {
      window.removeEventListener('online', online)
      window.removeEventListener('offline', offline)
    }
  }, [])

  useEffect(() => {
    const handler = (event) => {
      event.preventDefault()
      setInstallPrompt(event)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  function addTask(event) {
    event.preventDefault()
    const cleanTitle = title.trim()
    if (!cleanTitle) return
    setTasks((current) => [
      { id: crypto.randomUUID(), title: cleanTitle, completed: false },
      ...current
    ])
    setTitle('')
  }

  function toggleTask(id) {
    setTasks((current) =>
      current.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task
      )
    )
  }

  function deleteTask(id) {
    setTasks((current) => current.filter((task) => task.id !== id))
  }

  async function installApp() {
    if (!installPrompt) {
      setMessage('اگر دکمه نصب نمایش داده نمی‌شود، از منوی مرورگر گزینه Install app یا Add to Home Screen را انتخاب کن.')
      return
    }
    installPrompt.prompt()
    const result = await installPrompt.userChoice
    setMessage(result.outcome === 'accepted' ? 'درخواست نصب پذیرفته شد.' : 'نصب لغو شد.')
    setInstallPrompt(null)
  }

  const completed = tasks.filter((task) => task.completed).length

  return (
    <main className="page">
      <header className="topbar">
        <div>
          <p className="eyebrow">REACT · VITE · PWA</p>
          <h1>مدیریت کارها</h1>
          <p className="subtitle">کارهایت را ثبت کن؛ حتی بدون اینترنت ادامه بده.</p>
        </div>
        <button className="install-button" onClick={installApp}>نصب برنامه</button>
      </header>

      <section className={`connection ${isOnline ? 'online' : 'offline'}`}>
        <span className="dot" />
        {isOnline ? 'اتصال اینترنت برقرار است' : 'آفلاین هستی؛ برنامه همچنان قابل استفاده است'}
      </section>

      <section className="summary">
        <div><strong>{tasks.length}</strong><span>کل کارها</span></div>
        <div><strong>{completed}</strong><span>انجام‌شده</span></div>
        <div><strong>{tasks.length - completed}</strong><span>باقی‌مانده</span></div>
      </section>

      <section className="panel">
        <h2>کار جدید</h2>
        <form className="add-form" onSubmit={addTask}>
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="مثلاً مطالعه مفاهیم Service Worker"
            aria-label="عنوان کار"
          />
          <button type="submit">افزودن</button>
        </form>
      </section>

      <section className="panel">
        <div className="list-heading">
          <h2>فهرست کارها</h2>
          <span>{tasks.length} مورد</span>
        </div>
        {tasks.length === 0 ? (
          <p className="empty">هنوز کاری ثبت نکرده‌ای. اولین Task را اضافه کن.</p>
        ) : (
          <ul className="task-list">
            {tasks.map((task) => (
              <li className={task.completed ? 'task done' : 'task'} key={task.id}>
                <label>
                  <input
                    type="checkbox"
                    checked={task.completed}
                    onChange={() => toggleTask(task.id)}
                  />
                  <span>{task.title}</span>
                </label>
                <button className="delete-button" onClick={() => deleteTask(task.id)}>حذف</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {message && <p className="message" role="status">{message}</p>}
      <footer>اطلاعات این نسخه روی همین مرورگر ذخیره می‌شود.</footer>
    </main>
  )
}
