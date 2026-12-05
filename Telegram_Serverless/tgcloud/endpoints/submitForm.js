/**
 * MiroNime — endpoints/submitForm.js
 * Dynamic form submission (with live translation test) & admin group alert.
 */

import { db } from 'sdk';
import { requireUser } from '../lib/auth.js';
import { sendMessage } from '../lib/telegram.js';

export default async function submitForm(input, ctx) {
  const user = requireUser(ctx);
  const formSlug = (input && input.form_slug) || '';
  const answers = input && input.answers ? input.answers : {};
  if (!formSlug) throw new Error('form_slug required');

  const form = await db.select('*').from('forms').where('slug', formSlug).where('is_active', 1).first();
  if (!form) throw new Error('form not found or inactive');

  const now = Date.now();
  const [row] = await db
    .insert({
      form_slug: formSlug,
      user_tg_id: user.tg_id,
      username: user.username || null,
      answers_json: JSON.stringify(answers || {}),
      status: 'pending',
      created_at: now,
    })
    .into('form_submissions')
    .returning('id');

  // Alert admin group (best-effort).
  try {
    const settings = await db.select('admin_group_id').from('settings').where('id', 1).first();
    if (settings && settings.admin_group_id) {
      await sendMessage({
        chatId: settings.admin_group_id,
        text: `📋 فرم جدید: ${form.title_fa}\nکاربر: ${user.first_name || user.username || user.tg_id}\nفرم: ${formSlug}`,
      });
    }
  } catch {
    // non-fatal
  }

  return { ok: true, submission_id: row.id, status: 'pending' };
}
