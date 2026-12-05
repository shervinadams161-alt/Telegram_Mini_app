/**
 * MiroNime — endpoints/getGenres.js
 * Accurate Persian genre list + counts.
 */

import { db } from 'sdk';
import { requireUser } from '../lib/auth.js';
import { PERSIAN_GENRE_PILLS, translateGenres } from '../lib/genres.js';

export default async function getGenres(input, ctx) {
  requireUser(ctx);

  const rows = await db.select('genres_fa_json').from('anime').where('is_published', 1);

  const counts = {};
  for (const row of rows) {
    const list = parseGenres(row.genres_fa_json);
    for (const g of list) {
      counts[g] = (counts[g] || 0) + 1;
    }
  }

  const genres = PERSIAN_GENRE_PILLS.map((fa) => ({
    fa,
    count: counts[fa] || 0,
  }));

  return { ok: true, genres };
}

function parseGenres(jsonText) {
  try {
    return JSON.parse(jsonText || '[]');
  } catch {
    return [];
  }
}
