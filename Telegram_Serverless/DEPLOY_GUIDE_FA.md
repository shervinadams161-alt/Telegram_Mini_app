# راهنمای کامل استقرار MiroNime (مرحله به مرحله)

از نصب Node.js تا آپلود نهایی روی سرور تلگرام (tgcloud) و Cloudflare Worker.
تمام مراحل به زبان فارسی توضیح داده شده‌اند.

---

## فهرست مطالب
1. نصب Node.js و npm
2. دریافت کدها (کلون کردن ریپو)
3. نصب وابستگی‌ها
4. پیکربندی رازهای tgcloud (فایل secrets.js)
5. ساخت فرانت‌اند (Build)
6. پیکربندی Cloudflare Worker (رازها و wrangler)
7. مهاجرتی دیتابیس tgcloud (migrate)
8. آپلود بک‌اند tgcloud (push)
9. استقرار Cloudflare Worker (wrangler deploy)
10. تست نهایی و حل مشکل

---

## ۱. نصب Node.js و npm

کدهای این پروژه نیازمند Node.js نسخه ۲۲ یا بالاتر هستند.

### روی ویندوز (Windows)
1. به وب‌سایت رسمی [nodejs.org](https://nodejs.org/) بروید.
2. نسخه **LTS** (معمولاً v22.x) را دانلود و نصب کنید.
3. بعد از نصب، ترمینال (PowerShell یا CMD) را باز کنید و نسخه را بررسی کنید:

```powershell
node -v
npm -v
```

### روی مک (macOS)
اگر Homebrew نصب است:

```bash
brew install node
```

یا از [nodejs.org](https://nodejs.org/) دانلود کنید.

### روی لینوکس (Ubuntu / Debian)
```bash
sudo apt update
sudo apt install -y nodejs npm
# اگر نسخه پایین است، از NodeSource استفاده کنید:
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
```

브رسی کنید:
```bash
node -v   # باید v22.x یا بالاتر نشان دهد
npm -v
```

---

## ۲. دریافت کدها (کلون کردن ریپو)

کدها روی GitHub در این شاخه هستند:
`arena/864d4924-telegram-mini-app`

```bash
git clone https://github.com/shervinadams161-alt/Telegram_Mini_app.git
cd Telegram_Mini_app
git checkout arena/864d4924-telegram-mini-app
```

ساختار اصلی کدها در پوشه `Telegram_Serverless/` است.

---

## ۳. نصب وابستگی‌ها

از داخل پوشه `Telegram_Serverless/` اجرا کنید:

```bash
cd Telegram_Serverless
npm install
```

این دستور وابستگی‌های ریشه، `frontend/` و `cloudflare-worker/` را نصب می‌کند (به causa workspaces).

اگر خطا داد، به صورت جداگانه اجرا کنید:
```bash
npm install
cd frontend && npm install
cd ../cloudflare-worker && npm install
cd ..
```

---

## ۴. پیکربندی رازهای tgcloud (فایل secrets.js)

فایل `tgcloud/lib/secrets.example.js` را کپی کنید به `tgcloud/lib/secrets.js`:

```bash
cp Telegram_Serverless/tgcloud/lib/secrets.example.js Telegram_Serverless/tgcloud/lib/secrets.js
```

سپس فایل `tgcloud/lib/secrets.js` را با یک ویرایشگر باز کنید و مقادیر زیر را پر کنید:

```js
export const secrets = {
  INTERNAL_SHARED_SECRET: 'اینجا یک راز بلند و تصادفی بنویسید',
  ADMIN_TG_IDS: '123456789,987654321', // آی دی عددی خودتون و ادمین‌ها (کاما‌جدا)
  BOT_USERNAME: 'mironime_bot', // نام کاربری ربات شما بدون @
  CLOUDFLARE_WORKER_BASE_URL: 'https://mironime-worker.<زیر دامنه>.workers.dev',
};
```

**نکات مهم:**
- این فایل **git-ignore شده است** و هرگز commit نمی‌شود.
- `INTERNAL_SHARED_SECRET` باید دقیقاً همان مجموعه‌ای باشد که بعداً در Cloudflare Worker هم ست می‌کنید.
- `ADMIN_TG_IDS` آی دی عددی تلگرام خودتون را بگذارید تا به داشبورد ادمین دسترسی داشته باشید.

---

## ۵. ساخت فرانت‌اند (Build)

فایل‌های React در پوشه `frontend/` هستند و خروجی构建 باید در پوشه `dist/` در ریشه `Telegram_Serverless/` قرار گیرد (توسط `vite.config.ts` تنظیم شده).

```bash
cd Telegram_Serverless/frontend
npm run build
```

بعد از اتمام، فایل‌ها در `../dist/` (یعنی `Telegram_Serverless/dist/`) ساخته می‌شوند.

تأیید کنید:
```bash
ls ../dist/
# باید index.html و پوشه assets را ببینید
```

---

## ۶. پیکربندی Cloudflare Worker

می进入 به پوشه `cloudflare-worker/`:

```bash
cd Telegram_Serverless/cloudflare-worker
```

### ۶.۱ ست کردن رازها (Secrets)
رازها هرگز در فایل ذخیره نمی‌شوند و باید از طریق دستور `wrangler secret put` ست شوند:

```bash
npx wrangler secret put INTERNAL_SHARED_SECRET
# مقدار را همان secrets.js بگذارید

npx wrangler secret put GEMINI_API_KEY
# یا OPENAI_API_KEY (برای ترجمه خلاصه به فارسی)

npx wrangler secret put OPENAI_API_KEY
# اختیاری، اگر Gemini نمی‌خواهید

npx wrangler secret put TELEGRAM_BOT_TOKEN
# توکن ربات از @BotFather

npx wrangler secret put R2_ACCESS_KEY_ID
npx wrangler secret put R2_SECRET_ACCESS_KEY
# برای آپلود تصاویر به R2 (اختیاری اگر هنوز ر bucket ندارید)

npx wrangler secret put QSTASH_TOKEN
# اختیاری، برای ارسال massif اعلان‌ها
```

### ۶.۲ تنظیمات wrangler.jsonc
فایل `wrangler.jsonc` را باز کنید و در بخش `[vars]` مقدار `API_BASE` را به آدرس Worker خود تغییر دهید (بعد از است первое بار می‌توانید بروز کنید).

---

## ۷. مهاجرتی دیتابیس tgcloud (migrate)

دیتابیس Telegrass Serverless به صورت SQLite است و schéma در فایل `tgcloud/schema.js` تعریف شده است (۱۹ جدول، بدون Foreign Key).

ابتدا دستور migrate را اجرا کنید تا SQL تولید شود (این مرحله هنوز دیتابیس را تغییر نمی‌دهد):

```bash
cd Telegram_Serverless
npx tgcloud migrate
```

خروجی SQL را بررسی کنید. اگر همه راحت بود، دستور push را بزنید:

```bash
npx tgcloud push
```

این دستور هر دو کار را انجام می‌دهد:
- آپلود کدهای `tgcloud/` (endpoints, handlers, lib, schema)
- ایجاد جدول‌ها در دیتابیس Telegrass Serverless

**نکته:** قبل از اجرای `push` روی سرور producción، نسخه پشتیبان بگیرید.

---

## ۸. استقرار Cloudflare Worker (wrangler deploy)

اول dry-run کنید تا مطمئن شوید هر چیز درست است:

```bash
cd Telegram_Serverless/cloudflare-worker
npx wrangler deploy --dry-run
```

اگر خطایی نبود، استقرار واقعی را بزنید:

```bash
npx wrangler deploy
```

بعد از استقرار، آدرس Worker را take کنید (مثلاً `https://mironime-worker.xyz.workers.dev`) و آن را در `tgcloud/lib/secrets.js` در مقدار `CLOUDFLARE_WORKER_BASE_URL` بگذارید، سپس دوباره `npx tgcloud push` را بزنید تا tgcloud بداند Worker کجا است.

---

## ۹. تست نهایی

1. برنامه تلگرام را باز کنید و ربات مironیمه را استارت کنید.
2. دکمه Mini App را بزنید.
3. صفحات را بررسی کنید:
   - صفحه اصلی
   - آرشیو
   - جزئیات انیمه
   - رأی فصل
   - برنامه هفتگی
   - تیم ترجمه
   - پروفایل
   - داشبورد اد민 (فقط اگر آی دی شما در `ADMIN_TG_IDS` باشد)

4. اگر خطایی دید، لاگ‌ها را بررسی کنید:
   - tgcloud: لاگ‌های پنل Telegrass Serverless
   - Worker: `npx wrangler tail` در پوشه `cloudflare-worker/`

---

## ۱۰. خلاصه دستورات مهم (کپی‌پیست)

```bash
# ۱. کلون
git clone https://github.com/shervinadams161-alt/Telegram_Mini_app.git
cd Telegram_Mini_app
git checkout arena/864d4924-telegram-mini-app

# ۲. نصب
cd Telegram_Serverless
npm install

# ۳. رازهای tgcloud
cp tgcloud/lib/secrets.example.js tgcloud/lib/secrets.js
# secrets.js را باز کنید و پر کنید

# ۴. ساخت فرانت‌اند
cd frontend && npm run build && cd ..

# ۵. مهاجرتی و آپلود tgcloud
npx tgcloud migrate
npx tgcloud push

# ۶. Cloudflare Worker
cd cloudflare-worker
npx wrangler secret put INTERNAL_SHARED_SECRET
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put TELEGRAM_BOT_TOKEN
npx wrangler deploy --dry-run
npx wrangler deploy
```

---

## سوالات متداول

**سوال:** فایل `secrets.js` کجا است؟
**پاسخ:** در `tgcloud/lib/secrets.js` (از `secrets.example.js` کپی شده است و git-ignore شده).

**سوال:** آیا باید Supabase تنظیم کنم؟
**پاسخ:** خیر. این پروژه دیتابیس Telegrass Serverless (SQLite) را استفاده می‌کند و Supabase نیاز نیست.

**سوال:** رازهای Cloudflare کجا ست می‌شوند؟
**پاسخ:** فقط با دستور `wrangler secret put` و هرگز در فایل `.dev.vars` یا `wrangler.jsonc`.

**سوال:** خطای "module not found" در tgcloud می‌گیرم؟
**پاسخ:** مطمئن شوید هیچ import از `node:` یا npminside `tgcloud/` ندارید. فقط `sdk`, `sdk/db` و نسبی `.js` مجاز است.

---

این راهنمای کامل است. هر گاه مشکلی پیدا کردید، لاگ‌ها را چک کنید و اگر لازم است، repository را دوباره بیلد کنید.