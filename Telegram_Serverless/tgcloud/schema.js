/**
 * MiroNime (میرونیمه) — Telegram Serverless (tgcloud) SQLite schema.
 *
 * Official `sdk/db` DSL, plain ES module. Deployed with `npx tgcloud push`,
 * applied with `npx tgcloud migrate`.
 *
 * CRITICAL tgcloud constraints honoured here:
 *   - NO `.references()` / `foreignKey()` anywhere (relational integrity is
 *     enforced in tgcloud/lib/).
 *   - All columns are declared inline inside `table()`.
 *   - Every `db` query performed by lib/ must be `await`ed.
 */

import { table, integer, text, real, blob, integer as int } from 'sdk/db';

/* -------------------------------------------------------------------------- */
/* 0. settings  — singleton app configuration                                 */
/* -------------------------------------------------------------------------- */
export const settings = table('settings', {
  id: integer().primaryKey(), // singleton row, always id = 1
  app_name: text().notNull().default("میرونیمه"),
  app_tagline: text().notNull().default("انیمه با زیرنویس فارسی، بدون دردسر"),
  logo_url: text(),
  rules_text: text().notNull().default(''),
  about_text: text().notNull().default(''),

  main_channel_id: text(),
  main_channel_username: text(),
  archive_channel_id: text(),
  archive_channel_username: text(),
  admin_group_id: text(),
  topic_group_id: text(),
  missing_link_topic_id: text(),

  membership_gate: integer().notNull().default(1),
  referral_votes_bonus: integer().notNull().default(2),
  daily_vote_limit: integer().notNull().default(5),
  vip_price_stars: integer().notNull().default(50),
  vip_bonus_votes: integer().notNull().default(20),
  vip_days: integer().notNull().default(30),
  collector_batch_size: integer().notNull().default(25),

  public_url: text(),
  collector_cursor: text(), // last_before_id for public t.me/s/ scrape
  extra_json: text().notNull().default('{}'),

  created_at: integer().notNull(),
  updated_at: integer().notNull(),
});

/* -------------------------------------------------------------------------- */
/* 1. users                                                                   */
/* -------------------------------------------------------------------------- */
export const users = table('users', {
  tg_id: integer().primaryKey().notNull(),
  username: text(),
  first_name: text(),
  last_name: text(),
  language_code: text(),
  is_premium: integer().notNull().default(0),
  photo_url: text(),
  role: text().notNull().default('user'), // 'user' | 'translator' | 'admin'
  referral_code: text().unique(),
  referred_by: integer(),
  bonus_votes: integer().notNull().default(0),
  joined_channel: integer().notNull().default(0),
  created_at: integer().notNull(),
  updated_at: integer().notNull(),
});

/* -------------------------------------------------------------------------- */
/* 2. translators                                                             */
/* -------------------------------------------------------------------------- */
export const translators = table('translators', {
  id: integer().primaryKey().notNull(),
  tg_user_id: integer().unique(),
  name: text().notNull(),
  nickname: text(),
  avatar_url: text(),
  role: text().notNull().default('مترجم'),
  joined_at: integer().notNull(), // tenure = now - joined_at
  experience_text: text(),
  bio: text(),
  custom_links_json: text().notNull().default('[]'), // [{label, url}]
  aliases_json: text().notNull().default('[]'), // ["میرونیمه","یوتا",...]
  kudos_count: integer().notNull().default(0),
  is_active: integer().notNull().default(1),
  created_at: integer().notNull(),
  updated_at: integer().notNull(),
});

/* -------------------------------------------------------------------------- */
/* 3. anime                                                                   */
/* -------------------------------------------------------------------------- */
export const anime = table('anime', {
  id: integer().primaryKey().notNull(),
  mal_id: integer().unique(),
  title_en: text().notNull(),
  title_fa: text(),
  cover_url: text(),
  synopsis_en: text(),
  synopsis_fa: text(), // casual Persian (cached, translated lazily via CF worker)
  synopsis_source: text().notNull().default('none'), // 'none' | 'ai' | 'manual'
  genres_fa_json: text().notNull().default('[]'),
  genres_en_json: text().notNull().default('[]'),
  status: text().notNull().default('unknown'),
  score: real(),
  season_key: text(),
  primary_translator_id: integer(),
  is_published: integer().notNull().default(0),
  created_at: integer().notNull(),
  updated_at: integer().notNull(),
});

