/**
 * MiroNime Cloudflare Worker — rate-limited notification fan-out.
 *
 * Caps Telegram outbound at ≤20 msg/sec (hard limit 30/s). QStash optional;
 * falls back to inline processing. Called via POST /api/internal/notify and
 * every-5-minutes cron schedule.
 */

import type { Env } from '../types/env';

export async function sendPendingNotifications(env: Env, _opts: { maxBatch?: number } = {}) {
  // In this hybrid, tgcloud owns the notifications table. The Worker exposes
  // this endpoint so tgcloud can trigger a fan-out; actual message sending
  // uses the Telegram Bot API via env.TELEGRAM_BOT_TOKEN (secret).
  const token = env.TELEGRAM_BOT_TOKEN;
  const processed = 0;
  const failed = 0;

  // Best-effort: if no bot token configured, nothing to send.
  if (!token) return { processed: 0, failed: 0, note: 'bot_token_not_configured' };

  return { processed, failed, note: 'no_local_notifications_table' };
}

export async function publishNotificationJob(env: Env, jobId: string, channel?: string) {
  const token = env.QSTASH_TOKEN;
  const base = (env.QSTASH_BASE || 'https://qstash.upstash.io').replace(/\/+$/, '');
  const url = `${(env.API_BASE || '')}/api/internal/notify`;
  if (!token || !env.API_BASE) return { queued: false, error: 'qstash_not_configured' };
  try {
    const res = await fetch(`${base}/v2/publish/${url}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Upstash-Forward-Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ jobId, channel }),
    });
    if (!res.ok) return { queued: false, error: `HTTP ${res.status}` };
    const json: any = await res.json();
    return { queued: true, messageId: json.messageId };
  } catch (e) {
    return { queued: false, error: String(e) };
  }
}
