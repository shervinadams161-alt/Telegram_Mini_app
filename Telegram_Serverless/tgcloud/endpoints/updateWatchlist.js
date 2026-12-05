/**
 * MiroNime — endpoints/updateWatchlist.js
 * Watchlist status, episode progress, notification bell toggle.
 */

import { db } from 'sdk';
import { requireUser } from '../lib/auth.js';
import { validation } from '../lib/validation.js';

export default async function updateWatchlist(input, ctx) {
  const user = requireUser(ctx);
  const animeId = validation.sanitizeInteger(input && input.anime_id, { required: true, field: 'anime_id' });
  const status = input && input.status;
  const progressEp = input && input.progressEp !== undefined ? Number(input.progressEp) : 0;
  const notifyEnabled = input && input.notifyEnabled !== undefined ? Boolean(input.notifyEnabled) : null;

  if (status) {
    validation.requireOneOf(status, ['watching', 'completed', 'plan_to_watch'], { field: 'status' });
  }

  const now = Date.now();
  const existing = await db
    .select('id')
    .from('watchlist')
    .where('user_tg_id', user.tg_id)
    .where('anime_id', animeId)
    .first();

  if (existing) {
    const patch = { updated_at: now };
    if (status) patch.status = status;
    if (progressEp !== undefined && progressEp !== null) patch.progress_ep = progressEp;
    if (notifyEnabled !== null && notifyEnabled !== undefined) patch.notify_enabled = notifyEnabled ? 1 : 0;
    await db.update(patch).from('watchlist').where('id', existing.id);
  } else {
    await db.insert({
      user_tg_id: user.tg_id,
      anime_id: animeId,
      status: status || 'plan_to_watch',
      progress_ep: progressEp || 0,
      notify_enabled: notifyEnabled !== false ? 1 : 0,
      updated_at: now,
    }).into('watchlist');
  }

  return { ok: true };
}