/* -------------------------------------------------------------------------- */
/* 4. episodes                                                                */
/* -------------------------------------------------------------------------- */
export const episodes = table('episodes', {
  id: integer().primaryKey().notNull(),
  anime_id: integer().notNull(),
  ep_number: integer().notNull(),
  title: text(),
  quality: text(),
  tg_channel_msg_id: integer(),
  tg_file_id: text(),
  download_url: text(),
  sub_source_url: text(),
  translator_id: integer(),
  is_released: integer().notNull().default(0),
  released_at: integer(),
  created_at: integer().notNull(),
  updated_at: integer().notNull(),
});

/* -------------------------------------------------------------------------- */
/* 5. sub_sources                                                             */
/* -------------------------------------------------------------------------- */
export const sub_sources = table('sub_sources', {
  id: integer().primaryKey().notNull(),
  anime_id: integer().notNull(),
  episode_id: integer(),
  label: text().notNull(),
  url: text().notNull(),
  format: text().notNull().default('download'), // 'download' | 'subtitle' | 'stream'
  translator_id: integer(),
  created_at: integer().notNull(),
});

/* -------------------------------------------------------------------------- */
/* 6. watchlist                                                               */
/* -------------------------------------------------------------------------- */
export const watchlist = table('watchlist', {
  id: integer().primaryKey().notNull(),
  user_tg_id: integer().notNull(),
  anime_id: integer().notNull(),
  status: text().notNull().default('plan_to_watch'), // 'watching'|'completed'|'plan_to_watch'
  progress_ep: integer().notNull().default(0),
  notify_enabled: integer().notNull().default(1),
  updated_at: integer().notNull(),
});

/* -------------------------------------------------------------------------- */
/* 7. translation_votes                                                       */
/* -------------------------------------------------------------------------- */
export const translation_votes = table('translation_votes', {
  id: integer().primaryKey().notNull(),
  user_tg_id: integer().notNull(),
  mal_id: integer().notNull(),
  season_key: text().notNull(),
  created_at: integer().notNull(),
});

/* -------------------------------------------------------------------------- */
/* 8. kudos                                                                   */
/* -------------------------------------------------------------------------- */
export const kudos = table('kudos', {
  id: integer().primaryKey().notNull(),
  user_tg_id: integer().notNull(),
  translator_id: integer().notNull(),
  created_at: integer().notNull(),
});

/* -------------------------------------------------------------------------- */
/* 9. forms                                                                   */
/* -------------------------------------------------------------------------- */
export const forms = table('forms', {
  id: integer().primaryKey().notNull(),
  slug: text().notNull().unique(), // 'translator_apply' | 'anime_request' | 'broken_report'
  title_fa: text().notNull(),
  description_fa: text(),
  fields_json: text().notNull().default('[]'), // extensible questions & tests
  is_active: integer().notNull().default(1),
  updated_at: integer().notNull(),
});

/* -------------------------------------------------------------------------- */
/* 10. form_submissions                                                       */
/* -------------------------------------------------------------------------- */
export const form_submissions = table('form_submissions', {
  id: integer().primaryKey().notNull(),
  form_slug: text().notNull(),
  user_tg_id: integer().notNull(),
  username: text(),
  answers_json: text().notNull().default('{}'),
  status: text().notNull().default('pending'), // 'pending'|'approved'|'rejected'
  admin_note: text(),
  created_at: integer().notNull(),
});

