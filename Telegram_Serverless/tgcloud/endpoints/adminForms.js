/**
 * MiroNime — endpoints/adminForms.js
 * Dynamic Form Builder (add/edit/reorder/delete questions & tests) + Moderation.
 */

import { db } from 'sdk';
import { requireAdmin } from '../lib/permissions.js';
import { sendMessage } from '../lib/telegram.js';

export default async function adminForms(input, ctx) {
  await requireAdmin(ctx);
  const action = (input && input.action) || 'list';
  const now = Date.now();

  if (action === 'list') {
    const rows = await db.select('*').from('forms').orderBy('id', 'asc');
    return { ok: true, forms: rows };
  }

  if (action === 'get') {
    const row = await db.select('*').from('forms').where('id', input.id).first();
    if (!row) throw new Error('form not found');
    return { ok: true, form: row };
  }

  if (action === 'upsert') {
    const payload = {
      slug: input.slug,
      title_fa: input.title_fa,
      description_fa: input.description_fa || null,
      fields_json: JSON.stringify(input.fields || []),
      is_active: input.is_active !== false ? 1 : 0,
      updated_at: now,
    };
    if (input.id) {
      await db.update(payload).from('forms').where('id', input.id);
      return { ok: true, id: input.id };
    }
    const [row] = await db.insert({ ...payload, created_at: now }).into('forms').returning('id');
    return { ok: true, id: row.id };
  }

  if (action === 'delete') {
    await db.delete().from('forms').where('id', input.id);
    return { ok: true };
  }

  if (action === 'submissions') {
    const rows = await db.select('*').from('form_submissions').where('form_slug', input.slug).orderBy('created_at', 'desc');
    return { ok: true, submissions: rows };
  }

  if (action === 'moderate') {
    await db.update({ status: input.status, admin_note: input.admin_note || null }).from('form_submissions').where('id', input.id);
    return { ok: true };
  }

  throw new Error('unknown action');
}
