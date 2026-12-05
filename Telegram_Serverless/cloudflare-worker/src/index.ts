/**
 * MiroNime Cloudflare Worker — dedicated microservice.
 *
 * Responsibilities (called by tgcloud via sdk.fetch + X-MiroNime-Secret):
 *   1. AI casual Persian synopsis translation (aiTranslator)
 *   2. Persian genre mapping + MAL/Jikan enrichment (persianGenres, malEnricher)
 *   3. Scheduled MAL/Jikan sync + weekly schedule (Cron)
 *   4. R2 media caching + presigned upload URLs (r2Media)
 *   5. Rate-limited notification fan-out (notificationQueue)
 *
 * No database of its own — tgcloud owns SQLite. This Worker caches enriched
 * metadata in KV and returns it to tgcloud, which persists into its SQLite.
 */

import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import type { Env } from './types/env';
import { translateSynopsis } from './services/aiTranslator';
import { PERSIAN_GENRE_PILLS, translateGenres, translateGenre } from './services/persianGenres';
import {
  seasonNow,
  seasonUpcoming,
  schedule,
  parseBroadcast,
  currentSeasonKey,
  nextSeasonKey,
  toSeasonCard,
} from './services/malEnricher';
import {
  presignPut,
  mirrorRemoteImage,
  publicUrl,
  deleteObject,
} from './services/r2Media';
import { sendPendingNotifications, publishNotificationJob } from './services/notificationQueue';

const app = new Hono<{ Bindings: Env }>();

/* --------------------------------- middleware -------------------------------- */
app.use('*', logger());
app.use(
  '*',
  cors({
    origin: (origin) => {
      if (!origin) return '*';
      if (/(^|\.)telegram\.org$/.test(origin)) return origin;
      return '*';
    },
    allowHeaders: ['Content-Type', 'x-mironime-secret'],
    allowMethods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
    credentials: false,
  }),
);

/* --------------------------- service auth (all routes) ----------------------- */
// Every route below is invoked by tgcloud; protect with the shared secret.
app.use('*', async (c, next) => {
  const expected = c.env.INTERNAL_SHARED_SECRET;
  const provided = c.req.header('x-mironime-secret') || '';
  let diff = 0;
  for (let i = 0; i < Math.max(expected?.length ?? 0, provided.length); i++)
    diff |= (expected?.charCodeAt(i) ?? 0) ^ provided.charCodeAt(i);
  if (!expected || diff !== 0) {
    return c.json({ ok: false, error: 'unauthorized service call' }, 401);
  }
  await next();
});

/* --------------------------------- AI translation ---------------------------- */
app.get('/api/ai/translate', async (c) => {
  const text = c.req.query('text') || '';
  const titleFa = c.req.query('title_fa') || undefined;
  const genresFaRaw = c.req.query('genres_fa') || '';
  const genresFa = genresFaRaw ? genresFaRaw.split(',').filter(Boolean) : [];
  const force = c.req.query('force') === '1';
  const result = await translateSynopsis(c.env, text, { titleFa, genresFa, force });
  return c.json({ ok: true, data: result });
});

app.post('/api/ai/translate', async (c) => {
  const body = await c.req.json<{ text?: string; title_fa?: string; genres_fa?: string[]; force?: boolean }>();
  const result = await translateSynopsis(c.env, body.text || '', {
    titleFa: body.title_fa,
    genresFa: body.genres_fa || [],
    force: Boolean(body.force),
  });
  return c.json({ ok: true, data: result });
});

/* --------------------------------- Persian genres ---------------------------- */
app.get('/api/genres', async (c) => {
  return c.json({ ok: true, data: { pills: PERSIAN_GENRE_PILLS, translate: translateGenre } });
});

app.get('/api/genres/translate', async (c) => {
  const en = c.req.query('en') || '';
  return c.json({ ok: true, data: translateGenre(en) });
});

