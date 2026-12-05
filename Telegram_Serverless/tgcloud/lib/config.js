/**
 * MiroNime — non-secret runtime configuration for the tgcloud backend.
 *
 * Secrets (INTERNAL_SHARED_SECRET, ADMIN_TG_IDS, ...) live in
 * tgcloud/lib/secrets.js which is git-ignored and must be created locally.
 */

export const APP_NAME = 'میرونیمه';
export const APP_TAGLINE = 'انیمه با زیرنویس فارسی، بدون دردسر';

// Cloudflare Worker microservice base URL (set in secrets.js / env).
export const CLOUDFLARE_WORKER_BASE_URL =
  (typeof process !== 'undefined' && process.env.CLOUDFLARE_WORKER_BASE_URL) ||
  '';

// Telegram Bot username (without @) used for deep links / startapp params.
export const BOT_USERNAME = 'mironime_bot';

// Rate & quota defaults (overridable from settings table at runtime).
export const DEFAULT_DAILY_VOTE_LIMIT = 5;
export const DEFAULT_REFERRAL_BONUS_VOTES = 2;

// Asia / Tehran offset minutes (UTC+3:30) — used for schedule/time helpers.
export const TEHRAN_OFFSET_MINUTES = 3 * 60 + 30;

// Max size guard: keep every tgcloud module bundle under 1 MiB.
export const MAX_MODULE_BYTES = 1024 * 1024;

export function isAdminTgId(tgId) {
  // Resolved at runtime via permissions.js from secrets.js ADMIN_TG_IDS.
  return false;
}
