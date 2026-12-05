/**
 * MiroNime — endpoints/submitRequest.js
 * Anime request submission.
 */

import { db } from 'sdk';
import { requireUser } from '../lib/auth.js';

export default async function submitRequest(input, ctx) {
  const user = requireUser(ctx);
  const animeTitle = (input && input.anime_title) || '';
  const malUrl = input && input.mal_url ? String(input.mal_url) : null;
  const note = input && input.note ? String(input.note) : null;
  if (!animeTitle) throw new Error('anime_title required');

  const now = Date.now();
  const [row] = await db
    .insert({
      user_tg_id: user.tg_id,
      anime_title: animeTitle,
      mal_url: malUrl,
      note: note,
      status: 'pending',
      created_at: now,
    })
    .into('requests')
    .returning('id');

  return { ok: true, request_id: row.id, status: 'pending' };
}
