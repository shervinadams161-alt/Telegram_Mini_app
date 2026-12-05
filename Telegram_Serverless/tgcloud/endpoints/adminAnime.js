/**
 * MiroNime — endpoints/adminAnime.js
 * Full Anime, Episode, Persian Genre & Sub-Source CRUD (admin).
 * Action is selected via input.action.
 */

import { db } from 'sdk';
import { requireAdmin } from '../lib/permissions.js';
import { upsertAnime, upsertEpisode } from '../lib/anime.js';

export default async function adminAnime(input, ctx) {
  await requireAdmin(ctx);
  const action = (input && input.action) || 'list';

  if (action === 'list') {
    const rows = await db.select('*').from('anime').orderBy('updated_at', 'desc').limit(50);
    return { ok: true, animes: rows };
  }

  if (action === 'get') {
    const id = Number(input && input.id);
    const row = await db.select('*').from('anime').where('id', id).first();
    if (!row) throw new Error('anime not found');
    const eps = await db.select('*').from('episodes').where('anime_id', id).orderBy('ep_number', 'asc');
    const subs = await db.select('*').from('sub_sources').where('anime_id', id);
    return { ok: true, anime: row, episodes: eps, sub_sources: subs };
  }

  if (action === 'upsert') {
    const id = await upsertAnime(input || {});
    return { ok: true, id };
  }

  if (action === 'delete_anime') {
    const id = Number(input && input.id);
    await db.delete().from('anime').where('id', id);
    await db.delete().from('episodes').where('anime_id', id);
    await db.delete().from('sub_sources').where('anime_id', id);
    return { ok: true };
  }

  if (action === 'upsert_episode') {
    const id = await upsertEpisode(input || {});
    return { ok: true, id };
  }

  if (action === 'delete_episode') {
    const id = Number(input && input.id);
    await db.delete().from('episodes').where('id', id);
    return { ok: true };
  }

  if (action === 'upsert_sub_source') {
    const now = Date.now();
    const [row] = await db
      .insert({ ...(input || {}), created_at: now })
      .into('sub_sources')
      .returning('id');
    return { ok: true, id: row.id };
  }

  throw new Error('unknown action');
}
