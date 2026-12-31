# آزمایشگاه جامع PWA با JavaScript خالص

این پروژه نمونه‌ای مستقل و آموزشی است: بدون React، بدون Vite، بدون Webpack و بدون مرحله Build. فقط HTML، CSS، JavaScript استاندارد، Web App Manifest، Service Worker و یک Backend کوچک Node.js برای Push Notification.

> «همه قابلیت‌های PWA» مجموعه‌ای ثابت و یکسان در همه مرورگرها نیست. نصب، اعلان، Background Sync، Periodic Sync و Badging به مرورگر، سیستم‌عامل، مجوز کاربر و HTTPS وابسته‌اند. این مخزن قابلیت‌های اصلی و APIهای مهم را پوشش می‌دهد و محدودیت هرکدام را توضیح می‌دهد.

## 1) اجرای پروژه

پیش‌نیاز: Node.js نسخه LTS و npm.

~~~bash
cd pwa-complete-guide/server
npm install
cp .env.example .env
npm start
~~~

سپس آدرس زیر را باز کن:

http://localhost:3000/pwa-complete-guide/

برای تست Service Worker روی localhost نیاز به HTTPS نیست؛ در سرور واقعی باید HTTPS فعال باشد.

## 2) ساختار فایل‌ها

| فایل | مسئولیت |
|---|---|
| index.html | صفحه اصلی و اجزای آزمایشی |
| styles.css | ظاهر و واکنش‌گرایی |
| app.js | نصب، آپدیت، Push subscription، ذخیره‌سازی و APIهای مرورگر |
| manifest.webmanifest | نام، آیکون، رنگ و حالت اجرای اپ |
| sw.js | Cache، آفلاین، به‌روزرسانی، Push و Background Sync |
| offline.html | صفحه جایگزین هنگام قطع شبکه |
| icons/icon.svg | آیکون برنامه |
| server/server.js | سرور استاتیک و APIهای نمونه Push |
| server/.env.example | الگوی تنظیم کلیدهای VAPID |

## 3) Web App Manifest

Manifest شناسنامه وب‌اپ است:
- name و short_name: نام کامل و کوتاه برنامه.
- start_url: صفحه شروع هنگام بازکردن اپ نصب‌شده.
- scope: مسیرهایی که در محدوده اپلیکیشن قرار می‌گیرند.
- display: standalone: اجرای برنامه در پنجره‌ای شبیه اپلیکیشن.
- theme_color و background_color: رنگ پوسته و پس‌زمینه آغازین.
- icons: آیکون‌های قابل استفاده در نصب.

در محصول واقعی بهتر است آیکون‌های PNG استاندارد 192×192 و 512×512 هم کنار SVG قرار بگیرند؛ پشتیبانی و الزامات نصب بین پلتفرم‌ها یکسان نیست.

## 4) Service Worker و چرخه عمر

Service Worker اسکریپتی مستقل از صفحه است که مرورگر آن را در پس‌زمینه مدیریت می‌کند. می‌تواند درخواست شبکه را کنترل کند، Cache را مدیریت کند و رویدادهایی مثل Push را دریافت کند.

چرخه عمر:
1. Register: صفحه فایل sw.js را ثبت می‌کند.
2. Install: فایل‌های App Shell در Cache ذخیره می‌شوند.
3. Waiting: نسخه جدید می‌تواند منتظر بسته‌شدن صفحه‌های نسخه قبلی بماند.
4. Activate: نسخه جدید فعال و Cacheهای قدیمی پاک‌سازی می‌شوند.
5. Fetch: درخواست‌های تحت Scope از Service Worker عبور می‌کنند.

در این پروژه فعال‌سازی نسخه جدید با دکمه انجام می‌شود: پیام SKIP_WAITING به worker منتظر می‌رسد و سپس skipWaiting() اجرا می‌شود. استفاده بی‌قید از skipWaiting ممکن است باعث ناسازگاری صفحه باز با فایل‌های نسخه جدید شود؛ در اپ واقعی باید استراتژی آپدیت آگاهانه انتخاب شود.

## 5) آفلاین و استراتژی‌های Cache

فایل sw.js در رویداد install، App Shell را با cache.addAll() ذخیره می‌کند. در رویداد fetch:
- Navigation: ابتدا شبکه؛ در صورت قطع اینترنت، نسخه ذخیره‌شده صفحه اصلی و سپس offline.html برگردانده می‌شود.
- فایل‌های استاتیک: Cache-first با به‌روزرسانی Cache پس از پاسخ موفق شبکه.
- درخواست‌های غیر GET و درخواست‌های cross-origin در این نمونه دستکاری نمی‌شوند.

