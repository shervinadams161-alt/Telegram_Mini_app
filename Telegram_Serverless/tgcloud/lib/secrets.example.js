/**
 * MiroNime — secrets TEMPLATE for tgcloud.
 *
 * Copy this file to `tgcloud/lib/secrets.js` (git-ignored) and fill in real
 * values. Never commit secrets.js. This file itself is safe to commit.
 */

/** Shared secret used to authenticate tgcloud -> Cloudflare Worker calls. */
export const INTERNAL_SHARED_SECRET = 'CHANGE_ME_LONG_RANDOM_SECRET';

/** Comma-separated admin Telegram user IDs (numbers). Backend source of truth. */
export const ADMIN_TG_IDS = '123456789,987654321';

/** Bot username (without @) for deep links / startapp referral params. */
export const BOT_USERNAME = 'mironime_bot';

/** Base URL of the deployed Cloudflare Worker microservice. */
export const CLOUDFLARE_WORKER_BASE_URL = 'https://mironime-worker.<subdomain>.workers.dev';
