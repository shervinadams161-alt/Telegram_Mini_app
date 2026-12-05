/**
 * MiroNime — endpoints/getAnimeDetail.js
 * Details + triggers lazy casual Persian translation via Cloudflare if missing.
 */

import { db } from 'sdk';
import { requireUser } from '../lib/auth.js';
import { getEpisodesForAnime, getAnimeById } from '../lib/anime.js';
import { cloudflareFetch } from '../lib/cloudflareBridge.js';

export default async function getAnimeDetail(input, ctx) {
  requireUser(ctx);
  const id = Number(input && input.id);
  if (!id) throw new Error('id required');

  const anime = await getAnimeDetailById(id);
  if (!anime) throw new Error('anime not found');

  // Lazy casual Persian translation via Cloudflare Worker if synopsis_fa missing/broken.
  let synopsis_fa = anime.synopsis_fa || '';
  let synopsis_source = anime.synopsis_source || 'none';
  const needsTranslation = !synopsis_fa || synopsis_fa.length < 20;

  if (needsTranslation && anime.synopsis_en) {
    try {
      const tr = await cloudflareFetch('/api/ai/translate', {
        text: anime.synopsis_en,
        title_fa: anime.title_fa,
        genres_fa: parseGenres(anime.genres_fa_json),
      });
      if (tr && tr.text) {
        synopsis_fa = tr.text;
        synopsis_source = tr.source || 'ai';
        await db
          .update({ synopsis_fa, synopsis_source, updated_at: Date.now() })
          .from('anime')
          .where('id', id);
      }
    } catch (e) {
      // Cloudflare unavailable — keep existing (possibly empty) synopsis.
    }
  }

  const episodes = await getEpisodesForAnime(id);
  const subSources = await db.select('*').from('sub_sources').where('anime_id', id);

  return {
    ok: true,
    anime: {
      id: anime.id,
      mal_id: anime.mal_id,
      title_en: anime.title_en,
      title_fa: anime.title_fa,
      cover_url: anime.cover_url,
      synopsis_en: anime.synopsis_en,
      synopsis_fa,
      synopsis_source,
      genres_fa: parseGenres(anime.genres_fa_json),
      genres_en: parseGenres(anime.genres_en_json),
      status: anime.status,
      score: anime.score,
      season_key: anime.season_key,
      is_published: Boolean(anime.is_published),
    },
    episodes: episodes.map((e) => ({
      id: e.id,
      ep_number: e.ep_number,
      title: e.title,
      quality: e.quality,
      tg_file_id: e.tg_file_id,
      download_url: e.download_url,
      sub_source_url: e.sub_source_url,
      is_released: Boolean(e.is_released),
    })),
    sub_sources: subSources.map((s) => ({
      id: s.id,
      label: s.label,
      url: s.url,
      format: s.format,
    })),
  };
}

async function getAnimeDetailById(id) {
  return db.select('*').from('anime').where('id', id).first();
}

function parseGenres(jsonText) {
  try {
    return JSON.parse(jsonText || '[]');
  } catch {
    return [];
  }
}