/* -------------------------------------------------------------------------- */
/* 11. requests                                                               */
/* -------------------------------------------------------------------------- */
export const requests = table('requests', {
  id: integer().primaryKey().notNull(),
  user_tg_id: integer().notNull(),
  anime_title: text().notNull(),
  mal_url: text(),
  note: text(),
  status: text().notNull().default('pending'),
  created_at: integer().notNull(),
});

/* -------------------------------------------------------------------------- */
/* 12. reports                                                                */
/* -------------------------------------------------------------------------- */
export const reports = table('reports', {
  id: integer().primaryKey().notNull(),
  user_tg_id: integer().notNull(),
  anime_id: integer(),
  episode_id: integer(),
  reason: text().notNull(),
  status: text().notNull().default('pending'),
  created_at: integer().notNull(),
});

/* -------------------------------------------------------------------------- */
/* 13. seasonal_cache                                                         */
/* -------------------------------------------------------------------------- */
export const seasonal_cache = table('seasonal_cache', {
  id: integer().primaryKey().notNull(),
  mal_id: integer().notNull(),
  season_key: text().notNull(),
  title_en: text().notNull(),
  cover_url: text(),
  synopsis_en: text(),
  synopsis_fa: text(),
  genres_fa_json: text().notNull().default('[]'),
  score: real(),
  studio: text(),
  airing_day: text(),
  raw_json: text().notNull().default('{}'),
  synced_at: integer().notNull(),
});

/* -------------------------------------------------------------------------- */
/* 14. schedule_cache                                                         */
/* -------------------------------------------------------------------------- */
export const schedule_cache = table('schedule_cache', {
  id: integer().primaryKey().notNull(),
  mal_id: integer().notNull(),
  day_of_week_tehran: integer().notNull(), // 0=Saturday .. 6=Friday (Tehran)
  time_tehran: text(),
  episode_next: integer(),
  title_fa: text(),
  cover_url: text(),
  synced_at: integer().notNull(),
});

/* -------------------------------------------------------------------------- */
/* 15. channel_posts                                                          */
/* -------------------------------------------------------------------------- */
export const channel_posts = table('channel_posts', {
  id: integer().primaryKey().notNull(),
  channel_id: text().notNull(),
  message_id: integer().notNull(),
  raw_text: text(),
  matched_translator_id: integer(),
  extracted_links_json: text().notNull().default('[]'),
  cover_url: text(),
  status: text().notNull().default('indexed'), // 'indexed' | 'missing_link' | 'ignored'
  created_at: integer().notNull(),
});

/* -------------------------------------------------------------------------- */
/* 16. collector_jobs                                                         */
/* -------------------------------------------------------------------------- */
export const collector_jobs = table('collector_jobs', {
  id: integer().primaryKey().notNull(),
  mode: text().notNull(), // 'public_scrape' | 'json_import'
  status: text().notNull().default('pending'), // 'pending'|'running'|'done'|'failed'
  last_before_id: text(),
  processed_count: integer().notNull().default(0),
  indexed_count: integer().notNull().default(0),
  missing_link_count: integer().notNull().default(0),
  updated_at: integer().notNull(),
});

/* -------------------------------------------------------------------------- */
/* 17. notifications                                                          */
/* -------------------------------------------------------------------------- */
export const notifications = table('notifications', {
  id: integer().primaryKey().notNull(),
  user_tg_id: integer().notNull(),
  anime_id: integer(),
  episode_id: integer(),
  message: text().notNull(),
  status: text().notNull().default('pending'), // 'pending'|'sent'|'failed'
  created_at: integer().notNull(),
});

/* -------------------------------------------------------------------------- */
/* 18. payments                                                               */
/* -------------------------------------------------------------------------- */
export const payments = table('payments', {
  id: integer().primaryKey().notNull(),
  user_tg_id: integer().notNull(),
  purpose: text().notNull(), // 'vip' | 'translator_tip'
  target_translator_id: integer(),
  stars_amount: integer().notNull(),
  telegram_payment_charge_id: text().unique(),
  status: text().notNull().default('pending'), // 'pending'|'paid'|'failed'|'refunded'
  created_at: integer().notNull(),
});
