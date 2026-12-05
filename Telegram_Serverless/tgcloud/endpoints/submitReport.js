/**
 * MiroNime — endpoints/submitReport.js
 * Broken link report submission.
 */

import { db } from 'sdk';
import { requireUser } from '../lib/auth.js';

export default async function submitReport(input, ctx) {
  const user = requireUser(ctx);
  const animeId = input && input.anime_id !== undefined ? Number(input.anime_id) : null;
  const episodeId = input && input.episode_id !== undefined ? Number(input.episode_id) : null;
  const reason = (input && input.reason) || '';
  if (!reason) throw new Error('reason required');

  const now = Date.now();
  const [row] = await db
    .insert({
      user_tg_id: user.tg_id,
      anime_id: animeId,
      episode_id: episodeId,
      reason: reason,
      status: 'pending',
      created_at: now,
    })
    .into('reports')
    .returning('id');

  return { ok: true, report_id: row.id, status: 'pending' };
}
