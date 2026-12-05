/**
 * MiroNime — endpoints/adminTranslator.js
 * Full Translator CRUD (avatar, tenure, experience, custom links, aliases).
 */

import { db } from 'sdk';
import { requireAdmin } from '../lib/permissions.js';

export default async function adminTranslator(input, ctx) {
  await requireAdmin(ctx);
  const action = (input && input.action) || 'list';
  const now = Date.now();

  if (action === 'list') {
    const rows = await db.select('*').from('translators').orderBy('sort_order', 'asc');
    return { ok: true, translators: rows };
  }

  if (action === 'upsert') {
    const payload = {
      name: input.name,
      nickname: input.nickname || null,
      avatar_url: input.avatar_url || null,
      role: input.role || 'مترجم',
      joined_at: input.joined_at || now,
      experience_text: input.experience_text || null,
      bio: input.bio || null,
      custom_links_json: JSON.stringify(input.custom_links || []),
      aliases_json: JSON.stringify(input.aliases || []),
      kudos_count: input.kudos_count || 0,
      is_active: input.is_active !== false ? 1 : 0,
      updated_at: now,
    };
    if (input.id) {
      await db.update(payload).from('translators').where('id', input.id);
      return { ok: true, id: input.id };
    }
    const [row] = await db.insert({ ...payload, created_at: now }).into('translators').returning('id');
    return { ok: true, id: row.id };
  }

  if (action === 'delete') {
    await db.delete().from('translators').where('id', input.id);
    return { ok: true };
  }

  throw new Error('unknown action');
}
