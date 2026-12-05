/**
 * MiroNime — endpoints/submitVote.js
 * Seasonal translation vote (enforces seasonal user quota).
 */

import { db } from 'sdk';
import { requireUser } from '../lib/auth.js';
import { getSettings } from '../lib/settings.js';

export default async function submitVote(input, ctx) {
  const user = requireUser(ctx);
  const malId = Number(input && input.mal_id);
  const seasonKey = (input && input.season_key) || '';
  if (!malId || !seasonKey) throw new Error('mal_id and season_key required');

  const settings = await getSettings();
  const dailyLimit = (settings && settings.daily_vote_limit) || 5;

  // Enforce one vote per user per (mal_id, season_key) — uniqueness via lib check.
  const existing = await db
    .select('id')
    .from('translation_votes')
    .where('user_tg_id', user.tg_id)
    .where('mal_id', malId)
    .where('season_key', seasonKey)
    .first();
  if (existing) {
    return { ok: true, voted: true, message: 'قبلاً برای این انیمه رأی داده‌ای.' };
  }

  // Quota: votes used today in this season.
  const todayStart = Math.floor(new Date().setUTCHours(0, 0, 0, 0) / 1000);
  const usedToday = await db
    .select('id')
    .from('translation_votes')
    .where('user_tg_id', user.tg_id)
    .where('season_key', seasonKey)
    .where('created_at', '>=', todayStart);

  if (usedToday.length >= dailyLimit) {
    return { ok: false, code: 'VOTE_QUOTA_EXCEEDED', message: 'سرمیه ی artist به اتمام رسیده.' };
  }

  await db
    .insert({
      user_tg_id: user.tg_id,
      mal_id: malId,
      season_key: seasonKey,
      created_at: Date.now(),
    })
    .into('translation_votes');

  return { ok: true, voted: true, message: 'رأی شما ثبت شد.' };
}