الگوهای رایج:
- Cache First: ابتدا Cache؛ مناسب فایل‌های نسخه‌دار و کم‌تغییر.
- Network First: ابتدا شبکه؛ مناسب اطلاعاتی که تازگی آن مهم است.
- Stale While Revalidate: پاسخ سریع از Cache و به‌روزرسانی هم‌زمان از شبکه.
- Network Only: فقط شبکه؛ مناسب عملیات حساس و داده‌هایی که نباید کهنه شوند.
- Cache Only: فقط Cache؛ مناسب منابعی که از قبل در Cache هستند.
- Precache: ذخیره منابع شناخته‌شده در زمان نصب Service Worker.
- Runtime Cache: ذخیره پاسخ‌ها در زمان استفاده.

اطلاعات حساس، پاسخ‌های شخصی و داده‌های احراز هویت‌شده را بدون سیاست امنیتی دقیق Cache نکن. برای Cache باید سقف تعداد، زمان انقضا، نسخه‌بندی و پاک‌سازی داشته باشی.

## 6) Auto Update

مرورگر در مراجعه‌های بعدی فایل Service Worker را برای تغییر بررسی می‌کند. وقتی فایل تغییر کند، worker جدید نصب می‌شود و ممکن است در وضعیت waiting بماند. این پروژه:
- دکمه بررسی نسخه جدید دارد و registration.update() را صدا می‌زند.
- رویداد updatefound را گوش می‌دهد.
- پس از آماده‌شدن worker جدید، پیام نشان می‌دهد.
- با دکمه فعال‌سازی، پیام SKIP_WAITING می‌فرستد.
- با controllerchange فعال‌شدن کنترل‌گر جدید را تشخیص می‌دهد.

برای انتشار نسخه جدید، فایل sw.js یا منابع واردشده به Cache را تغییر بده و روی سرور Deploy کن. نسخه Cache در CACHE_VERSION هم باید در تغییرات ساختاری افزایش یابد.

## 7) Push Notification

Push با Notification محلی فرق دارد:
- Notification API: صفحه یا Service Worker اعلان محلی نشان می‌دهد.
- Push API: سرور Push Provider را از طریق subscription مطلع می‌کند؛ مرورگر پیام را به Service Worker می‌رساند.
- VAPID: کلید عمومی و خصوصی برای شناسایی سرور فرستنده در Web Push.

### راه‌اندازی Push

در پوشه server:

~~~bash
npm run vapid
~~~

خروجی شامل Public Key و Private Key است. آن‌ها را در فایل server/.env قرار بده و مقدار Public Key را در ثابت VAPID_PUBLIC_KEY فایل app.js نیز جایگزین کن. Private Key را هرگز داخل کد Frontend یا Git Commit قرار نده.

سپس:
1. npm start را اجرا کن.
2. صفحه را روی localhost یا HTTPS باز کن.
3. دکمه فعال‌سازی اعلان‌ها را بزن و مجوز مرورگر را بده.
4. اشتراک Push در /api/subscribe ثبت می‌شود.
5. با دکمه ارسال اعلان آزمایشی، API /api/push فراخوانی می‌شود.
6. رویداد push در Service Worker اعلان را نمایش می‌دهد.
7. کلیک روی اعلان با notificationclick برنامه را باز می‌کند.

**محدودیت نسخه آموزشی:** اشتراک‌ها در Map حافظه سرور نگهداری می‌شوند و با Restart از بین می‌روند. در Production باید Subscriptionها در دیتابیس ذخیره شوند، برای هر کاربر مجوز/مالکیت تعریف شود، endpointهای ارسال محافظت شوند، محدودیت نرخ و مدیریت خطا داشته باشی و اشتراک‌های منقضی حذف شوند. endpoint ارسال Push را بدون احراز هویت عمومی نگذار.

## 8) Background Sync و صف آفلاین

