# پروژه آموزشی PWA با React و JavaScript و Vite

## پیش‌نیازها و اجرا
- Node.js نسخه LTS و npm
- نصب وابستگی‌ها: `npm install`
- اجرای توسعه: `npm run dev`
- ساخت نسخه نهایی: `npm run build`
- پیش‌نمایش نسخه نهایی: `npm run preview`

برای تست نصب‌پذیری و Service Worker، نسخه build شده را با preview و روی localhost باز کن. در محیط واقعی سایت باید HTTPS داشته باشد.

## ساختار پروژه
- `index.html`: نقطه ورود HTML و metadata اولیه.
- `src/main.jsx`: اتصال React به DOM و ثبت Service Worker.
- `src/App.jsx`: رابط و منطق Task Manager، تشخیص آنلاین/آفلاین، نصب و ذخیره محلی.
- `src/style.css`: ظاهر و واکنش‌گرایی.
- `vite.config.js`: تنظیم Vite، پلاگین PWA، Manifest و Workbox.
- `public/icons`: آیکون‌های نصب PWA.
- `package.json`: وابستگی‌ها و فرمان‌های اجرایی.

## PWA چیست؟
Progressive Web App برنامه‌ای وبی است که با استفاده از قابلیت‌های مرورگر تجربه‌ای نزدیک به اپلیکیشن نصب‌شده ارائه می‌کند. سه جزء مهم آن HTTPS، Web App Manifest و Service Worker هستند.

## تنظیمات مهم vite.config.js
- `VitePWA`: یکپارچه‌سازی تولید و ثبت Service Worker و Manifest با Vite.
- `registerType: 'autoUpdate'`: فعال‌سازی خودکار نسخه جدید Service Worker.
- `manifest`: نام، آیکون، رنگ، زبان، جهت RTL و نحوه باز شدن برنامه.
- `display: 'standalone'`: اجرای برنامه در حالت شبیه اپلیکیشن.
- `start_url` و `scope`: مسیر شروع و محدوده برنامه.
- `workbox.globPatterns`: فایل‌های build شده‌ای که در precache ذخیره می‌شوند.
- `navigateFallback`: بازگرداندن index.html برای مسیرهای SPA در حالت آفلاین.
- `cleanupOutdatedCaches`: پاک‌سازی Cacheهای قدیمی.
- `clientsClaim` و `skipWaiting`: کمک به فعال‌شدن سریع Service Worker جدید.

## استراتژی‌های Cache
- **Precache**: ذخیره فایل‌های اصلی برنامه هنگام نصب Service Worker.
- **CacheFirst**: ابتدا Cache و سپس شبکه؛ مناسب فایل‌های کم‌تغییر.
- **NetworkFirst**: ابتدا شبکه و در صورت شکست استفاده از Cache؛ مناسب داده‌هایی که تازگی مهم است.
- **NetworkOnly**: فقط شبکه.
- **CacheOnly**: فقط Cache.
- **StaleWhileRevalidate**: نمایش سریع Cache و به‌روزرسانی هم‌زمان آن از شبکه.

اطلاعات محرمانه را بدون طراحی امنیتی مناسب در Cache ذخیره نکن.

## قابلیت‌های پیاده‌سازی‌شده
- وضعیت آنلاین/آفلاین با `navigator.onLine` و رویدادهای `online` و `offline`.
- درخواست نصب با `beforeinstallprompt` در مرورگرهای پشتیبان.
- ذخیره Taskها در `localStorage`.
- مدیریت وضعیت رابط با `useState` و `useEffect`.
- Service Worker و کش فایل‌های اصلی با Workbox.

نکته: `navigator.onLine` تضمین نمی‌کند اینترنت واقعاً به سرور دسترسی دارد.

## تست آفلاین
1. `npm run build`
2. `npm run preview`
3. سایت را باز کن تا Service Worker نصب و Cache کامل شود.
4. در Chrome DevTools بخش Application > Service Workers وضعیت را بررسی کن.
5. در Network گزینه Offline را فعال و صفحه را Refresh کن.

## قابلیت‌های قابل توسعه
- Push Notifications: نیازمند Push API، مجوز کاربر، Push Subscription و معمولاً Backend.
- Background Sync: صف درخواست‌ها و تلاش مجدد پس از برگشت شبکه؛ پشتیبانی مرورگرها متفاوت است.
- Periodic Background Sync: پشتیبانی محدود و وابسته به مرورگر و سیستم‌عامل.
- IndexedDB: مناسب داده‌های حجیم‌تر و ساختارمندتر از LocalStorage.
- Web Share API: اشتراک‌گذاری با امکانات سیستم‌عامل.
- Badging API: نمایش نشان روی آیکون در مرورگرهای پشتیبان.

Push و Background Sync در این پروژه فعال نشده‌اند، چون به طراحی Backend و مجوزهای کاربر نیاز دارند.
