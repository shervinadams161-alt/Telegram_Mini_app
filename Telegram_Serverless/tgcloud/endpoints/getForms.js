/**
 * MiroNime — endpoints/getForms.js
 * Fetches active dynamic form schemas (Translator apply, Request, Report).
 */

import { db } from 'sdk';
import { requireUser } from '../lib/auth.js';

export default async function getForms(input, ctx) {
  requireUser(ctx);
  const slug = input && input.slug ? String(input.slug) : null;

  let q = db.select('*').from('forms').where('is_active', 1);
  if (slug) q = q.where('slug', slug);

  const rows = await q.orderBy('id', 'asc');

  return {
    ok: true,
    forms: rows.map((f) => ({
      id: f.id,
      slug: f.slug,
      title_fa: f.title_fa,
      description_fa: f.description_fa,
      fields: parseFields(f.fields_json),
      is_active: Boolean(f.is_active),
    })),
  };
}

function parseFields(jsonText) {
  try {
    return JSON.parse(jsonText || '[]');
  } catch {
    return [];
  }
}
