/**
 * MiroNime — endpoints/getSchedule.js
 * Weekly airing schedule in Asia/Tehran time.
 * Reads from schedule_cache (populated by Cloudflare Worker cron).
 */

import { db } from 'sdk';
import { requireUser } from '../lib/auth.js';
import { tehranWeekdayFaIndex } from '../lib/time.js';

export default async function getSchedule(input, ctx) {
  requireUser(ctx);
  const dayIndex = input && input.day_index !== undefined ? Number(input.day_index) : tehranWeekdayFaIndex(Date.now() / 1000);

  const rows = await db
    .select('*')
    .from('schedule_cache')
    .where('day_of_week_tehran', dayIndex)
    .orderBy('time_tehran', 'asc');

  return {
    ok: true,
    day_index: dayIndex,
    day_name: ['شنبه','یک‌شنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنج‌شنبه','جمعه'][dayIndex] || '',
    items: rows.map((r) => ({
      mal_id: r.mal_id,
      title_fa: r.title_fa,
      cover_url: r.cover_url,
      time_tehran: r.time_tehran,
      episode_next: r.episode_next,
      synced_at: r.synced_at,
    })),
  };
}
