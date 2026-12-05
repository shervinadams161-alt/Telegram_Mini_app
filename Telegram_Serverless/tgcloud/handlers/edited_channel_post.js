/**
 * MiroNime — handlers/edited_channel_post.js
 * Updates an indexed post if an admin edits links/text later (re-parses links,
 * re-checks missing_link status).
 */

import { db } from 'sdk';
import { extractLinks } from '../lib/collector.js';

export default async function handleEditedChannelPost(post, ctx) {
  const chat = post.chat;
  const channelId = String(chat.id || chat.username);
  const messageId = post.message_id;
  const rawText = post.text || post.caption || '';

  if (!channelId || !messageId) return;

  const links = extractLinks(rawText);
  const status = links && links.length ? 'indexed' : 'missing_link';

  await db
    .update({
      raw_text: rawText || null,
      extracted_links_json: JSON.stringify(links || []),
      status,
      updated_at: Date.now(),
    })
    .from('channel_posts')
    .where('channel_id', channelId)
    .where('message_id', messageId);
}
