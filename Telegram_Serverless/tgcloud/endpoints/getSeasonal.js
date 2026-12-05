/**
 * MiroNime — endpoints/getSeasonal.js
 * Seasonal MAL list (with casual Persian synopses) for voting.
 * Reads from seasonal_cache (populated by Cloudflare Worker cron).
 */

import { db } from 'sdk';
import { requireUser } from '../lib/auth.js';

export default async function getSeasonal(input, ctx) {
  requireUser(ctx);
  const seasonKey = (input && input.season_key) || '';
  const limit = Math.min(Number(input && input.limit) || 25, 100);
  const offset = Number(input && input.offset) || 0;
  const userTgId = ctx && ctx.initData && ctx.initData.user ? Number(ctx.initData.user.id) : 0;

  let q = db.select('*').from('seasonal_cache');
  if (seasonKey) q = q.where('season_key', seasonKey);
  q = q.orderBy('synced_at', 'desc').limit(limit).offset(offset);

  const rows = await q;

  // Mark which ones the current user already voted for (this season).
  let votedMalIds = new Set();
  if (userTgId) {
    const votes = await db
      .select('mal_id')
      .from('translation_votes')
      .where('user_tg_id', userTgId)
      .where('season_key', seasonKey || '');
    for (const v of votes) votedMalIds.add(Number(v.mal_id));
  }

  return {
    ok: true,
    season_key: seasonKey,
    items: rows.map((r) => ({
      mal_id: r.mal_id,
      title: r.title_en,
      cover_url: r.cover_url,
      synopsis: r.synopsis_en,
      synopsis_fa: r.synopsis_fa || '',
      genres_fa: parseGenres(r.genres_fa_json),
      score: r.score,
      studio: r.studio,
      aired_day: r.airing_day,
      voted: votedMalIds.has(r.mal_id),
    })),
  };
}

function parseGenres(jsonText) {
  try {
    return JSON.parse(jsonText || '[]');
  } catch {
    return [];
  }
}