/* --------------------------------- MAL / Jikan ------------------------------- */
app.get('/api/mal/season', async (c) => {
  const season = (c.req.query('season') || 'now') as 'now' | 'upcoming';
  const limit = Math.min(Number(c.req.query('limit') || '25'), 100);
  const resp: any = season === 'upcoming' ? await seasonUpcoming(c.env, 1, limit) : await seasonNow(c.env, 1, limit);
  const key = season === 'upcoming' ? nextSeasonKey() : currentSeasonKey();
  const cards = (resp.data || []).map((a: any) => ({
    ...toSeasonCard(a),
    genres_fa: translateGenres((a.genres || []).map((g: any) => ({ name: g.name }))),
    genres_en: (a.genres || []).map((g: any) => g.name),
  }));
  // Warm KV so subsequent reads are instant.
  try {
    await c.env.KV.put(`season:${key}`, JSON.stringify({ key, cards, fetched_at: Date.now() }), {
      expirationTtl: 60 * 60 * 24,
    });
  } catch {
    /* KV optional in dev */
  }
  return c.json({ ok: true, data: { season_key: key, cards } });
});

app.get('/api/mal/anime', async (c) => {
  const malId = Number(c.req.query('mal_id'));
  if (!malId) return c.json({ ok: false, error: 'mal_id required' }, 400);
  // Lazy enrich: fetch full + translate synopsis + map genres.
  const { getAnime } = await import('./services/malEnricher');
  const resp: any = await getAnime(c.env, malId);
  const a = resp.data;
  const genres = translateGenres((a.genres || []).map((g: any) => ({ name: g.name })));
  return c.json({ ok: true, data: { ...toSeasonCard(a), genres_fa: genres, genres_en: (a.genres || []).map((g: any) => g.name) } });
});

/* --------------------------------- schedule ---------------------------------- */
app.get('/api/schedule', async (c) => {
  const day = c.req.query('day') || 'sunday';
  const resp: any = await schedule(c.env, day, 1);
  const cards = (resp.data || []).map((a: any) => {
    const b = parseBroadcast(a.broadcast);
    let tehranIso = null;
    if (b.dayIndex !== null && b.jstTime) {
      // JST (UTC+9) → Tehran (UTC+3:30) = minus 5h30m
      const [h, m] = b.jstTime.split(':').map(Number);
      let th = h - 5;
      let tm = m - 30;
      if (tm < 0) { tm += 60; th -= 1; }
      if (th < 0) { th += 24; }
      tehranIso = `${String(th).padStart(2,'0')}:${String(tm).padStart(2,'0')}`;
    }
    return {
      mal_id: a.mal_id,
      title_fa: a.title_english || a.title,
      image_url: a.images?.jpg?.image_url ?? null,
      broadcast: tehranIso || (a.broadcast?.string ?? null),
      score: a.score ?? null,
      genres_fa: translateGenres((a.genres || []).map((g: any) => ({ name: g.name }))),
    };
  });
  return c.json({ ok: true, data: { day, items: cards } });
});

/* --------------------------------- R2 media ---------------------------------- */
app.post('/api/admin/media/presign', async (c) => {
  const body = await c.req.json<{ key?: string; content_type?: string }>();
  if (!body.key) return c.json({ ok: false, error: 'key required' }, 400);
  try {
    const signed = await presignPut(c.env, body.key, body.content_type || 'image/jpeg');
    return c.json({ ok: true, data: signed });
  } catch (e) {
    return c.json({ ok: false, error: String((e as Error).message) }, 400);
  }
});

app.post('/api/admin/media/cache', async (c) => {
  const body = await c.req.json<{ remote_url?: string; prefix?: string }>();
  if (!body.remote_url) return c.json({ ok: false, error: 'remote_url required' }, 400);
  const publicUrlResult = await mirrorRemoteImage(c.env, body.remote_url, body.prefix || 'covers');
  if (!publicUrlResult) return c.json({ ok: false, error: 'could not mirror image' }, 400);
  return c.json({ ok: true, data: { public_url: publicUrlResult } });
});

