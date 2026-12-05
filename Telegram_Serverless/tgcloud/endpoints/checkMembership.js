/**
 * MiroNime — endpoints/checkMembership.js
 * Bot API getChatMember verification for mandatory channel membership gate.
 */

import { db } from 'sdk';
import { requireUser } from '../lib/auth.js';
import { getChatMember } from '../lib/telegram.js';

export default async function checkMembership(input, ctx) {
  const user = requireUser(ctx);
  const settings = await db.select('main_channel_id, force_join_channels').from('settings').where('id', 1).first();
  const required = [];
  if (settings && settings.main_channel_id) required.push(settings.main_channel_id);

  const results = [];
  let allJoined = true;
  for (const channel of required) {
    try {
      const member = await getChatMember({ chatId: channel, userId: user.tg_id });
      const status = member && member.status ? member.status : 'left';
      const joined = status === 'member' || status === 'administrator' || status === 'creator';
      results.push({ channel, joined, status });
      if (!joined) allJoined = false;
    } catch {
      results.push({ channel, joined: false, status: 'unknown' });
      allJoined = false;
    }
  }

  await db.update({ joined_channel: allJoined ? 1 : 0, updated_at: Date.now() }).from('users').where('tg_id', user.tg_id);

  return { ok: true, required: required.length > 0, all_joined: allJoined, channels: results };
}
