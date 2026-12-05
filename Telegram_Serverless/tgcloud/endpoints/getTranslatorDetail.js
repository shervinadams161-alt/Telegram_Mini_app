/**
 * MiroNime — endpoints/getTranslatorDetail.js
 * Translator portfolio, sub-source link list & kudos toggle.
 */

import { db } from 'sdk';
import { requireUser } from '../lib/auth.js';
import { formatTenure } from '../lib/time.js';

export default async function getTranslatorDetail(input, ctx) {
  requireUser(ctx);
  const id = Number(input && input.id);
  if (!id) throw new Error('id required');

  const t = await db.select('*').from('translators').where('id', id).first();
  if (!t) throw new Error('translator not found');

  // Portfolio: anime where this translator is primary or linked via episodes/sub_sources.
  const works = await db
    .select('anime.id', 'anime.title_fa', 'anime.title_en', 'anime.cover_url')
    .from('anime')
    .where('anime.primary_translator_id', id)
    .limit(20);

  const userTgId = ctx && ctx.initData && ctx.initData.user ? Number(ctx.initData.user.id) : 0;
  let viewerKudos = false;
  if (userTgId) {
    const k = await db
      .select('id')
      .from('kudos')
      .where('user_tg_id', userTgId)
      .where('translator_id', id)
      .first();
    viewerKudos = Boolean(k);
  }

  return {
    ok: true,
    translator: {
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
      viewer_kudos: viewerKudos,
      is_active: Boolean(t.is_active),
    },
    works: works.map((w) => ({
      id: w.id,
      title_fa: w.title_fa,
      title_en: w.title_en,
      cover_url: w.cover_url,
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
