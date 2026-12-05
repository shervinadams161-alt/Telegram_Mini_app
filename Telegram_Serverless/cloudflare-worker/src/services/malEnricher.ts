/**
 * MiroNime Cloudflare Worker — Jikan v4 client (MAL).
 * Rate-limit aware (≈2.5 req/s), KV cached. Used by scheduled Cron + on-demand
 * enrichment called from tgcloud.
 */

const BASE = 'https://api.jikan.moe/v4';
const MIN_INTERVAL_MS = 400;
let lastCallAt = 0;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class JikanError extends Error {
  constructor(public status: number, message: string) { super(message); this.name = 'JikanError'; }
}

async function jikanGet<T>(env: any, path: string, cacheTtl = 21_600, retries = 2): Promise<T> {
  const cacheKey = `jk:${path}`;
  try {
    const hit = await env.KV.get(cacheKey, 'json');
    if (hit) return hit as T;
  } catch { /* KV optional */ }

  for (let attempt = 0; attempt <= retries; attempt++) {
    const wait = Math.max(0, MIN_INTERVAL_MS - (Date.now() - lastCallAt));
    if (wait > 0) await sleep(wait);
    lastCallAt = Date.now();
    const res = await fetch(`${BASE}${path}`, {
      headers: { accept: 'application/json', 'user-agent': 'MiroNime/1.0' },
      cf: { cacheTtl, cacheEverything: true },
    });
    if (res.status === 429) {
      const ra = Number(res.headers.get('retry-after') ?? '2');
      await sleep((Number.isFinite(ra) ? ra : 2) * 1000 + 250);
      continue;
    }
    if (res.status === 404) throw new JikanError(404, 'not found');
    if (!res.ok) {
      if (attempt === retries) throw new JikanError(res.status, `Jikan HTTP ${res.status}`);
      await sleep(600 * (attempt + 1));
      continue;
    }
    const body = (await res.json()) as T;
    try { await env.KV.put(cacheKey, JSON.stringify(body), { expirationTtl: cacheTtl }); } catch { /* ignore */ }
    return body;
  }
  throw new JikanError(429, 'Jikan rate-limited');
}

export function seasonNow(env: any, page = 1, limit = 25) {
  return jikanGet(env, `/seasons/now?page=${page}&limit=${limit}&sfw=true&continuing=true`, 21_600);
}
export function seasonUpcoming(env: any, page = 1, limit = 25) {
  return jikanGet(env, `/seasons/upcoming?page=${page}&limit=${limit}&sfw=true`, 43_200);
}
export function getAnime(env: any, malId: number) {
  return jikanGet(env, `/anime/${malId}/full`, 86_400);
}
export function schedule(env: any, day: string, page = 1) {
  return jikanGet(env, `/schedules?filter=${day}&sfw=true&page=${page}`, 21_600);
}

export function parseBroadcast(broadcast: any) {
  if (!broadcast) return { dayIndex: null, jstTime: null };
  const dayMap: Record<string, number> = { sundays: 0, mondays: 1, tuesdays: 2, wednesdays: 3, thursdays: 4, fridays: 5, saturdays: 6 };
  const dayKey = (broadcast.day ?? '').toLowerCase().trim();
  const dayIndex = dayKey in dayMap ? dayMap[dayKey] : null;
  const time = broadcast.time?.match(/(\d{1,2}):(\d{2})/);
  const jstTime = time ? `${String(time[1]).padStart(2, '0')}:${time[2]}` : null;
  return { dayIndex, jstTime };
}

export function currentSeasonKey(d = new Date()): string {
  const m = d.getUTCMonth();
  const season = m < 3 ? 'winter' : m < 6 ? 'spring' : m < 9 ? 'summer' : 'fall';
  return `${season}-${d.getUTCFullYear()}`;
}
export function nextSeasonKey(d = new Date()): string {
  const m = d.getUTCMonth(); const y = d.getUTCFullYear();
  if (m < 3) return `spring-${y}`;
  if (m < 6) return `summer-${y}`;
  if (m < 9) return `fall-${y}`;
  return `winter-${y + 1}`;
}
export function toSeasonCard(a: any) {
  return {
    mal_id: a.mal_id,
    title: a.title_english || a.title,
    title_jp: a.title_japanese ?? null,
    image: a.images?.jpg?.large_image_url ?? a.images?.jpg?.image_url ?? null,
    synopsis: a.synopsis ?? null,
    type: a.type ?? null,
    episodes: a.episodes ?? null,
    score: a.score ?? null,
    season: a.season ?? null,
    year: a.year ?? null,
    status: a.status ?? null,
    broadcast: a.broadcast?.string ?? null,
    studios: (a.studios ?? []).map((s: any) => s.name).filter(Boolean),
  };
}
