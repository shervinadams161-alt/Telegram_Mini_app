/**
 * MiroNime — endpoints/getProfile.js
 * User profile, watchlist tabs, referral link, remaining votes.
 */

import { db } from 'sdk';
import { requireUser } from '../lib/auth.js';
import { getSettings } from '../lib/settings.js';

export default async function getProfile(input, ctx) {
  const user = requireUser(ctx);

  const row = await db.select('*').from('users').where('tg_id', user.tg_id).first();
  if (!row) throw new Error('user not found');

  const settings = await getSettings();
  const dailyLimit = (settings && settings.daily_vote_limit) || 5;

  // Watchlist tabs
  const watchlist = await db
    .select('watchlist.*', 'anime.title_fa', 'anime.title_en', 'anime.cover_url', 'anime.episodes_count')
    .from('watchlist')
    .innerJoin('anime', 'anime.id', 'watchlist.anime_id')
    .where('watchlist.user_tg_id', user.tg_id)
    .orderBy('watchlist.updated_at', 'desc');

  // Remaining votes (today)
  const todayStart = Math.floor(new Date().setUTCHours(0, 0, 0, 0) / 1000);
  const usedToday = await db
    .select('id')
    .from('translation_votes')
    .where('user_tg_id', user.tg_id)
    .where('created_at', '>=', todayStart);

  const referralLink = `https://t.me/${process.env.BOT_USERNAME || 'mironime_bot'}?startapp=ref_${user.tg_id}`;

  return {
    ok: true,
    profile: {
      tg_id: row.tg_id,
      username: row.username,
      first_name: row.first_name,
      last_name: row.last_name,
      role: row.role,
      is_vip: Boolean(row.is_vip),
      bonus_votes: row.bonus_votes || 0,
      referral_code: row.referral_code,
      referral_link: referralLink,
      joined_channel: Boolean(row.joined_channel),
    },
    votes: {
      used: usedToday.length,
      limit: dailyLimit,
      remaining: Math.max(0, dailyLimit - usedToday.length),
    },
    watchlist: watchlist.map((w) => ({
      id: w.id,
      anime_id: w.anime_id,
      status: w.status,
      progress_ep: w.progress_ep,
      notify_enabled: Boolean(w.notify_enabled),
      anime: {
        id: w.anime_id,
        title_fa: w.title_fa,
        title_en: w.title_en,
        cover_url: w.cover_url,
        score: w.score,
        status: w.status2 || w.status,
      },
    })),
  };
}
