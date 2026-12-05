/**
 * MiroNime — Jikan / MAL bridge reader.
 *
 * tgcloud does NOT call Jikan directly. It delegates seasonal/enrichment calls
 * to the Cloudflare Worker microservice via cloudflareBridge.js, which keeps
 * MAL API keys / rate limits out of the tgcloud isolate.
 */

import { cloudflareFetch } from './cloudflareBridge.js';

export async function getSeasonal({ season, limit = 25 }) {
  return cloudflareFetch('/api/mal/season', { season, limit });
}

export async function getSchedule({ dayTehran }) {
  return cloudflareFetch('/api/schedule', { day: dayTehran });
}

export async function enrichAnime({ malId }) {
  return cloudflareFetch('/api/mal/anime', { mal_id: malId });
}

export async function syncSeason() {
  return cloudflareFetch('/api/internal/sync-season', {}, { method: 'POST' });
}
