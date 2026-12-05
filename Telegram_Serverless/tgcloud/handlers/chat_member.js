/**
 * MiroNime — handlers/chat_member.js
 * Handles chat member updates (joins/leaves) to track joined_channel status.
 */

import { db } from 'sdk';

export default async function handleChatMember(update, ctx) {
  const cm = update.chat_member || update.my_chat_member;
  if (!cm) return;

  const user = cm.from;
  const chat = cm.chat;
  const newStatus = cm.new_chat_member ? cm.new_chat_member.status : null;

  if (!user || user.is_bot) return;

  // Track whether the user joined the required channel for membership gate.
  const isMember = newStatus === 'member' || newStatus === 'administrator' || newStatus === 'creator';
  const isLeft = newStatus === 'left' || newStatus === 'kicked';

  try {
    const row = await db.select('tg_id').from('users').where('tg_id', user.id).first();
    if (row) {
      await db
        .update({ joined_channel: isMember ? 1 : 0, updated_at: Date.now() })
        .from('users')
        .where('tg_id', user.id);
    } else {
      await db.insert({
        tg_id: user.id,
        username: user.username || null,
        first_name: user.first_name || null,
        last_name: user.last_name || null,
        joined_channel: isMember ? 1 : 0,
        created_at: Date.now(),
        updated_at: Date.now(),
      }).into('users');
    }
  } catch (e) {
    // non-fatal
  }
}
