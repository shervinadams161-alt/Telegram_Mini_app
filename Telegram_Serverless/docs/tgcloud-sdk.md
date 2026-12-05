# Telegram Serverless (tgcloud) — مرجع کاربردی پروژه MiroNime

این فایل مرجع خلاصه‌ای ازfeaturedهای SDK Telegrass Serverless است که پروژه می‌يرونیمه از آن استفاده می‌کند. محتوای اصلی در مستندات رسمی Telegrass قرار دارد؛ این فایل تنها یکראה خلاصه برای 뚝رپ administração پروژه است.

## 概要 architecture

- بک‌اند تنها شامل ماژول‌های ES `.js` در دایرکتوری `tgcloud/` است (هیچ TS، CSS، HTML، JSON، npm یا نود بیلت‌ان).
- `tgcloud/handlers/` و `tgcloud/endpoints/` سطح یک-surfaceند (بدون زیردایرکتوری).
- نام نقاط پایانه با `^[a-zA-Z_][a-zA-Z0-9_]*\.js$` مطابقت دارد (بدون टire).
- هر ماژول باید زیر ۱ MiB باشد.
- هر کوئری `db` باید با `await` صدا زده شود.
- `tgcloud/schema.js` هیچ `.references()` یا `foreignKey()` ندارد؛ integrale رابطه‌ای در `tgcloud/lib/` اجرا می‌شود.

## SDK surface (از طریق `sdk`)

```js
import { db, api, fetch, InputFile, BotApiError, EndpointError } from 'sdk';
import { table, integer, text, eq, sql } from 'sdk/db';
```

### دیتابیس (`sdk/db`)
- `db.select(...).from(table).where(...).first() / .limit() / .offset() / .orderBy()`
- `db.insert(rows).into(table).returning(...)`
- `db.update(patch).from(table).where(...)`
- `db.delete().from(table).where(...)`

### Bot API (`sdk/api`)
- `api.sendMessage`, `api.copyMessage`, `api.sendDocument`
- `api.getChatMember`, `api.getChat`, `api.getUserProfilePhotos`
- `api.createInvoiceLink`, `api.answerCallbackQuery`, `api.answerPreCheckoutQuery`
- `sdk.fetch` برای درخواست‌های HTTP در extérieure (تنها متن، حداکثر ۳۲ مگابایت)

### Endpoints (`tgcloud/endpoints/*.js`)
هر فایل یک `export default async function(input, ctx)` صادر می‌کند. Telegrass قبل از اجرا `initData` را تایید می‌کند، بنابراین `ctx.initData.user` هویت verific شده است. خطاها با `EndpointError(message, { code })` کنترل می‌شوند و به کلاینت به عنوان `ENDPOINT_ERROR` رسیده‌اند.

### فراخوانی از سمت کلاینت
```js
Telegram.WebApp.Serverless.call('getProfile', { lang: 'fa' }, (err, res) => { ... });
```
نام نقطه پایانة باید دقیقاً با نام فایل در `tgcloud/endpoints/` (بدون `.js`) مطابقت داشته باشد.

## محدودیت‌های مهم
- هیچ Cron/Queue/세crets داخلی در tgcloud نیست → ارسال AI، سنک MAL و R2 از طریق Cloudflare Worker انجام می‌گیرد.
- `sdk.fetch` فقط متن و حداکثر ۳۲ مگابایت → آپلود فایل خام در هاندلرها ممکن نیست؛ رسانه‌ها از طریق Worker + R2 و لینک prioritzed آپلود قبلی می‌رود.
- دیتابیس SQLite است و تغییرات schéma با `npx tgcloud migrate` و `npx tgcloud push` اعمال می‌شوند (فقط کد tgcloud را push نمی‌کند schéma را ایجاد نمی‌کند).
