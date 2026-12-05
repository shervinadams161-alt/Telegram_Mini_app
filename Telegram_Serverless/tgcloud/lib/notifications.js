/**
 * MiroNime — watchlist alert preparation + dispatch via Cloudflare Worker.
 */

import { db } from 'sdk';
import { cloudflareFetch } from './cloudflareBridge.js';

export async function prepareEpisodeAlerts({ animeId, episodeId, message }) {
  const subs = await db
    .select('user_tg_id')
    .from('watchlist')
    .where('anime_id', animeId)
    .where('notify_enabled', 1);
  const rows = subs.map((s) => ({
    user_tg_id: s.user_tg_id,
    anime_id: animeId,
    episode_id: episodeId,
    message,
    status: 'pending',
    created_at: Date.now(),
  }));
  if (rows.length) await db.insert(rows).into('notifications');
  return rows.length;
}

export async function dispatchNotifications({ maxBatch = 100 }) {
  return cloudflareFetch('/api/internal/notify', { maxBatch }, { method: 'POST' });
}
