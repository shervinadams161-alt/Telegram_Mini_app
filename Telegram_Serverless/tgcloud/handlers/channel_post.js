/**
 * MiroNime — handlers/channel_post.js
 * Real-time anime post collector: indexes posts from the source channel,
 * matches translator aliases, extracts links, and alerts the Topic group if a
 * matched post has NO download link.
 */

import { db } from 'sdk';
import {
  findMatchedTranslator,
  extractLinks,
  indexChannelPost,
  alertMissingLink,
} from '../lib/collector.js';

export default async function handleChannelPost(post, ctx) {
  const chat = post.chat;
  const channelId = String(chat.id || chat.username);
  const messageId = post.message_id;
  const rawText = post.text || post.caption || '';

  if (!channelId || !messageId) return;

  const settings = await db.select('*').from('settings').where('id', 1).first();

  // Skip if already indexed (idempotent by channel+message).
  const existing = await db
    .select('id')
    .from('channel_posts')
    .where('channel_id', channelId)
    .where('message_id', messageId)
    .first();
  if (existing) return;

  const matchedTranslator = await findMatchedTranslator(channelId, rawText);
  const links = extractLinks(rawText);

  await indexChannelPost({
    channelId,
    messageId,
    rawText,
    matchedTranslator,
    links,
    coverUrl: null,
  });

  // If matched translator post has NO download link → Topic alert.
  if (matchedTranslator && (!links || links.length === 0)) {
    await alertMissingLink({
      channelId,
      messageId,
      rawText,
      matchedTranslator,
      settings,
    });
  }
}
