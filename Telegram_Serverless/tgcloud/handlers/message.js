/**
 * MiroNime — handlers/message.js
 * Handles new incoming messages (bot commands, deep-link /start with ref param).
 */

import { api } from 'sdk';
import { verifiedUser } from '../lib/auth.js';
import { ensureDefaults } from '../lib/settings.js';

export default async function handleMessage(message, ctx) {
  const user = verifiedUser(ctx);
  const text = message.text || '';
  const chat = message.chat;
  const startParam = message.text && /^\/start\s+(.+)$/.test(text)
    ? RegExp.$1
    : ctx && ctx.initData && ctx.initData.start_param
      ? ctx.initData.start_param
      : undefined;

  await ensureDefaults();

  // /start with referral attribution: startapp=ref_<tg_id>
  if (startParam && startParam.startsWith('ref_')) {
    const referredBy = Number(startParam.slice(4));
    if (user && user.tg_id !== referredBy && Number.isFinite(referredBy)) {
      try {
        const row = await api.db
          .select('tg_id')
          .from('users')
          .where('tg_id', referredBy)
          .first();
        if (row) {
          await api.db
            .update({ referred_by: referredBy })
            .from('users')
            .where('tg_id', user.tg_id);
        }
      } catch (e) {
        // non-fatal: referral attribution is best-effort
      }
    }
  }

  if (text === '/start') {
    await api.sendMessage({
      chat_id: chat.id,
      text: 'سلام! به میرونیمه خوش آمدی 🎬\nاز منوی کمکی ربات یا مینی‌اپ می‌توانی انیمه‌ها را ببینی، رأی بدهی و لیست‌مനیت را بسازی.',
    });
    return;
  }

  // Ignore other message types silently.
}
