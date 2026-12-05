/**
 * MiroNime — endpoints/getNotifications.js
 * User notifications (watchlist alerts).
 */

import { db } from 'sdk';
import { requireUser } from '../lib/auth.js';

export default async function getNotifications(input, ctx) {
  const user = requireUser(ctx);
  const limit = Math.min(Number(input && input.limit) || 50, 100);
  const offset = Number(input && input.offset) || 0;

  const rows = await db
    .select('notifications.*', 'anime.title_fa', 'anime.cover_url')
    .from('notifications')
    .leftJoin('anime', 'anime.id', 'notifications.anime_id')
    .where('notifications.user_tg_id', user.tg_id)
    .orderBy('notifications.created_at', 'desc')
    .limit(limit)
    .offset(offset);

  return {
    ok: true,
    notifications: rows.map((n) => ({
      id: n.id,
      anime_id: n.anime_id,
      episode_id: n.episode_id,
      message: n.message,
      status: n.status,
      created_at: n.created_at,
      anime_title_fa: n.title_fa,
      anime_cover_url: n.cover_url,
    })),
  };
}
