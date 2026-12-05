# MiroNime — tgcloud SQLite Migration Plan

`tgcloud/schema.js` declares all 19 entities using the official `sdk/db` DSL.
Deploying the code does NOT change the database — apply the schema separately:

```bash
# 1. Create / review tables (dry-run shows SQL, does not apply)
npx tgcloud migrate

# 2. Apply to the Telegram Serverless SQLite database
npx tgcloud push
```

## Entities (19) — no `.references()` / `foreignKey()`

| # | Table | Purpose |
|---|-------|---------|
| 1 | `settings` | singleton app config (id=1), channel IDs, topic IDs, collector cursor |
| 2 | `users` | verified Telegram users, roles, referral, VIP |
| 3 | `translators` | profiles, tenure, experience, custom links, aliases, kudos |
| 4 | `anime` | catalog incl. casual Persian synopsis + genre JSON |
| 5 | `episodes` | episode + `tg_file_id` / `tg_channel_msg_id` for copyMessage |
| 6 | `sub_sources` | alternative download/subtitle links per episode |
| 7 | `watchlist` | user watchlist status + progress + bell |
| 8 | `translation_votes` | seasonal user vote (1 per mal_id/season) |
| 9 | `kudos` | translator kudos |
|10 | `forms` | dynamic form schemas (translator apply, request, report) |
|11 | `form_submissions` | form answers + moderation status |
|12 | `requests` | anime requests |
|13 | `reports` | broken-link reports |
|14 | `seasonal_cache` | MAL seasonal cards (populated via Cloudflare Worker cron) |
|15 | `schedule_cache` | weekly airing in Asia/Tehran (populated via Worker cron) |
|16 | `channel_posts` | indexed channel posts + missing_link status |
|17 | `collector_jobs` | public_scrape / json_import jobs |
|18 | `notifications` | watchlist episode alerts |
|19 | `payments` | Telegram Stars (VIP / translator tip) |

## Relational integrity (no FKs)

Because `tgcloud/schema.js` has ZERO `.references()`/`foreignKey()`, integrity is enforced in `tgcloud/lib/`:
- `lib/anime.js` — `upsertAnime`/`upsertEpisode`; delete cascade in `adminAnime.js` (`action: 'delete_anime'` removes episodes & sub_sources).
- `lib/collector.js` — unique `(channel_id, message_id)` in `channel_posts`.
- `lib/payments.js` — `telegram_payment_charge_id` unique (idempotent Stars).
- `translation_votes` — one vote per `(user_tg_id, mal_id, season_key)` checked before insert in `submitVote.js`.

## Seeds

Default `settings` row (id=1) is created idempotently by `lib/settings.js` `ensureDefaults()`.
Translator/producer seed data can be inserted via `adminTranslator` / `adminAnime` endpoints from the Mini App admin UI.

## Notes

- Never run `npx tgcloud migrate` / `push` against production without a backup.
- `.tgcloud/` local CLI state is git-ignored — never commit it.
