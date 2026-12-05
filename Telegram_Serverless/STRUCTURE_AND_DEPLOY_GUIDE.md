# راهنمای ساخت و استقرار MiroNime (میرونیمه)

راهنمای کامل ساختار فایل‌ها، جایز رازها (secrets) و دستورات استقرار برای معماری هیبریدی
**Telegram Serverless (tgcloud) + Cloudflare Worker**.

---

## ۱. نمای کلی معماری

mierونیمه یک مینی‌اپ تلگرام برای تیم ترجمه انیمه است. arquitectura آن هیبریدی است:

| لایه | مسئولیت | تکنولوژی |
|------|----------|----------|
| بک‌اند اصلی | دیتابیس SQLite، پروفایل کاربران،ואהچ‌لیست،رأی،译者،فرم‌ها،Admin CMS،ارسال بخش (copyMessage)،پرداخت ستارگان، collectore کانال | **Telegram Serverless (tgcloud)** — فایل‌های `.js` خالص |
| سرویس معکوس (میکروسرویس) | ترجمه‌ی خلاصه به فارسی محاوره‌ای، نقشه‌ی ژانر فارسی، سنک MAL/Jikan با کرن، کش رسانه R2، لینک آپلود قبلی، Fan-out اعلان‌ها | **Cloudflare Worker** |
| فرانت‌اند | مینی‌اپ ۱۰۰٪ فارسی RTL با فونت Vazirmatn | React + Vite + Tailwind |
| میزبان استاتیک | build فرانت‌اند در `dist/` | tgcloud static hosting |

کلید تفکیک: **tgcloud** مالک دیتابیس و منطق تلگرامی است؛ **Cloudflare Worker** فقط از طریق `sdk.fetch` با هدر `X-MiroNime-Secret` فراخوانی می‌شود و کلیدهای AI/R2 هرگز در tgcloud نگهداری نمی‌شوند.

---

## ۲. شاخه‌ی دایرکتوری

```
Telegram_Serverless/
├── tgcloud/                     # بک‌اند اصلی (فقط فایل .js — هیچ TS/CSS/JSON/.npm)
│   ├── handlers/                # هاندلرهای ربات ( السطح یک سطح )
│   │   ├── message.js
│   │   ├── callback_query.js
│   │   ├── inline_query.js
│   │   ├── chat_member.js
│   │   ├── channel_post.js      # جمع‌آور پست‌های کانال + هشدار Topic اگر لینک نباشد
│   │   ├── edited_channel_post.js
│   │   └── pre_checkout_query.js # تایید پرداخت ستارگان
│   ├── endpoints/               # نقاط پایانه Mini App ( surface یک سطح )
│   │   ├── authSync, getHome, getAnimes, getAnimeDetail, deliverEpisode
│   │   ├── getGenres, getSeasonal, submitVote, getSchedule
│   │   ├── getTranslators, getTranslatorDetail
│   │   ├── getProfile, updateWatchlist, getNotifications
│   │   ├── getForms, submitForm, submitRequest, submitReport
│   │   ├── checkMembership, createPayment
│   │   ├── adminDashboard, adminAnime, adminTranslator, adminForms
│   │   ├── adminCollector, adminSettings, adminMedia
│   ├── lib/                     # ماژول‌های مشترک (ま Tavزات مجاز)
│   │   ├── config.js, secrets.example.js, auth.js, permissions.js
│   │   ├── validation.js, settings.js, time.js, genres.js
│   │   ├── telegram.js, anime.js, jikan.js, notifications.js
│   │   ├── payments.js, storage.js, collector.js, cloudflareBridge.js
│   │   └── secrets.js           #ِigenrate شده به صورت محلی (git-neglect) — رازها
│   └── schema.js                # DSL دیتابیس (۱۹ entities، بدون foreign key)
│
├── cloudflare-worker/           # میکروسرویس AI + ژانر + کرن + R2
│   ├── wrangler.jsonc           # پیکربندی Wrangler (R2 bucket، کرن، متغیرها)
│   ├── package.json / tsconfig.json
│   ├── .dev.vars.example        # الگو برای متغیرهای المحلي
│   └── src/
│       ├── index.ts             # برنامه Hono محفوظ با X-MiroNime-Secret + cron handler
│       ├── middleware/serviceAuth.ts
│       └── services/
│           ├── aiTranslator.ts      # ترجمه خلاصه به فارسی محاوره‌ای (Gemini/OpenAI)
│           ├── persianGenres.ts     # نقشه‌ی ~۷۵+ жанр/تم/ Layout به فارسی اوتاکو
│           ├── malEnricher.ts       # مشتری Jikan v4 + تبدیل ساعت به سهران
│           ├── r2Media.ts           # کش رسانه در R2 + لینک آپلود قبلی (SigV4)
│           └── notificationQueue.ts # Fan-out اعلان‌ها (≤۲۵ پیام در ثانیه)
│
├── frontend/                    # مینی‌اپ فرانت‌اند
│   ├── src/
│   │   ├── lib/serverlessClient.ts  # حاله Telegram.WebApp.Serverless.call
│   │   ├── lib/telegram.ts
│   │   ├── components/, pages/, pages/admin/, styles/, types/
│   │   ├── App.tsx, main.tsx
│   ├── public/, index.html
│   ├── package.json, tsconfig.json, vite.config.ts   # خروجی build → ../dist
│
├── dist/                        # خروجی build فرانت‌اند (توسط tgcloud.jsonc میزبانی می‌شود)
├── database/MIGRATION_PLAN.md   # راهنمای راه‌اندازی/سِید/مهاجرتی دیتابیس tgcloud
├── tests/                       # تست‌های آفلاین (فरे sementara sdk و sdk/db)
├── docs/tgcloud-sdk.md          # مستندات رسمی Telegrass Serverless (محافظت‌شده)
├── .tgcloud/                    # وضعیت محلی CLI (همراه git-neglect)
├── AGENTS.md                    # معمعني架构 (به‌روز شده)
├── tgcloud.jsonc                # پیکربندی استاتیک (dir: dist, spa: true) و سرور Lees
├── package.json
├── .gitignore
└── STRUCTURE_AND_DEPLOY_GUIDE.md # این فایل
```

