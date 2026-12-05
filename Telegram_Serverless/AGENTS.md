# MiroNime — Architecture Conventions (AGENTS.md)

## Hybrid architecture
- `tgcloud/` — PRIMARY BACKEND on official Telegram Serverless (tgcloud). PLAIN ES `.js` ONLY. No TS, no CSS, no HTML, no JSON inside `tgcloud/`. No npm imports, no Node built-ins. Imports only from `'sdk'`, `'sdk/db'`, and relative `.js` files inside `tgcloud/`.
- `cloudflare-worker/` — dedicated microservice: AI casual Persian synopsis translation, Persian genre mapping, scheduled MAL/Jikan cron, R2 media caching/presigned uploads, notification fan-out. Called by `tgcloud` via `sdk.fetch` with header `X-MiroNime-Secret`.
- `frontend/` — React + Vite + Tailwind Mini App. Calls tgcloud endpoints via `Telegram.WebApp.Serverless.call('<endpointName>', input, cb)` in `src/lib/serverlessClient.ts`.
- `dist/` — frontend build output served by `tgcloud.jsonc` static hosting (SPA mode).

## Strict tgcloud rules
1. `tgcloud/handlers/` and `tgcloud/endpoints/` strictly flat (1 level). Filenames: `^[a-zA-Z_][a-zA-Z0-9_]*\.js$` (no hyphens).
2. Every `db` query MUST be `await`ed.
3. `tgcloud/schema.js`: ZERO `.references()` or `foreignKey()`. All 19 entities. Relational integrity enforced in `tgcloud/lib/`.
4. Keep each tgcloud module bundle under 1 MiB.
5. Admin rights decided server-side (`tgcloud/lib/permissions.js`) via `ADMIN_TG_IDS` / `users.role`. Never trust frontend `isAdmin`.
6. Secrets: `tgcloud/lib/secrets.js` (git-ignored, local) for tgcloud; Cloudflare Secrets (`wrangler secret put`) for the worker.

## 19 entities (tgcloud/schema.js)
settings, users, translators, anime, episodes, sub_sources, watchlist,
translation_votes, kudos, forms, form_submissions, requests, reports,
seasonal_cache, schedule_cache, channel_posts, collector_jobs, notifications, payments.

## Key integrations
- tgcloud → cloudflare-worker: `lib/cloudflareBridge.js` (`sdk.fetch` + `X-MiroNime-Secret`).
- Frontend → tgcloud: `Telegram.WebApp.Serverless.call(...)` (1:1 with `tgcloud/endpoints/*.js`).
- Lazy Persian synopsis: `getAnimeDetail` calls worker `/api/ai/translate` when `synopsis_fa` missing, caches in SQLite.

## Secrets to configure before deploy
- `tgcloud/lib/secrets.js`: `INTERNAL_SHARED_SECRET`, `ADMIN_TG_IDS`, `CLOUDFLARE_WORKER_BASE_URL`.
- Worker: `wrangler secret put GEMINI_API_KEY`, `OPENAI_API_KEY`, `INTERNAL_SHARED_SECRET`, R2 keys, `QSTASH_TOKEN`, `TELEGRAM_BOT_TOKEN`.

## Commands (see STRUCTURE_AND_DEPLOY_GUIDE.md)
- `npm install` (root installs workspaces)
- `cd frontend && npm run build` → `../dist`
- `npx tgcloud migrate` / `npx tgcloud push`
- `cd cloudflare-worker && npx wrangler deploy --dry-run` then `npx wrangler deploy`