app.get('/api/admin/media/url', async (c) => {
  const key = c.req.query('key');
  if (!key) return c.json({ ok: false, error: 'key required' }, 400);
  return c.json({ ok: true, data: { public_url: publicUrl(c.env, key) } });
});

app.delete('/api/admin/media/delete', async (c) => {
  const body = await c.req.json<{ key?: string }>();
  if (!body.key) return c.json({ ok: false, error: 'key required' }, 400);
  const ok = await deleteObject(c.env, body.key);
  return c.json({ ok });
});

/* ----------------------------- notifications --------------------------------- */
app.post('/api/internal/notify', async (c) => {
  const body = await c.req.json<{ maxBatch?: number }>();
  const summary = await sendPendingNotifications(c.env, { maxBatch: body?.maxBatch || 100 });
  return c.json({ ok: true, data: summary });
});

app.post('/api/internal/notify/enqueue', async (c) => {
  const body = await c.req.json<{ jobId?: string; channel?: string }>();
  const queued = await publishNotificationJob(c.env, body.jobId || crypto.randomUUID(), body.channel);
  return c.json({ ok: true, data: queued });
});

/* --------------------------------- health ------------------------------------ */
app.get('/health', (c) => c.json({ ok: true, service: 'mironime-worker', ts: Date.now() }));

app.notFound((c) => c.json({ ok: false, error: 'not found' }, 404));

/* ============================================================================
 * CRON (scheduled) — matches wrangler.jsonc [triggers]
 * ============================================================================ */
export default {
  fetch: app.fetch,
  async scheduled(controller: any, env: Env, ctx: ExecutionContext): Promise<void> {
    const cron = (controller as any).cron ?? (controller as any).event?.cron;
    const job = async (label: string, fn: () => Promise<unknown>) => {
      try {
        const r = await fn();
        console.log(`[cron] ${label} ok`, JSON.stringify(r).slice(0, 300));
      } catch (e) {
        console.error(`[cron] ${label} failed`, e);
      }
    };

    switch (cron) {
      case '*/5 * * * *':
        ctx.waitUntil(job('notifications', () => sendPendingNotifications(env, { maxBatch: 100 })));
        break;

      case '0 6 * * *': {
        ctx.waitUntil(
          job('season-now', async () => {
            const resp: any = await seasonNow(env, 1, 50);
            const key = currentSeasonKey();
            const cards = (resp.data || []).map((a: any) => ({
              ...toSeasonCard(a),
              genres_fa: translateGenres((a.genres || []).map((g: any) => ({ name: g.name }))),
            }));
            await env.KV.put(`season:${key}`, JSON.stringify({ key, cards, fetched_at: Date.now() }), {
              expirationTtl: 60 * 60 * 24,
            });
            return { seasonKey: key, count: cards.length };
          }),
        );
        break;
      }

      case '30 6 * * *': {
        ctx.waitUntil(
          job('schedule', async () => {
            const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
            let total = 0;
            for (let i = 0; i < days.length; i++) {
              const resp: any = await schedule(env, days[i], 1);
              const cards = (resp.data || []).length;
              await env.KV.put(`schedule:${days[i]}`, JSON.stringify({ day: days[i], items: resp.data, fetched_at: Date.now() }), {
                expirationTtl: 60 * 60 * 24,
              });
              total += cards;
            }
            return { total };
          }),
        );
        break;
      }

      case '0 7 * * 1': {
        ctx.waitUntil(
          job('season-upcoming', async () => {
            const resp: any = await seasonUpcoming(env, 1, 50);
            const key = nextSeasonKey();
            const cards = (resp.data || []).map((a: any) => ({
              ...toSeasonCard(a),
              genres_fa: translateGenres((a.genres || []).map((g: any) => ({ name: g.name }))),
            }));
            await env.KV.put(`season:${key}`, JSON.stringify({ key, cards, fetched_at: Date.now() }), {
              expirationTtl: 60 * 60 * 24,
            });
            return { seasonKey: key, count: cards.length };
          }),
        );
        break;
      }

      default:
        console.log('[cron] unknown trigger', cron);
    }
  },
};