---

## ۳. رازها و پیکربندی قبل از استقرار

### ۳.۱ رازهای tgcloud (`tgcloud/lib/secrets.js` — git-neglect، محلی)

فایل `tgcloud/lib/secrets.example.js` را کپی کنید به `tgcloud/lib/secrets.js` و مقادیر واقعی را وارد کنید. این فایل هرگز در گیت commit نشود.

```
INTERNAL_SHARED_SECRET = راز بلند و تصادفی (باید با Worker مطابقت داشته باشد)
ADMIN_TG_IDS = ۱۲۳۴۵۶۷۸۹,۹۸۷۶۵۴۳۲۱   # آی دی‌های عددی ادمین‌ها (کاما‌جدا)
BOT_USERNAME = mironime_bot
CLOUDFLARE_WORKER_BASE_URL = https://mironime-worker.<subdomain>.workers.dev
```

### ۳.۲ رازهای Cloudflare Worker (فقط از طریق `wrangler secret put`)

هرگز رازها را در `.dev.vars` یا wrangler.jsonc نگذارید:

```
npx wrangler secret put INTERNAL_SHARED_SECRET   # مطابق tgcloud/lib/secrets.js
npx wrangler secret put GEMINI_API_KEY   # (یا OPENAI_API_KEY)
npx wrangler secret put OPENAI_API_KEY
npx wrangler secret put TELEGRAM_BOT_TOKEN
npx wrangler secret put R2_ACCESS_KEY_ID
npx wrangler secret put R2_SECRET_ACCESS_KEY
npx wrangler secret put QSTASH_TOKEN     # اختیاری برای Fan-out اعلان‌ها
```

متغیرهای غیرراز (`AI_PROVIDER`, `R2_PUBLIC_BASE`, …) می‌توانند در `.dev.vars` یا wrangler.jsonc قرار گیرند.

---

## ۴. دستورات استقرار

### ۴.۱ نصب وابستگی‌ها

```bash
cd Telegram_Serverless
npm install                 # ریشه + وب‌سایت (workspaces) + 워کر
```

### ۴.۲ فرانت‌اند (ساخت → dist)

```bash
cd frontend
npm run build               # tsc -b && vite build → ../dist
```

خروجی در `Telegram_Serverless/dist/` قرار می‌گیرد و توسط `tgcloud.jsonc` (static dir: dist, spa: true) میزبانی می‌شود.

### ۴.۳ دیتابیس tgcloud (مهاجرت)

```bash
cd Telegram_Serverless
npx tgcloud migrate         # بررسی SQL (بدون اعمال)
npx tgcloud push            # اعمال schéma در دیتابیس SQLite Telegrass Serverless
```

>* هشدار:* قبل از `push` در تولید، نسخه‌ی پشتیبان بگیرید. دستورهای مهاجرتی و push را به صورت خودکار اجرا نکنید.

