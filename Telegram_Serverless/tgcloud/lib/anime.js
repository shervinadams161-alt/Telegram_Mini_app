/**
 * MiroNime — anime & episode query / integrity helpers (relational integrity
 * enforced here since schema.js has no foreign keys).
 */

import { db } from 'sdk';

export async function getAnimeById(id) {
  return db.select('*').from('anime').where('id', id).first();
}

export async function getAnimeByMalId(malId) {
  return db.select('*').from('anime').where('mal_id', malId).first();
}

export async function listAnimes({ genre, search, limit = 25, offset = 0, publishedOnly = true }) {
  let q = db.select('*').from('anime');
  if (publishedOnly) q = q.where('is_published', 1);
  if (genre) {
    // JSON text contains the genre pill (case-insensitive-ish via LIKE).
    q = q.where('genres_fa_json', 'like', `%${genre}%`);
  }
  if (search) {
    const s = `%${search}%`;
    q = q.where(function () {
      this.where('title_fa', 'like', s).orWhere('title_en', 'like', s);
    });
  }
  return q.limit(limit).offset(offset);
}

export async function getEpisodesForAnime(animeId) {
  return db.select('*').from('episodes').where('anime_id', animeId).orderBy('ep_number', 'asc');
}

export async function getEpisode(id) {
  return db.select('*').from('episodes').where('id', id).first();
}

export async function upsertAnime(fields) {
  const now = Date.now();
  const payload = { ...fields, updated_at: now };
  const existing = await getAnimeByMalId(payload.mal_id);
  if (existing) {
    await db.update(payload).from('anime').where('id', existing.id);
    return existing.id;
  }
  const [row] = await db.insert({ ...payload, created_at: now }).into('anime').returning('id');
  return row.id;
}

export async function upsertEpisode(fields) {
  const now = Date.now();
  const payload = { ...fields, updated_at: now };
  const existing = await db
    .select('id')
    .from('episodes')
    .where('anime_id', payload.anime_id)
    .where('ep_number', payload.ep_number)
    .first();
  if (existing) {
    await db.update(payload).from('episodes').where('id', existing.id);
    return existing.id;
  }
  const [row] = await db.insert({ ...payload, created_at: now }).into('episodes').returning('id');
  return row.id;
}
