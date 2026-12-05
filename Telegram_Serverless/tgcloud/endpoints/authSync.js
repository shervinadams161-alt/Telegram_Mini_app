/**
 * MiroNime — endpoints/authSync.js
 * Syncs ctx.initData.user, referral attribution, admin role check.
 */

import { db } from 'sdk';
import { requireUser } from '../lib/auth.js';
import { isAdmin } from '../lib/permissions.js';

export default async function authSync(input, ctx) {
  const user = requireUser(ctx);

  const now = Date.now();
  const referralCode = input && input.referral_code ? String(input.referral_code) : null;

  let row = await db.select('*').from('users').where('tg_id', user.tg_id).first();
  if (!row) {
    const [inserted] = await db
      .insert({
        tg_id: user.tg_id,
        username: user.username,
        first_name: user.first_name,
        last_name: user.last_name,
        language_code: user.language_code || 'fa',
        is_premium: user.is_premium ? 1 : 0,
        photo_url: user.photo_url,
        role: 'user',
        referral_code: referralCode || `ref_${user.tg_id}`,
        bonus_votes: 0,
        joined_channel: 0,
        created_at: now,
        updated_at: now,
      })
      .into('users')
      .returning('*');
    row = inserted;
  } else {
    await db
      .update({
        username: user.username,
        first_name: user.first_name,
        last_name: user.last_name,
        language_code: user.language_code || 'fa',
        is_premium: user.is_premium ? 1 : 0,
        photo_url: user.photo_url,
        updated_at: now,
      })
      .from('users')
      .where('tg_id', user.tg_id);
    row = await db.select('*').from('users').where('tg_id', user.tg_id).first();
  }

  const admin = await isAdmin(ctx);
  const referralLink = `https://t.me/${process.env.BOT_USERNAME || 'mironime_bot'}?startapp=ref_${user.tg_id}`;

  return {
    ok: true,
    user: {
      tg_id: row.tg_id,
      username: row.username,
      first_name: row.first_name,
      last_name: row.last_name,
      role: row.role,
      isAdmin: admin,
      referral_code: row.referral_code,
      referral_link: referralLink,
      bonus_votes: row.bonus_votes || 0,
      joined_channel: Boolean(row.joined_channel),
      is_vip: Boolean(row.is_vip),
    },
  };
}
