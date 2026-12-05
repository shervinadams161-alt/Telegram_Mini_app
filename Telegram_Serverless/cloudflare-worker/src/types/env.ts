/**
 * MiroNime Cloudflare Worker — environment bindings.
 * Secrets are injected via `wrangler secret put` (never committed).
 */

export interface Env {
  // Bindings
  MEDIA_BUCKET: R2Bucket;
  KV: KVNamespace;

  // Vars (non-secret)
  ENVIRONMENT: string;
  API_BASE: string;
  PUBLIC_SITE_URL: string;
  ADMIN_TG_IDS: string;
  AI_PROVIDER: string;
  AI_MODEL: string;
  OPENAI_BASE_URL: string;
  QSTASH_BASE: string;
  R2_PUBLIC_BASE: string;
  R2_SERVE_VIA_WORKER: string;

  // Secrets (set with `wrangler secret put`)
  INTERNAL_SHARED_SECRET: string;
  GEMINI_API_KEY?: string;
  OPENAI_API_KEY?: string;
  OPENAI_MODEL?: string;
  R2_ACCOUNT_ID?: string;
  R2_ACCESS_KEY_ID?: string;
  R2_SECRET_ACCESS_KEY?: string;
  R2_BUCKET?: string;
  QSTASH_TOKEN?: string;
  TELEGRAM_BOT_TOKEN?: string;
}

export interface Bindings extends Env {}

declare module 'hono' {
  interface EnvType extends Env {}
}
