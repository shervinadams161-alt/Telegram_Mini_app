/**
 * MiroNime — endpoints/getTranslators.js
 * Translator cards (tenure, experience, custom links, kudos).
 */

import { db } from 'sdk';
import { requireUser } from '../lib/auth.js';
import { formatTenure } from '../lib/time.js';

export default async function getTranslators(input, ctx) {
  requireUser(ctx);

  const rows = await db
    .select('*')
    .from('translators')
    .where('is_active', 1)
    .orderBy('sort_order', 'asc');

  return {
    ok: true,
    translators: rows.map((t) => ({
      id: t.id,
      tg_user_id: t.tg_user_id,
      name: t.name,
      nickname: t.nickname,
      avatar_url: t.avatar_url,
      role: t.role,
      tenure: formatTenure(t.joined_at),
      joined_at: t.joined_at,
      experience: t.experience_text,
      bio: t.bio,
      custom_links: parseLinks(t.custom_links_json),
      aliases: parseAliases(t.aliases_json),
      kudos_count: t.kudos_count || 0,
      is_active: Boolean(t.is_active),
    })),
  };
}

function parseLinks(jsonText) {
  try {
    return JSON.parse(jsonText || '[]');
  } catch {
    return [];
  }
}
function parseAliases(jsonText) {
  try {
    return JSON.parse(jsonText || '[]');
  } catch {
    return [];
  }
}
