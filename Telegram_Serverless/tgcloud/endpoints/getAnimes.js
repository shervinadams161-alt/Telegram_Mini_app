/**
 * MiroNime — endpoints/getAnimes.js
 * Catalog + search + multi-select Persian genre filter.
 */

import { db } from 'sdk';
import { requireUser } from '../lib/auth.js';
import { translateGenres } from '../lib/genres.js';

export default async function getAnimes(input, ctx) {
  requireUser(ctx);
  const search = (input && input.search) || '';
  const genres = input && input.genres ? (Array.isArray(input.genres) ? input.genres : [input.genres]) : [];
  const limit = Math.min(Number(input && input.limit) || 25, 100);
  const offset = Number(input && input.offset) || 0;

  let q = db.select('*').from('anime').where('is_published', 1);

  if (search) {
    const s = `%${search}%`;
    q = q.where(function () {
      this.where('title_fa', 'like', s).orWhere('title_en', 'like', s);
    });
  }

  // Multi-select Persian genre filter (AND across selected pills).
  for (const g of genres) {
    q = q.where('genres_fa_json', 'like', `%${g}%`);
  }

  const rows = await q.limit(limit).offset(offset);

  return {
    ok: true,
    animes: rows.map(toCard),
    has_more: rows.length === limit,
  };
}

function toCard(a) {
  return {
    id: a.id,
    mal_id: a.mal_id,
    title_fa: a.title_fa,
    title_en: a.title_en,
    cover_url: a.cover_url,
    genres_fa: parseGenres(a.genres_fa_json),
    score: a.score,
    status: a.status,
  };
}

function parseGenres(jsonText) {
  try {
    return JSON.parse(jsonText || '[]');
  } catch {
    return [];
  }
}
