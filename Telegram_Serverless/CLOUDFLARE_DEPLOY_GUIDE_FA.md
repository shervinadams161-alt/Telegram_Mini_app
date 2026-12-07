# دفترچه راهنمای استقرار کامل Cloudflare Worker — مironیمه

این دفترچه برای کسی است که می‌خواهد بخش Cloudflare Worker پروژه مironیمه را از صفر تا صد استقرار کند. تمام مراحل به زبان ساده و قدم به قدم توضیح داده شده‌اند.

---

## فهرست مطالب
۱. نیازمندی‌ها
۲. دانلود کدها
۳. نصب Node.js
۴. ورود به پوشه 워کر
۵. لاگین به Cloudflare (Wrangler)
۶. ست کردن رازها (Secrets)
۷. بررسی فایل پیکربندی
۸. تست قبل از استقرار (Dry-run)
۹. استقرار نهایی (Deploy)
۱۰. به‌روزرسانی آدرس Worker در tgcloud
۱۱. بررسی نهایی و تست در تلگرام

---

## ۱. نیازمندی‌ها

قبل از هر چیز، ابزارهای زیر را روی کامپیوتر خود نصب کنید:

- **Node.js** نسخه ۲۲ یا بالاتر (از [nodejs.org](https://nodejs.org/) دانلود کنید)
- **Git** (از [git-scm.com](https://git-scm.com/) دانلود کنید)
- اکانت **Cloudflare** (رایگان: [dash.cloudflare.com](https://dash.cloudflare.com))

---

## ۲. دانلود کدها

کدها را از گیت‌هاب دانلود کنید. دو راه دارید:

### راه آسان: دانلود ZIP
به این لینک بروید و فایل ZIP را دانلود کنید:
https://github.com/shervinadams161-alt/Telegram_Mini_app/archive/refs/heads/arena/864d4924-telegram-mini-app.zip

سپس فایل ZIP را استخراج (unzip) کنید.

### راه حرفه‌ای: کلون با گیت
اگر گیت نصب است، در ترمینال اجرا کنید:

```bash
git clone https://github.com/shervinadams161-alt/Telegram_Mini_app.git
cd Telegram_Mini_app
git checkout arena/864d4924-telegram-mini-app
```

سپس به پوشه زیر بروید:

```bash
cd Telegram_Serverless/cloudflare-worker
```

---

## ۳. نصب Node.js (اگر هنوز نکرده‌اید)

1. به [nodejs.org](https://nodejs.org/) بروید.
2. نسخه **LTS** را دانلود و نصب کنید.
3. برای بررسی نصب، ترمینال را باز کنید و بنویسید:

```bash
node -v
npm -v
```

اگر نسخه‌ها نمایش داده شدند، نصب درست انجام شده است.

---

## ۴. نصب وابستگی‌های پروژه

در پوشه `cloudflare-worker` (که در مرحله قبل به آن رسیدید)، این دستور را اجرا کنید:

```bash
npm install
```

این دستور ابزارهای مورد نیاز را دانلود می‌کند. صبر کنید تا تمام شود.

---

## ۵. لاگین به Cloudflare

برای استقرار کد، ابتدا باید وارد اکانت Cloudflare خود شوید:

```bash
npx wrangler login
```

یک پنل مرورگر باز می‌شود. اکانت Cloudflare خود را انتخاب کنید و به Wrangler اجازه دسترسی بدهید.

---

## ۶. ست کردن رازها (Secrets)

رازها به این 의미 است که اطلاعات حساس (مثل کلید هوش مصنوعی و توکن ربات) را به صورت مخفی در Cloudflare ذخیره می‌کنید. هر کدام را به ترتیب اجرا کنید و مقدار را وارد کنید:

```bash
npx wrangler secret put INTERNAL_SHARED_SECRET
```
> یک رمز بلند و تصادفی بنویسید (مثلا `Abc123Xyz789!@#`). این رمز را یاد داشته باشید، چون در `tgcloud/lib/secrets.js` هم باید همین را بنویسید.

```bash
npx wrangler secret put GEMINI_API_KEY
```
> کلید API Gemini را از گوگل Cloud بگیرید و اینجا بچسبانید. (اختیاری، برای ترجمه خلاصه به فارسی)

```bash
npx wrangler secret put OPENAI_API_KEY
```
> کلید OpenAI را اینجا بنویسید (اختیاری، فقط اگر نمی‌خواهید از Gemini استفاده کنید).

```bash
npx wrangler secret put TELEGRAM_BOT_TOKEN
```
> توکن ربات تلگرام را از @BotFather بگیرید و اینجا بچسبانید.

```bash
npx wrangler secret put R2_ACCESS_KEY_ID
npx wrangler secret put R2_SECRET_ACCESS_KEY
```
> برای ذخیره تصاویر در Cloudflare R2 (اختیاری در مرحله اول، می‌توانید بعداً تنظیم کنید).

```bash
npx wrangler secret put QSTASH_TOKEN
```
> برای ارسال اعلان‌های quantity زیاد (اختیاری).

---

## ۷. بررسی فایل پیکربندی

فایل `wrangler.jsonc` را با یک ویرایشگر متنی (مثل Notepad یا VS Code) باز کنید و مطمئن شوید که:

- bucket R2 با نام `mironime-media` وجود داشته باشد
- 커ن (Cron) برای به‌روزرسانی خودکار وجود داشته باشد

هر تغییری دادید، فایل را ذخیره کنید.

---

## ۸. تست قبل از استقرار (Dry-run)

این 단계 کد را **استقرار نمی‌کند**، فقط بررسی می‌کند که همه چیز درست است:

```bash
npx wrangler deploy --dry-run
```

اگر پیام موفقیت را دیدید، به مرحله بعد بروید. اگر خطا داد، متن خطا را بخوانید و رفع کنید (اکثراً مربوط به فایل `wrangler.jsonc` یا رازها است).

---

## ۹. استقرار نهایی (Deploy)

حالا کد را روی سرورهای Cloudflare آپلود و فعال کنید:

```bash
npx wrangler deploy
```

بعد از اتمام، آدرس Worker را می‌بینید، به این شکل:
```
https://mironime-worker.xyz.workers.dev
```

این آدرس را کپی کنید، چون در مرحله بعد نیاز به آن دارید.

---

## ۱۰. به‌روزرسانی آدرس Worker در tgcloud

حالا باید به بک‌اند Telegrass Serverless (tgcloud) بگویید که Worker کجا است.

1. به پوشه اصلی پروژه برگردید:
   ```bash
   cd ..  # به پوشه Telegram_Serverless
   ```

2. فایل `tgcloud/lib/secrets.js` را باز کنید.

3. مقدار `CLOUDFLARE_WORKER_BASE_URL` را تغییر دهید به آدرس واقعی Worker که در مرحله قبل کپی کردید:

```js
export const secrets = {
  INTERNAL_SHARED_SECRET: "رمزِ انتخاب‌شده-شما",
  ADMIN_TG_IDS: "123456789,987654321",
  BOT_USERNAME: "mironime_bot",
  CLOUDFLARE_WORKER_BASE_URL: "https://mironime-worker.xyz.workers.dev",
};
```

4. فایل را ذخیره کنید.

5. دوباره tgcloud را push کنید تا تغییرات اعمال شود:

```bash
npx tgcloud push
```

---

## ۱۱. بررسی نهایی و تست در تلگرام

حالا همه چیز آماده است. مینی‌اپ مironیمه را در تلگرام باز کنید:

1. ربات مironیمه را استارت کنید.
2. دکمه Mini App را بزنید.
3. اگر صفحه اصلی لود شد، استقرار با موفقیت انجام شده است.
4. صفحات مختلف را بررسی کنید:
   - آرشیو انیمه‌ها
   - رأی به ترجمه فصل
   - برنامه هفتگی
   - تیم ترجمه
   - پروفایل

اگر هر جایی خطای ۵۰۳ یا خطای دیگری داد، لطفاً متن خطا را_note_ کنید و در گیت‌هاب یا با پشتیبانی پروژه به اشتراک بگذارید.

---

## چک‌لیست rapides

| گام | دستور | انجام شده؟ |
|-----|-------|------------|
| نصب Node.js | `node -v` | □ |
| لاگین Cloudflare | `npx wrangler login` | □ |
| نصب وابستگی‌ها | `npm install` | □ |
| ست کردن رازها | `npx wrangler secret put ...` | □ |
| تست قبل از استقرار | `npx wrangler deploy --dry-run` | □ |
| استقرار نهایی | `npx wrangler deploy` | □ |
| به‌روزرسانی tgcloud | `npx tgcloud push` | □ |
| تست در تلگرام | باز کردن مینی‌اپ | □ |

---

موفق باشید! هر گاه مشکل پیدا کردید، متن خطا را بفرستید تا کمک کنیم.