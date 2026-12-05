/**
 * MiroNime — endpoints/adminCollector.js
 * Public t.me/s/ batch collector + Private result.json batch importer.
 */

import { db } from 'sdk';
import { requireAdmin } from '../lib/permissions.js';

export default async function adminCollector(input, ctx) {
  await requireAdmin(ctx);
  const action = (input && input.action) || 'jobs';

  if (action === 'jobs') {
    const rows = await db.select('*').from('collector_jobs').orderBy('updated_at', 'desc').limit(20);
    return { ok: true, jobs: rows };
  }

  if (action === 'start') {
    const now = Date.now();
    const mode = input.mode || 'public_scrape';
    const [row] = await db
      .insert({
        mode,
        status: 'running',
        last_before_id: input.last_before_id || null,
        processed_count: 0,
        indexed_count: 0,
        missing_link_count: 0,
        updated_at: now,
      })
      .into('collector_jobs')
      .returning('id');
    return { ok: true, job_id: row.id, status: 'running' };
  }

  if (action === 'progress') {
    const row = await db.select('*').from('collector_jobs').where('id', input.job_id).first();
    return { ok: true, job: row };
  }

  if (action === 'json_import') {
    // Private result.json batch importer — input.posts is an array of parsed posts.
    const posts = input.posts || [];
    let indexed = 0;
    let missing = 0;
    for (const p of posts) {
      const links = p.links || [];
      const status = links.length ? 'indexed' : 'missing_link';
      await db.insert({
        channel_id: p.channel_id || 'private',
        message_id: p.message_id,
        raw_text: p.raw_text || null,
        extracted_links_json: JSON.stringify(links),
        cover_url: p.cover_url || null,
        status,
        created_at: Date.now(),
      }).into('channel_posts');
      indexed++;
      if (!links.length) missing++;
    }
    return { ok: true, indexed, missing_link: missing };
  }

  throw new Error('unknown action');
}
