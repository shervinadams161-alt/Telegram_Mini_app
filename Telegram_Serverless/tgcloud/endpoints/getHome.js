/**
 * MiroNime — endpoints/getHome.js
 * Home rail: featured, latest, recent episodes, top-voted seasonal.
 */

import { db } from 'sdk';
import { requireUser } from '../lib/auth.js';
import { translateGenres } from '../lib/genres.js';

export default async function getHome(input, ctx) {
  requireUser(ctx);
  const limit = Number(input && input.limit) || 10;

  const featured = await db
    .select('*')
    .from('anime')
    .where('is_published', 1)
    .orderBy('updated_at', 'desc')
    .limit(limit);

  const latest = await db
    .select('*')
    .from('anime')
    .where('is_published', 1)
    .orderBy('created_at', 'desc')
    .limit(limit);

  // Recent episodes
  const recentEps = await db
    .select('episodes.*', 'anime.title_fa', 'anime.title_en', 'anime.cover_url')
    .from('episodes')
    .innerJoin('anime', 'anime.id', 'episodes.anime_id')
    .where('episodes.is_released', 1)
    .orderBy('episodes.released_at', 'desc')
    .limit(limit);

  return {
    ok: true,
    featured: featured.map((a) => toCard(a)),
    latest: latest.map((a) => toCard(a)),
    recent_episodes: recentEps.map(toEpisodeCard),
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
    season_key: a.season_key,
  };
}

function toEpisodeCard(e) {
  return {
    id: e.id,
    anime_id: e.anime_id,
    ep_number: e.ep_number,
    title: e.title,
    quality: e.quality,
    anime_title_fa: e.title_fa,
    anime_cover_url: e.cover_url,
  };
}

function parseGenres(jsonText) {
  try {
    return JSON.parse(jsonText || '[]');
  } catch {
    return [];
  }
}