### ۴.۴ استقرار بک‌اند tgcloud

```bash
cd Telegram_Serverless
npx tgcloud push            # ارسال ماژول‌های tgcloud/ به Telegrass Serverless
```

### ۴.۵ استقرار Cloudflare Worker

```bash
cd cloudflare-worker
npm run typecheck           # tsc --noEmit
npx wrangler deploy --dry-run   # بررسی بدون استقرار
npx wrangler deploy         # استقرار واقعی
```

---

## ۵. چک‌لیست کیفیت قبل از استقرار

- [ ] هیچ npm/نود بیلت‌ان داخل `tgcloud/` نیست (فقط `sdk`, `sdk/db`, نسبی `.js`)
- [ ] `tgcloud/handlers/` و `tgcloud/endpoints/` سطح یک-surfaceند و نام‌ها با `^[a-zA-Z_][a-zA-Z0-9_]*\.js$` مطابقت دارند
- [ ] `tgcloud/schema.js` حاوی `.references()` یا `foreignKey()` نیست؛ ۱۹ entities وجود دارند
- [ ] هر `db` کوئری با `await` صدا زده می‌شود
- [ ] `tgcloud.jsonc` static dir برابر `dist` و `spa: true`
- [ ] هر `Telegram.WebApp.Serverless.call("<endpoint>")` در فرانت‌اند یک فایل `tgcloud/endpoints/<endpoint>.js` یک‌به‌یک دارد
- [ ] `npm install` در ریشه، frontend و 워کر موفقیت‌آمیز است
- [ ] `npx tsc --noEmit` در frontend و 워کر بدون خطا
- [ ] `npm run build` در frontend خروجی تمیزی به `dist/` می‌دهد
- [ ] `npx wrangler deploy --dry-run` در 워کر موفقیت‌آمیز است
- [ ] تست‌های `tests/*.test.mjs` (آفلاین) با ۱۰۰٪ موفقیت اجرا می‌شوند
- [ ] هیچ بازی/کوئز/تفریحی در کد نیست (طبق الزام)

---

## ۶. دسترسی‌ها و رازها قبل از استقرار (لیست رازها)

کاربر باید قبل از استقرار در تولید موارد زیر را تنظیم کند:

1. `tgcloud/lib/secrets.js` — `INTERNAL_SHARED_SECRET`, `ADMIN_TG_IDS`, `CLOUDFLARE_WORKER_BASE_URL`.
2. Cloudflare Worker Secrets:
   - `INTERNAL_SHARED_SECRET` (مطابق tgcloud)
   - `GEMINI_API_KEY` و/یا `OPENAI_API_KEY`
   - `TELEGRAM_BOT_TOKEN`
   - `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` (برای پیش‌öltن قبلی رسانه)
   - `QSTASH_TOKEN` (اختیاری، برای Fan-out اعلان‌ها)
3. R2 bucket `mironime-media` را در Cloudflare ایجاد کنید و `wrangler.jsonc` را بر اساس آن پیکربندی کنید.
4. ربات را در @BotFather فعال کنید و Serverless را فعال نمایید؛ سپس 앱 را به Telegrass Serverless push کنید.

---

## ۷. نکات امنیتی

- هویت کاربر تنها از `ctx.initData.user` (تایید شده توسط پلتفرم tgcloud) خوانده می‌شود؛ هرگز `user_id` یا `isAdmin` ارسالی فرانت‌اند مستقیماً استفاده نمی‌شود.
- دسترسی ادمین فقط سمت بک‌اند (`tgcloud/lib/permissions.js`) از طریق `ADMIN_TG_IDS` و `users.role === 'admin'` تایید می‌شود.
- خطاهای کاربر با `EndpointError(message, { code })` controllable هستند.
- تمام فراخوانی tgcloud → Cloudflare Worker از طریق هدر `X-MiroNime-Secret` محافظت می‌شوند.
- کلیدهای AI و R2 هیچگاه در tgcloud نگهداری نمی‌شوند (فقط رازهای Cloudflare Worker).
- هیچ راز در گیت commit نمی‌شود (`secrets.js`, `.dev.vars` در `.gitignore`).

---

## ۸. حذف ویژگی‌های مجاز‌نشده

هیچ بازی، کوئز یا Frage-trivia در کد وجود ندارد (عدم‌’existence). تمام ویژگی‌های فهرست Section 7 (ترجمه، ژانر، رأی فصل، برنامه هفتگی، collectore،译者،فرم‌های پویا، CMS ادمین) پیاده شده‌اند.