Background Sync برای به تعویق انداختن ارسال درخواست تا برگشت اتصال شبکه طراحی شده است. در این نمونه:
1. payload در IndexedDB با نام outbox ثبت می‌شود.
2. صفحه تلاش می‌کند Sync با tag برابر pwa-demo-sync ثبت کند.
3. Service Worker رویداد sync را دریافت می‌کند.
4. داده‌های صف را به /api/sync-demo می‌فرستد.
5. پس از پاسخ موفق، رکورد از صف حذف می‌شود.
6. اگر ارسال شکست بخورد، Promise رد می‌شود تا مرورگر امکان تلاش مجدد داشته باشد.

پشتیبانی Background Sync محدود است. برای برنامه‌های حساس باید راهکار جایگزین در بازگشت آنلاین، retry با backoff، شناسه idempotency و مدیریت تعارض داده هم پیاده شود. این endpoint صرفاً Demo است.

## 9) Periodic Background Sync

Periodic Background Sync برای اجرای دوره‌ای کارهای پس‌زمینه است؛ مثلاً تازه‌سازی داده‌ها. زمان واقعی اجرا را مرورگر تعیین می‌کند و تضمینی نیست. پشتیبانی آن محدود و معمولاً نیازمند نصب بودن اپ و مجوز مناسب است. دکمه نمونه تلاش می‌کند tag آزمایشی ثبت کند؛ اگر API یا مجوز موجود نباشد، پیام خطا نمایش داده می‌شود.

## 10) APIهای تکمیلی استفاده‌شده

- beforeinstallprompt: نمایش پیشنهاد نصب سفارشی در مرورگرهای پشتیبان.
- appinstalled: تشخیص نصب برنامه.
- navigator.onLine و رویدادهای online/offline: نمایش وضعیت تقریبی اتصال؛ آنلاین‌بودن لزوماً به معنی دسترسی به API نیست.
- Web Share API: بازکردن Share Sheet سیستم‌عامل.
- Badging API: تنظیم شمارنده روی آیکون اپ نصب‌شده.
- Clipboard API: کپی لینک؛ معمولاً به Secure Context و تعامل کاربر نیاز دارد.
- Notification API: درخواست مجوز و نمایش اعلان.
- IndexedDB: پایگاه داده سمت مرورگر برای داده‌های ساختاریافته و صف عملیات.
- localStorage: ذخیره ساده یادداشت نمونه؛ همگام و مناسب داده‌های کوچک.
- Cache Storage: ذخیره پاسخ‌های شبکه برای Service Worker.

APIهای اختیاری باید همیشه با بررسی وجود قابلیت و مدیریت خطا استفاده شوند؛ در همه مرورگرها موجود نیستند.

## 11) تست قابلیت‌ها

1. برنامه را با npm start اجرا کن.
2. DevTools → Application → Manifest را برای Manifest بررسی کن.
3. Application → Service Workers را برای وضعیت worker ببین.
4. Network → Offline را فعال کن و صفحه را Refresh کن.
5. یک درخواست در صف آفلاین ثبت کن و سپس شبکه را برگردان.
6. برای تست Update، یک متن در index.html تغییر بده، نسخه Cache در sw.js را افزایش بده، صفحه را دوباره باز کن و Update را بررسی کن.
7. برای Push، VAPID را تنظیم کن و مجوز Notification بده.
8. در Application → Storage می‌توان Cache و IndexedDB را مشاهده کرد.

## 12) مواردی که باید در Production اضافه شوند

- HTTPS، دامنه معتبر و سیاست امنیتی Content Security Policy.
- آیکون‌های PNG با ابعاد استاندارد و screenshots در Manifest در صورت نیاز.
- IndexedDB schema migrations و پاک‌سازی داده‌ها.
- مدیریت Cache با expiration و نسخه‌بندی دقیق.
- Backend امن برای Push، ذخیره Subscription در DB، احراز هویت و rate limit.
- صف مقاوم با retry/backoff، idempotency و conflict resolution.
- مانیتورینگ خطاهای Service Worker و تست روی Android، iOS و Desktop.
- دسترس‌پذیری، تست عملکرد و استراتژی انتشار/rollback نسخه.

## منابع رسمی
- MDN PWA: https://developer.mozilla.org/docs/Web/Progressive_web_apps
- MDN Service Worker: https://developer.mozilla.org/docs/Web/API/Service_Worker_API
- MDN Manifest: https://developer.mozilla.org/docs/Web/Manifest
- MDN Push API: https://developer.mozilla.org/docs/Web/API/Push_API
- MDN Background Sync: https://developer.mozilla.org/docs/Web/API/Background_Synchronization_API
- web.dev PWA: https://web.dev/learn/pwa/
